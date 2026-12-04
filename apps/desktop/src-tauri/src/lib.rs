#[cfg(not(any(target_os = "android", target_os = "ios")))]
mod desktop_host {
    use forge_org_desktop_policy::isolation::{self, Profile, ISOLATION_ENV, REPORT_FILE};
    use forge_org_desktop_policy::{
        recovery_for, validate_request, FailureStage, Recovery, MAX_JSON_BODY, MAX_RESPONSE_BYTES,
    };
    use rand::{distr::Alphanumeric, RngExt};
    use std::io::{Read, Write};
    use std::net::{TcpListener, TcpStream};
    use std::path::{Path, PathBuf};
    use std::sync::{Mutex, OnceLock};
    use std::time::{Duration, Instant};
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
    use tauri::{AppHandle, Manager, RunEvent, State, WindowEvent};
    use tauri_plugin_shell::{process::CommandChild, ShellExt};

    const READINESS_TIMEOUT: Duration = Duration::from_secs(15);
    /// Imports and exports of a 5 MiB package can legitimately take longer than a plain read.
    const REQUEST_TIMEOUT: Duration = Duration::from_secs(60);
    const HEALTH_TIMEOUT: Duration = Duration::from_secs(3);
    const TRAY_SHOW_ID: &str = "tray-show";
    const TRAY_QUIT_ID: &str = "tray-quit";

    /// Set once at startup when `FORGE_ISOLATED_PROFILE_DIR` is used. Unset in production.
    static ISOLATED: OnceLock<Profile> = OnceLock::new();

    /// Reads the isolation request. `Ok(None)` is the normal production mode. When the variable is
    /// set, either a fully isolated profile is returned or startup is refused: there is no fallback
    /// to the real per-user locations.
    fn resolve_isolation(base_identifier: &str) -> Result<Option<Profile>, String> {
        let Some(requested) = std::env::var_os(ISOLATION_ENV) else {
            return Ok(None);
        };
        // The real per-user folder is derived from the user profile as well, not only from
        // LOCALAPPDATA: a test harness may override that variable, while Windows (WebView2)
        // resolves its profile from the user's known folders regardless of it.
        let mut local_app_data_dirs: Vec<PathBuf> = Vec::new();
        if let Some(value) = std::env::var_os("LOCALAPPDATA") {
            local_app_data_dirs.push(PathBuf::from(value));
        }
        if let Some(value) = std::env::var_os("USERPROFILE") {
            local_app_data_dirs.push(PathBuf::from(value).join("AppData").join("Local"));
        }
        if local_app_data_dirs.is_empty() {
            return Err("cannot locate the user's data folders to verify isolation".to_string());
        }
        let real_roots: Vec<PathBuf> = local_app_data_dirs
            .iter()
            .flat_map(|dir| [dir.join("ForgeOrgTool"), dir.join(base_identifier)])
            .collect();
        let profile = isolation::plan(
            Path::new(&requested),
            &local_app_data_dirs,
            &real_roots,
            base_identifier,
        )
        .map_err(|error| error.to_string())?;
        isolation::prepare(&profile).map_err(|error| error.to_string())?;
        Ok(Some(profile))
    }

    fn should_hide_on_close_with_exit_override(exit_on_close: bool) -> bool {
        !exit_on_close
    }

    fn should_hide_on_close() -> bool {
        let exit_on_close =
            std::env::var_os("FORGE_DESKTOP_SMOKE_EXIT_ON_CLOSE").is_some_and(|value| value == "1");
        should_hide_on_close_with_exit_override(exit_on_close)
    }

    fn show_main_window(app: &AppHandle) {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }

    fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
        let show = MenuItem::with_id(app, TRAY_SHOW_ID, "Open FORGE", true, None::<&str>)?;
        let quit = MenuItem::with_id(app, TRAY_QUIT_ID, "Exit FORGE", true, None::<&str>)?;
        let menu = Menu::with_items(app, &[&show, &quit])?;
        let mut tray = TrayIconBuilder::new()
            .menu(&menu)
            .tooltip("FORGE Org Tool")
            .on_menu_event(|app, event| match event.id.as_ref() {
                TRAY_SHOW_ID => show_main_window(app),
                TRAY_QUIT_ID => app.exit(0),
                _ => {}
            })
            .on_tray_icon_event(|tray, event| {
                if matches!(
                    event,
                    TrayIconEvent::DoubleClick {
                        button: MouseButton::Left,
                        ..
                    }
                ) || matches!(
                    event,
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    }
                ) {
                    show_main_window(tray.app_handle());
                }
            });
        if let Some(icon) = app.default_window_icon().cloned() {
            tray = tray.icon(icon);
        }
        tray.build(app)?;
        Ok(())
    }

    fn database_path(local_app_data: &Path) -> PathBuf {
        local_app_data
            .join("ForgeOrgTool")
            .join("data")
            .join("forge.db")
    }

    fn startup_log_path(local_app_data: &Path) -> PathBuf {
        local_app_data
            .join("ForgeOrgTool")
            .join("logs")
            .join("desktop.log")
    }

    fn record_startup_failure(message: &str) {
        if let Some(profile) = ISOLATED.get() {
            let _ = std::fs::create_dir_all(&profile.logs);
            let _ = std::fs::write(
                profile.logs.join("desktop.log"),
                format!(
                    "FORGE desktop startup failed: {message}
"
                ),
            );
            return;
        }
        let Some(local_app_data) = std::env::var_os("LOCALAPPDATA") else {
            eprintln!("FORGE desktop startup failed: {message}");
            return;
        };
        let path = startup_log_path(Path::new(&local_app_data));
        let result = (|| {
            std::fs::create_dir_all(path.parent().expect("desktop log path has a parent"))?;
            use std::io::Write as _;
            let mut log = std::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(path)?;
            writeln!(log, "FORGE desktop startup failed: {message}")
        })();
        if let Err(error) = result {
            eprintln!("FORGE desktop startup failed; diagnostic log unavailable: {error}");
        }
    }

    struct DesktopTransport {
        port: Mutex<u16>,
        token: Mutex<String>,
        child: Mutex<Option<CommandChild>>,
        request_lock: Mutex<()>,
    }

    fn start_sidecar(app: &AppHandle) -> Result<(u16, String, CommandChild), String> {
        let database_path = match ISOLATED.get() {
            Some(profile) => profile.database.clone(),
            None => {
                let local_app_data = std::env::var_os("LOCALAPPDATA")
                    .ok_or_else(|| "Windows LocalAppData is unavailable".to_string())?;
                database_path(Path::new(&local_app_data))
            }
        };
        std::fs::create_dir_all(database_path.parent().expect("database path has a parent"))
            .map_err(|error| format!("cannot prepare per-user database directory: {error}"))?;
        let port = TcpListener::bind("127.0.0.1:0")
            .map_err(|error| format!("cannot reserve sidecar port: {error}"))?
            .local_addr()
            .map_err(|error| format!("cannot read sidecar port: {error}"))?
            .port();
        let token: String = rand::rng()
            .sample_iter(&Alphanumeric)
            .take(48)
            .map(char::from)
            .collect();
        let mut command = app
            .shell()
            .sidecar("forge-sidecar")
            .map_err(|error| format!("cannot locate sidecar: {error}"))?;
        if let Some(profile) = ISOLATED.get() {
            // Temporary files of the sidecar stay inside the isolated profile too.
            command = command
                .env("TEMP", profile.temp.to_string_lossy().as_ref())
                .env("TMP", profile.temp.to_string_lossy().as_ref());
        }
        let (mut events, child) = command
            .args(["--port", &port.to_string()])
            .env("FORGE_SIDECAR_TOKEN", &token)
            .env(
                "FORGE_DATABASE_PATH",
                database_path.to_string_lossy().as_ref(),
            )
            .set_process_group(true)
            .spawn()
            .map_err(|error| format!("cannot start sidecar: {error}"))?;
        tauri::async_runtime::spawn(async move { while events.recv().await.is_some() {} });
        if let Err(error) = wait_for_readiness(port, &token) {
            let _ = child.kill();
            return Err(error);
        }
        Ok((port, token, child))
    }

    /// A failed transport attempt, tagged with how far the request got.
    struct TransportError {
        stage: FailureStage,
        rejected_locally: bool,
        message: String,
    }

    impl TransportError {
        fn before_send(message: String) -> Self {
            Self {
                stage: FailureStage::BeforeSend,
                rejected_locally: false,
                message,
            }
        }

        fn after_send(message: String) -> Self {
            Self {
                stage: FailureStage::AfterSend,
                rejected_locally: false,
                message,
            }
        }
    }

    fn http_request(
        port: u16,
        token: &str,
        method: &str,
        path: &str,
        body: &[u8],
        read_timeout: Duration,
    ) -> Result<(u16, String), TransportError> {
        validate_request(method, path, body.len()).map_err(|error| TransportError {
            stage: FailureStage::BeforeSend,
            rejected_locally: true,
            message: format!("request rejected: {error:?}"),
        })?;
        let address = format!("127.0.0.1:{port}").parse().map_err(|error| {
            TransportError::before_send(format!("sidecar address is invalid: {error}"))
        })?;
        let mut stream =
            TcpStream::connect_timeout(&address, Duration::from_secs(1)).map_err(|error| {
                TransportError::before_send(format!("sidecar connection failed: {error}"))
            })?;
        stream
            .set_read_timeout(Some(read_timeout))
            .map_err(|error| {
                TransportError::before_send(format!("sidecar read timeout setup failed: {error}"))
            })?;
        let request = format!(
        "{method} {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer {token}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    );
        stream
            .write_all(request.as_bytes())
            .and_then(|_| stream.write_all(body))
            .map_err(|error| {
                TransportError::after_send(format!("sidecar request failed: {error}"))
            })?;

        let mut response = Vec::new();
        (&mut stream)
            .take(MAX_RESPONSE_BYTES as u64 + 1)
            .read_to_end(&mut response)
            .map_err(|error| {
                TransportError::after_send(format!("sidecar response failed: {error}"))
            })?;
        if response.len() > MAX_RESPONSE_BYTES {
            return Err(TransportError::after_send(
                "sidecar response exceeds the desktop transport limit".to_string(),
            ));
        }
        let header_end = response
            .windows(4)
            .position(|window| window == b"\r\n\r\n")
            .ok_or_else(|| {
                TransportError::after_send("sidecar returned malformed HTTP".to_string())
            })?;
        let headers = std::str::from_utf8(&response[..header_end]).map_err(|_| {
            TransportError::after_send("sidecar returned invalid HTTP headers".to_string())
        })?;
        let status = headers
            .lines()
            .next()
            .and_then(|line| line.split_whitespace().nth(1))
            .ok_or_else(|| {
                TransportError::after_send("sidecar returned no HTTP status".to_string())
            })?
            .parse::<u16>()
            .map_err(|_| {
                TransportError::after_send("sidecar returned an invalid HTTP status".to_string())
            })?;
        let body = String::from_utf8(response[header_end + 4..].to_vec()).map_err(|_| {
            TransportError::after_send("sidecar returned a non-UTF-8 body".to_string())
        })?;
        Ok((status, body))
    }

    fn sidecar_is_healthy(port: u16, token: &str) -> bool {
        matches!(
            http_request(port, token, "GET", "/api/v1/health", &[], HEALTH_TIMEOUT),
            Ok((200, _))
        )
    }

    fn wait_for_readiness(port: u16, token: &str) -> Result<(), String> {
        let deadline = Instant::now() + READINESS_TIMEOUT;
        while Instant::now() < deadline {
            if sidecar_is_healthy(port, token) {
                return Ok(());
            }
            std::thread::sleep(Duration::from_millis(50));
        }
        Err("sidecar did not become ready before the startup timeout".to_string())
    }

    /// Replaces the sidecar and returns the port and token of the new one.
    fn restart_sidecar(app: &AppHandle, state: &DesktopTransport) -> Result<(u16, String), String> {
        stop_sidecar(state);
        let (port, token, child) = start_sidecar(app)?;
        *state
            .port
            .lock()
            .map_err(|_| "desktop transport port is unavailable".to_string())? = port;
        *state
            .token
            .lock()
            .map_err(|_| "desktop transport token is unavailable".to_string())? = token.clone();
        *state
            .child
            .lock()
            .map_err(|_| "desktop transport child is unavailable".to_string())? = Some(child);
        Ok((port, token))
    }

    #[tauri::command]
    fn desktop_request(
        app: AppHandle,
        method: String,
        path: String,
        body: Option<String>,
        state: State<'_, DesktopTransport>,
    ) -> Result<String, String> {
        let _request_guard = state
            .request_lock
            .lock()
            .map_err(|_| "desktop transport state is unavailable".to_string())?;
        let body = body.unwrap_or_default();
        if body.len() > MAX_JSON_BODY {
            return Err("request body exceeds the desktop transport limit".to_string());
        }
        let mut port = *state
            .port
            .lock()
            .map_err(|_| "desktop transport port is unavailable".to_string())?;
        let mut token = state
            .token
            .lock()
            .map_err(|_| "desktop transport token is unavailable".to_string())?
            .clone();
        let (status, response_body) = match http_request(
            port,
            &token,
            &method,
            &path,
            body.as_bytes(),
            REQUEST_TIMEOUT,
        ) {
            Ok(response) => response,
            Err(failure) => {
                let may_have_applied =
                    failure.stage == FailureStage::AfterSend && !failure.rejected_locally;
                let recovery = recovery_for(&method, failure.stage, failure.rejected_locally);
                // A request the policy rejected says nothing about the sidecar: leave it running.
                if !failure.rejected_locally && !sidecar_is_healthy(port, &token) {
                    let (next_port, next_token) =
                        restart_sidecar(&app, &state).map_err(|restart| {
                            format!(
                                "desktop request failed: {}; restart failed: {restart}",
                                failure.message
                            )
                        })?;
                    port = next_port;
                    token = next_token;
                }
                if recovery == Recovery::Surface {
                    return Err(if may_have_applied {
                        format!(
                            "desktop request failed: {}; the change may have been applied, so reload before retrying",
                            failure.message
                        )
                    } else {
                        format!("desktop request failed: {}", failure.message)
                    });
                }
                http_request(
                    port,
                    &token,
                    &method,
                    &path,
                    body.as_bytes(),
                    REQUEST_TIMEOUT,
                )
                .map_err(|error| {
                    format!("desktop request failed after recovery: {}", error.message)
                })?
            }
        };
        Ok(format!("{status}\n{response_body}"))
    }

    fn stop_sidecar(state: &DesktopTransport) {
        if let Ok(mut child) = state.child.lock() {
            if let Some(child) = child.take() {
                let _ = child.kill();
            }
        }
    }

    pub fn run() {
        let mut context = tauri::generate_context!();
        match resolve_isolation(&context.config().identifier) {
            Ok(Some(profile)) => {
                // Own identifier: its own single-instance lock and default folders. The window is
                // created in `setup` with an explicit WebView2 profile inside the isolated root.
                context.config_mut().identifier = profile.identifier.clone();
                for window in context.config_mut().app.windows.iter_mut() {
                    window.create = false;
                }
                let _ = ISOLATED.set(profile);
            }
            Ok(None) => {}
            Err(error) => {
                eprintln!("FORGE isolated test mode refused to start: {error}");
                std::process::exit(2);
            }
        }
        let app = tauri::Builder::default()
            .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }))
            .plugin(tauri_plugin_shell::init())
            .plugin(tauri_plugin_notification::init())
            .plugin(tauri_plugin_dialog::init())
            .plugin(tauri_plugin_fs::init())
            .invoke_handler(tauri::generate_handler![desktop_request])
            .setup(|app| {
                let (port, token, child) = match start_sidecar(app.handle()) {
                    Ok(session) => session,
                    Err(error) => {
                        record_startup_failure(&error);
                        return Err(std::io::Error::other(error).into());
                    }
                };
                app.manage(DesktopTransport {
                    port: Mutex::new(port),
                    token: Mutex::new(token),
                    child: Mutex::new(Some(child)),
                    request_lock: Mutex::new(()),
                });
                setup_tray(app.handle())?;
                if let Some(profile) = ISOLATED.get() {
                    std::fs::write(
                        profile.root.join(REPORT_FILE),
                        isolation::report_json(profile),
                    )?;
                    let configs = app.config().app.windows.clone();
                    for config in &configs {
                        tauri::WebviewWindowBuilder::from_config(app.handle(), config)?
                            .data_directory(profile.webview.clone())
                            .build()?;
                    }
                }
                Ok(())
            })
            .build(context)
            .expect("error while building FORGE Org Tool desktop host");

        app.run(|app_handle, event| match event {
            RunEvent::WindowEvent {
                label,
                event: WindowEvent::CloseRequested { api, .. },
                ..
            } if label == "main" && should_hide_on_close() => {
                api.prevent_close();
                if let Some(window) = app_handle.get_webview_window(&label) {
                    let _ = window.hide();
                }
            }
            RunEvent::ExitRequested { .. } | RunEvent::Exit => {
                if let Some(state) = app_handle.try_state::<DesktopTransport>() {
                    stop_sidecar(&state);
                }
            }
            _ => {}
        });
    }

    #[cfg(test)]
    mod tests {
        use super::{
            database_path, should_hide_on_close, should_hide_on_close_with_exit_override,
            startup_log_path, TRAY_QUIT_ID, TRAY_SHOW_ID,
        };
        use std::path::Path;

        #[test]
        fn desktop_persistence_keeps_the_established_per_user_local_app_data_location() {
            assert_eq!(
                database_path(Path::new(r"C:\Users\test\AppData\Local")),
                Path::new(r"C:\Users\test\AppData\Local\ForgeOrgTool\data\forge.db")
            );
        }

        #[test]
        fn startup_diagnostics_are_written_under_the_per_user_log_directory() {
            assert_eq!(
                startup_log_path(Path::new(r"C:\Users\test\AppData\Local")),
                Path::new(r"C:\Users\test\AppData\Local\ForgeOrgTool\logs\desktop.log")
            );
        }

        #[test]
        fn tray_menu_uses_stable_commands_and_window_close_is_non_terminal() {
            assert_eq!(TRAY_SHOW_ID, "tray-show");
            assert_eq!(TRAY_QUIT_ID, "tray-quit");
            assert!(should_hide_on_close());
        }

        #[test]
        fn desktop_smoke_can_request_a_terminal_window_close() {
            assert!(!should_hide_on_close_with_exit_override(true));
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    desktop_host::run();

    #[cfg(any(target_os = "android", target_os = "ios"))]
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .run(tauri::generate_context!())
        .expect("error while running FORGE mobile host");
}
