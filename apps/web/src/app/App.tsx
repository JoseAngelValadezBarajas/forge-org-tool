import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { ButtonV2, ThemeScope } from '@corefoundry-labs/forge-ui';
import { FigmaIcon } from '../design/figmaIcons';
import {
  OrganizationPage,
  ProjectOverviewPage,
  StorageSettingsPage,
  WorkspaceManagementPage,
  WorkspaceSettingsPage,
} from '../features/organization';
import { EpicDetailPage, FeatureDetailPage, PlanningPage } from '../features/planning';
import { NewTaskPage } from '../features/capture';
import { InboxPage } from '../features/inbox';
import { TodayDataProvider } from '../features/today';
import { InsightsPage } from '../features/insights';
import { ReviewPage } from '../features/review';
import { UpcomingPage } from '../features/upcoming';
import { TransferPage } from '../features/transfer';
import {
  AppSidebar,
  BottomNavigation,
  CommandPalette,
  MoreView,
  SettingsView,
  StatusBar,
  WorkspaceSwitcher,
} from './shell';
import { NavigationThemeScope } from './shell/components/NavigationThemeScope';
import { ThemeProvider } from './theme';
import styles from './App.module.css';
import { Breadcrumbs } from './shell/Breadcrumbs';
import { DESTINATIONS, SIDEBAR_DESTINATIONS } from './shell/destinations';
import { destinationIcons } from './shell/destinationIcons';
import { TodayRoute } from './shell/TodayRoute';
import { useApplicationShell } from './shell/useApplicationShell';

const bottomIcons = destinationIcons(22);

const ComponentGallery = import.meta.env.DEV
  ? lazy(() =>
      import('./component-gallery/ComponentGallery').then(({ ComponentGallery: Gallery }) => ({
        default: Gallery,
      })),
    )
  : null;

export function App() {
  return (
    <ThemeProvider applyToDocument>
      <ApplicationShell />
    </ThemeProvider>
  );
}

