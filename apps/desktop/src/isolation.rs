//! Explicit test isolation for the desktop host (FEAT-008B, risk R1).
//!
//! `FORGE_ISOLATED_PROFILE_DIR=<absolute dir>` makes the host keep *everything* it persists under
//! that directory: the SQLite database and attachments, the WebView2 profile (localStorage,
//! IndexedDB, cookies, the saved storage provider and any auth session), logs and temporary files.
//! It also gives the app its own identifier so the single-instance lock cannot hand off to, or be
//! taken over by, a real installation that is running at the same time.
//!
//! Production (variable unset) is untouched. If the variable is set but the isolation cannot be
//! guaranteed, the host refuses to start: it never falls back to the real profile.

use std::path::{Component, Path, PathBuf};

pub const ISOLATION_ENV: &str = "FORGE_ISOLATED_PROFILE_DIR";
pub const MARKER_FILE: &str = ".forge-isolated-profile";
pub const REPORT_FILE: &str = "isolation-report.json";

#[derive(Debug, PartialEq, Eq)]
pub enum IsolationError {
    NotAbsolute,
    ParentTraversal,
    OverlapsRealProfile,
    NotAnIsolatedDirectory,
    Io(String),
}

impl std::fmt::Display for IsolationError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::NotAbsolute => write!(f, "the isolated profile directory must be absolute"),
            Self::ParentTraversal => write!(f, "the isolated profile directory must not contain '..'"),
            Self::OverlapsRealProfile => write!(
                f,
                "the isolated profile directory overlaps the real per-user Forge data"
            ),
            Self::NotAnIsolatedDirectory => write!(
                f,
                "the isolated profile directory exists, is not empty and was not created by an isolated run"
            ),
            Self::Io(message) => write!(f, "cannot prepare the isolated profile: {message}"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Profile {
    pub root: PathBuf,
    pub database: PathBuf,
    pub logs: PathBuf,
    pub webview: PathBuf,
    pub temp: PathBuf,
    /// Distinct application identifier, so single-instance and default folders never collide with
    /// the real installation.
    pub identifier: String,
}

fn normalized(path: &Path) -> Result<Vec<String>, IsolationError> {
    let mut parts = Vec::new();
    for component in path.components() {
        match component {
            Component::ParentDir => return Err(IsolationError::ParentTraversal),
            Component::CurDir => {}
            other => parts.push(other.as_os_str().to_string_lossy().to_lowercase()),
        }
    }
    Ok(parts)
}

fn is_prefix(shorter: &[String], longer: &[String]) -> bool {
    shorter.len() <= longer.len() && shorter.iter().zip(longer).all(|(a, b)| a == b)
}

fn short_hash(text: &str) -> String {
    // FNV-1a: stable, dependency free; this only needs to differ per profile directory.
    let mut hash: u32 = 0x811c_9dc5;
    for byte in text.to_lowercase().bytes() {
        hash ^= u32::from(byte);
        hash = hash.wrapping_mul(0x0100_0193);
    }
    format!("{hash:08x}")
}

/// Pure validation and layout. `real_roots` are the directories of the real installation
/// (`%LOCALAPPDATA%\ForgeOrgTool`, `%LOCALAPPDATA%\<identifier>`); the isolated root may neither
/// contain nor sit inside any of them, nor be the local app data folder itself or an ancestor
/// (a sibling such as `%LOCALAPPDATA%\Temp\...` is fine).
pub fn plan(
    requested: &Path,
    local_app_data_dirs: &[PathBuf],
    real_roots: &[PathBuf],
    base_identifier: &str,
) -> Result<Profile, IsolationError> {
    if !requested.is_absolute() {
        return Err(IsolationError::NotAbsolute);
    }
    let root_parts = normalized(requested)?;
    // The local app data folder itself, or an ancestor of it, would contain the real profile.
    for local_app_data in local_app_data_dirs {
        if is_prefix(&root_parts, &normalized(local_app_data)?) {
            return Err(IsolationError::OverlapsRealProfile);
        }
    }
    for real in real_roots {
        let real = normalized(real)?;
        // Inside a real folder, equal to it, or an ancestor of it.
        if is_prefix(&real, &root_parts) || is_prefix(&root_parts, &real) {
            return Err(IsolationError::OverlapsRealProfile);
        }
    }
    let root = requested.to_path_buf();
    Ok(Profile {
        database: root.join("data").join("forge.db"),
        logs: root.join("logs"),
        webview: root.join("webview"),
        temp: root.join("tmp"),
        identifier: format!(
            "{base_identifier}.isolated.{}",
            short_hash(&root_parts.join("/"))
        ),
        root,
    })
}

/// Creates the directories. An existing non-empty directory is accepted only when an earlier
/// isolated run marked it, so a mistyped path can never adopt somebody's real folder.
pub fn prepare(profile: &Profile) -> Result<(), IsolationError> {
    let io = |error: std::io::Error| IsolationError::Io(error.to_string());
    if profile.root.exists() {
        let marked = profile.root.join(MARKER_FILE).is_file();
        let empty = std::fs::read_dir(&profile.root)
            .map_err(io)?
            .next()
            .is_none();
        if !marked && !empty {
            return Err(IsolationError::NotAnIsolatedDirectory);
        }
    }
    for dir in [
        profile.database.parent().expect("database has a parent"),
        &profile.logs,
        &profile.webview,
        &profile.temp,
    ] {
        std::fs::create_dir_all(dir).map_err(io)?;
    }
    std::fs::write(
        profile.root.join(MARKER_FILE),
        "Created by an isolated Forge test run. Safe to delete.\n",
    )
    .map_err(io)
}

fn json_string(text: &str) -> String {
    let mut out = String::from("\"");
    for ch in text.chars() {
        match ch {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            c if (c as u32) < 0x20 => out.push(' '),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

/// The effective paths, for the smoke test's preflight. It holds no secret: no token, no port.
pub fn report_json(profile: &Profile) -> String {
    format!(
        "{{\"mode\":\"isolated\",\"identifier\":{},\"root\":{},\"database\":{},\"webview\":{},\"logs\":{},\"temp\":{}}}\n",
        json_string(&profile.identifier),
        json_string(&profile.root.to_string_lossy()),
        json_string(&profile.database.to_string_lossy()),
        json_string(&profile.webview.to_string_lossy()),
        json_string(&profile.logs.to_string_lossy()),
        json_string(&profile.temp.to_string_lossy()),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    const LAD: &str = r"C:\Users\test\AppData\Local";

    fn real() -> Vec<PathBuf> {
        vec![
            PathBuf::from(r"C:\Users\test\AppData\Local\ForgeOrgTool"),
            PathBuf::from(r"C:\Users\test\AppData\Local\com.forge.orgtool"),
        ]
    }

    fn plan_for(path: &str) -> Result<Profile, IsolationError> {
        plan(
            Path::new(path),
            &[PathBuf::from(LAD)],
            &real(),
            "com.forge.orgtool",
        )
    }

    #[cfg(windows)]
    #[test]
    fn a_temp_directory_is_laid_out_under_one_root() {
        let profile = plan_for(r"C:\Users\test\AppData\Local\Temp\forge-iso").unwrap();
        assert!(profile.database.ends_with(r"data\forge.db"));
        for path in [
            &profile.logs,
            &profile.webview,
            &profile.temp,
            &profile.database,
        ] {
            assert!(path.starts_with(&profile.root));
        }
        assert_ne!(profile.identifier, "com.forge.orgtool");
        assert!(profile
            .identifier
            .starts_with("com.forge.orgtool.isolated."));
    }

    #[cfg(windows)]
    #[test]
    fn real_profile_locations_and_their_ancestors_are_refused() {
        for path in [
            r"C:\Users\test\AppData\Local\ForgeOrgTool",
            r"c:\users\TEST\appdata\local\forgeorgtool\data",
            r"C:\Users\test\AppData\Local\com.forge.orgtool",
            r"C:\Users\test\AppData\Local\com.forge.orgtool\EBWebView",
            LAD,
            r"C:\Users\test\AppData",
            r"C:\Users\test",
            r"C:\",
        ] {
            assert_eq!(
                plan_for(path),
                Err(IsolationError::OverlapsRealProfile),
                "{path}"
            );
        }
    }

    #[cfg(windows)]
    #[test]
    fn the_real_profile_is_refused_even_when_local_app_data_was_overridden() {
        // A test harness may point LOCALAPPDATA at a scratch folder. The real per-user folder,
        // derived from the user profile, must still be protected.
        let dirs = [
            PathBuf::from(r"C:\Temp\scratch-local-app-data"),
            PathBuf::from(LAD),
        ];
        let mut roots = real();
        roots.push(PathBuf::from(
            r"C:\Temp\scratch-local-app-data\ForgeOrgTool",
        ));
        let refused = plan(
            Path::new(r"C:\Users\test\AppData\Local\ForgeOrgTool"),
            &dirs,
            &roots,
            "com.forge.orgtool",
        );
        assert_eq!(refused, Err(IsolationError::OverlapsRealProfile));
    }

    #[cfg(windows)]
    #[test]
    fn relative_and_traversing_paths_are_refused() {
        assert_eq!(plan_for(r"tmp\forge"), Err(IsolationError::NotAbsolute));
        assert_eq!(
            plan_for(r"C:\Users\test\AppData\Local\Temp\x\..\..\ForgeOrgTool"),
            Err(IsolationError::ParentTraversal)
        );
    }

    #[cfg(windows)]
    #[test]
    fn different_roots_get_different_identifiers() {
        let a = plan_for(r"C:\Temp\a").unwrap();
        let b = plan_for(r"C:\Temp\b").unwrap();
        assert_ne!(a.identifier, b.identifier);
    }

    #[test]
    fn prepare_refuses_a_non_empty_directory_it_did_not_create() {
        let base = std::env::temp_dir().join(format!("forge-iso-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&base);
        std::fs::create_dir_all(&base).unwrap();
        std::fs::write(base.join("somebody-elses-file.txt"), "x").unwrap();
        let profile = Profile {
            root: base.clone(),
            database: base.join("data").join("forge.db"),
            logs: base.join("logs"),
            webview: base.join("webview"),
            temp: base.join("tmp"),
            identifier: "id".into(),
        };
        assert_eq!(
            prepare(&profile),
            Err(IsolationError::NotAnIsolatedDirectory)
        );
        assert!(
            !base.join("data").exists(),
            "nothing is created in a refused directory"
        );
        std::fs::remove_file(base.join("somebody-elses-file.txt")).unwrap();
        prepare(&profile).unwrap();
        prepare(&profile).expect("a marked directory can be reused");
        let _ = std::fs::remove_dir_all(&base);
    }

    #[test]
    fn the_report_escapes_paths_and_holds_no_secret() {
        let base = PathBuf::from("C:\\a\"b");
        let profile = Profile {
            root: base.clone(),
            database: base.join("data"),
            logs: base.join("l"),
            webview: base.join("w"),
            temp: base.join("t"),
            identifier: "id".into(),
        };
        let json = report_json(&profile);
        assert!(json.contains("C:\\\\a\\\"b"), "{json}");
        assert!(!json.to_lowercase().contains("token"));
    }
}