function ApplicationShell() {
  const shell = useApplicationShell();
  const {
    paletteOpen,
    setPaletteOpen,
    workspaces,
    navigationWorkspaceId,
    sidebarCollapsed,
    storageRevision,
    location,
    context,
    activeWorkspace,
    workspaceFallbackName,
    isMobileEpicBoard,
    isBoard,
    isProjectOverview,
    isWorkItemPage,
    projectsHeader,
    activeProject,
    activeEpic,
    isPlanningContext,
    isFeatureContext,
    isEpicContext,
    currentContextLabel,
    isNewTask,
    isSettingsPage,
    activeDest,
    barDestinations,
    setBarDestinations,
    settingsPath,
    mobileWorkspaceId,
    pageLabel,
    projects,
    projectWorkspaceId,
    storageSnapshot,
    storageLabel,
    storageDetail,
    productDestinations,
    theme,
    resolvedTheme,
    forgeTheme,
    setTheme,
    go,
    selectWorkspace,
  } = shell;
  return (
    <TodayDataProvider refreshKey={String(storageRevision)}>
      <ThemeScope
        theme={forgeTheme}
        className={styles.app}
        data-testid="application-shell"
        data-theme={resolvedTheme}
        data-cf-mode={forgeTheme.mode}
      >
        <NavigationThemeScope>
          <header
            className={`${styles.mobileHeader} ${projectsHeader ? styles.mobileProjectsHeader : ''}`}
            aria-label="Workspace controls"
            data-hc-bridge=""
            data-node-id={isMobileEpicBoard ? '348:211' : undefined}
          >
            {projectsHeader ? (
              <Link to="/overview" className={styles.backLink}>
                <FigmaIcon name="ArrowLeft" size={20} />
                <span>Projects</span>
              </Link>
            ) : isNewTask ? (
              <Link to="/inbox" className={styles.backLink}>
                <FigmaIcon name="ArrowLeft" size={20} />
                <span>Inbox</span>
                <span className={styles.srOnly}>, back to Inbox</span>
              </Link>
            ) : isSettingsPage ? (
              <Link to="/more" className={styles.backLink}>
                <FigmaIcon name="ArrowLeft" size={20} />
                <span>Back</span>
              </Link>
            ) : (
              <Link to="/" className={styles.brand}>
                <span className={styles.mark} aria-hidden="true">
                  F
                </span>
                <span className={styles.brandText}>FORGE</span>
              </Link>
            )}
            {!projectsHeader && (
              <ButtonV2 variant="ghost" onClick={() => setPaletteOpen(true)} aria-label="Search">
                <FigmaIcon name="Search" size={20} />
              </ButtonV2>
            )}
            <div className={styles.mobileWorkspace}>
              <WorkspaceSwitcher
                value={navigationWorkspaceId}
                workspaces={workspaces.map((workspace) => ({
                  id: workspace.id,
                  name: workspace.archived_at ? `${workspace.name} (archived)` : workspace.name,
                }))}
                onChange={selectWorkspace}
                onManage={() => go('/workspaces/manage')}
                currentName={activeWorkspace?.name ?? workspaceFallbackName}
                initialOnly
              />
            </div>
          </header>
        </NavigationThemeScope>
        <div
          className={styles.shellGrid}
          data-testid="app-shell-grid"
          data-sidebar-collapsed={String(sidebarCollapsed)}
        >
          <AppSidebar shell={shell} />
          <div
            className={styles.contentColumn}
            data-node-id={isMobileEpicBoard ? '348:215' : undefined}
          >
            <header
              className={`${styles.topbar} ${isBoard ? styles.boardInsets : ''}`}
              data-testid="app-topbar"
              data-hc-bridge=""
              data-node-id="344:105"
              aria-label="Application controls"
            >
              <nav
                className={styles.topbarContext}
                aria-label="Current location"
                data-node-id="390:116"
              >
                <WorkspaceSwitcher
                  inline
                  value={navigationWorkspaceId}
                  workspaces={workspaces.map((workspace) => ({
                    id: workspace.id,
                    name: workspace.archived_at ? `${workspace.name} (archived)` : workspace.name,
                  }))}
                  onChange={selectWorkspace}
                  onManage={() => go('/workspaces/manage')}
                  currentName={activeWorkspace?.name ?? workspaceFallbackName}
                />
                <span aria-hidden="true">/</span>
                {isBoard || isProjectOverview || isWorkItemPage ? (
                  <>
                    <Link to="/overview">Projects</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">
                      {isWorkItemPage
                        ? 'Work item'
                        : isBoard
                          ? 'Board'
                          : (activeProject?.name ?? 'Project')}
                    </span>
                  </>
                ) : context ? (
                  <>
                    <Link to={`/projects/${context.workspaceId}/${context.projectId}`}>
                      {activeProject?.name ?? 'Project'}
                    </Link>
                    {isPlanningContext && (
                      <>
                        <span aria-hidden="true">/</span>
                        {isEpicContext || isFeatureContext ? (
                          <Link to={`/planning/${context.workspaceId}/${context.projectId}`}>
                            EPICS
                          </Link>
                        ) : (
                          <span aria-current="page">EPICS</span>
                        )}
                        {activeEpic && (
                          <>
                            <span aria-hidden="true">/</span>
                            {isFeatureContext ? (
                              <Link
                                to={`/planning/${context.workspaceId}/${context.projectId}/epics/${activeEpic.id}`}
                              >
                                {activeEpic.title}
                              </Link>
                            ) : (
                              <span aria-current="page">{activeEpic.title}</span>
                            )}
                          </>
                        )}
                        {isFeatureContext && (
                          <>
                            <span aria-hidden="true">/</span>
                            <span aria-current="page">{currentContextLabel}</span>
                          </>
                        )}
                      </>
                    )}
                    {!isPlanningContext && <span aria-current="page">{currentContextLabel}</span>}
                  </>
                ) : isNewTask ? (
                  <>
                    <Link to="/inbox">Inbox</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">New task</span>
                  </>
                ) : (
                  <span aria-current="page">{pageLabel}</span>
                )}
              </nav>
              <button
                type="button"
                className={styles.searchButton}
                aria-label="Search Ctrl K"
                onClick={() => setPaletteOpen(true)}
                data-node-id="390:117"
              >
                <FigmaIcon name="Search" size={17} />
                <span aria-hidden="true">Ctrl K</span>
              </button>
            </header>
            <main
              id="main"
              className={`${styles.main} ${isBoard ? styles.boardInsets : ''} ${projectsHeader || location.pathname === '/overview' ? styles.projectsMain : ''}`}
              data-node-id={isMobileEpicBoard ? undefined : '344:81'}
            >
              {!projectsHeader && location.pathname !== '/overview' && (
                <Breadcrumbs
                  pathname={location.pathname}
                  isMobileEpicBoard={isMobileEpicBoard}
                  workspaceName={activeWorkspace?.name}
                  projectName={activeProject?.name}
                />
              )}
              <Routes key={storageRevision}>
                <Route path="/" element={<TodayRoute />} />
                <Route path="/inbox" element={<InboxPage />} />
                <Route path="/inbox/new" element={<NewTaskPage />} />
                <Route path="/upcoming" element={<UpcomingPage />} />
                <Route path="/review" element={<ReviewPage />} />
                <Route path="/insights" element={<InsightsPage />} />
                <Route path="/overview" element={<OrganizationPage />} />
                <Route
                  path="/more"
                  element={
                    <MoreView
                      visibleInBar={barDestinations}
                      settingsPath={settingsPath}
                      storageLabel={storageLabel}
                      storageDetail={storageDetail}
                      storageKind={storageSnapshot.provider === 'supabase' ? 'cloud' : 'local'}
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <SettingsView
                      theme={theme}
                      onThemeChange={setTheme}
                      storageKind={storageSnapshot.provider === 'supabase' ? 'cloud' : 'local'}
                      storageLabel={storageLabel}
                      transferPath={
                        mobileWorkspaceId ? `/transfer/workspaces/${mobileWorkspaceId}` : undefined
                      }
                    />
                  }
                />
                <Route path="/settings/storage" element={<StorageSettingsPage />} />
                <Route path="/workspaces/manage" element={<WorkspaceManagementPage />} />
                <Route
                  path="/workspaces/:workspaceId/settings"
                  element={<WorkspaceSettingsPage />}
                />
                <Route path="/projects/:workspaceId/:projectId" element={<ProjectOverviewPage />} />
                <Route
                  path="/planning/:workspaceId/:projectId"
                  element={<PlanningPage projectName={activeProject?.name} />}
                />
                <Route
                  path="/planning/:workspaceId/:projectId/epics/:epicId"
                  element={<EpicDetailPage />}
                />
                <Route
                  path="/planning/:workspaceId/:projectId/board"
                  element={<EpicDetailPage />}
                />
                <Route
                  path="/planning/:workspaceId/:projectId/features/:featureId"
                  element={<FeatureDetailPage />}
                />
                <Route
                  path="/transfer/:workspaceId/:projectId"
                  element={
                    <TransferPage
                      projectName={activeProject?.name}
                      workspaceName={activeWorkspace?.name}
                    />
                  }
                />
                <Route path="/transfer/workspaces/:workspaceId" element={<TransferPage />} />
                <Route
                  path="/transfer/:workspaceId/:projectId/:scope/:destinationId"
                  element={
                    <TransferPage
                      projectName={activeProject?.name}
                      workspaceName={activeWorkspace?.name}
                    />
                  }
                />
                {ComponentGallery && (
                  <Route
                    path="/__components"
                    element={
                      <Suspense fallback={<p>Loading component host…</p>}>
                        <ComponentGallery />
                      </Suspense>
                    }
                  />
                )}
                <Route path="*" element={<p>Page not found.</p>} />
              </Routes>
            </main>
          </div>
        </div>
        <StatusBar shell={shell} />
        <BottomNavigation
          active={activeDest}
          icons={bottomIcons}
          onVisibleChange={setBarDestinations}
        />
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          commands={[
            ...[...SIDEBAR_DESTINATIONS, 'more' as const]
              .filter((id) => DESTINATIONS[id].path)
              .map((id) => ({
                id: `destination-${id}`,
                label: DESTINATIONS[id].label,
                onSelect: () => go(DESTINATIONS[id].path!),
              })),
            { id: 'new-task', label: 'New task', onSelect: () => go('/inbox/new') },
            { id: 'settings', label: 'Settings', onSelect: () => go('/settings') },
            { id: 'workspaces', label: 'Workspaces', onSelect: () => go('/workspaces/manage') },
            ...(projectWorkspaceId === navigationWorkspaceId
              ? projects.map((project) => ({
                  id: `project-${project.id}`,
                  label: `Project: ${project.name}`,
                  onSelect: () => go(`/projects/${navigationWorkspaceId}/${project.id}`),
                }))
              : []),
            {
              id: 'storage-settings',
              label: 'Storage settings',
              onSelect: () => go('/settings/storage'),
            },
            ...productDestinations
              .filter((destination) => destination.id !== 'projects')
              .filter((destination): destination is typeof destination & { path: string } =>
                Boolean(destination.path),
              )
              .map((destination) => ({
                id: destination.id,
                label: destination.label,
                onSelect: () => go(destination.path),
              })),
            ...(import.meta.env.DEV
              ? [{ id: 'components', label: 'Component host', onSelect: () => go('/__components') }]
              : []),
          ]}
        />
      </ThemeScope>
    </TodayDataProvider>
  );
}
