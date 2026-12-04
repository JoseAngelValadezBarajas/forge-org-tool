import { Link } from 'react-router-dom';
import { AlertV2, DropdownMenuV2, SearchField, TooltipV2 } from '@corefoundry-labs/forge-ui';
import {
  ChevronDown,
  ChevronRight,
  Layers,
  PanelLeft,
  PanelRight,
  Search,
  Settings,
} from '@corefoundry-labs/forge-icons';
import { DESTINATIONS, SIDEBAR_DESTINATIONS } from '../../destinations';
import { destinationIcons } from '../../destinationIcons';
import type { ApplicationShell } from '../../useApplicationShell';
import { NavigationItem } from '../NavigationItem';
import { NavigationThemeScope } from '../NavigationThemeScope';
import { WorkspaceSwitcher } from '../WorkspaceSwitcher';
import styles from './AppSidebar.module.css';

const icons = destinationIcons(16);

/** The desktop sidebar: identity, workspace, primary destinations, real projects, storage. */
export function AppSidebar({ shell }: { shell: ApplicationShell }) {
  const {
    workspaces,
    navigationError,
    navigationWorkspaceId,
    activeWorkspace,
    workspaceFallbackName,
    activeDest,
    context,
    sidebarCollapsed,
    setSidebarCollapsed,
    projectWorkspaceId,
    projects,
    filteredProjects,
    projectsExpanded,
    setProjectsExpanded,
    projectSearchOpen,
    setProjectSearchOpen,
    projectQuery,
    setProjectQuery,
    storageSnapshot,
    storageLabel,
    configuredStorageProviders,
    settingsPath,
    go,
    selectStorageProvider,
    selectWorkspace,
  } = shell;
  const toggleLabel = sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <NavigationThemeScope>
      <aside
        id="app-sidebar"
        className={styles.sidebar}
        data-testid="app-sidebar"
        data-collapsed={String(sidebarCollapsed)}
        data-node-id="344:83"
      >
        <div className={styles.header}>
          <Link to="/" className={styles.brand} data-node-id="344:84">
            <span className={styles.mark} aria-hidden="true">
              F
            </span>
            <span className={styles.brandName}>FORGE</span>
          </Link>
          <TooltipV2 content={toggleLabel} placement="right">
            <button
              type="button"
              className={styles.toggle}
              aria-label={toggleLabel}
              aria-controls="app-sidebar"
              aria-expanded={!sidebarCollapsed}
              data-testid="sidebar-toggle"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            >
              {sidebarCollapsed ? (
                <PanelRight aria-hidden="true" size={16} />
              ) : (
                <PanelLeft aria-hidden="true" size={16} />
              )}
            </button>
          </TooltipV2>
        </div>
        <WorkspaceSwitcher
          value={navigationWorkspaceId}
          workspaces={workspaces.map((workspace) => ({
            id: workspace.id,
            name: workspace.archived_at ? `${workspace.name} (archived)` : workspace.name,
          }))}
          onChange={selectWorkspace}
          onManage={() => go('/workspaces/manage')}
          currentName={activeWorkspace?.name ?? workspaceFallbackName}
          dataNodeId="344:89"
          compact={sidebarCollapsed}
          hideLabel
        />
        {navigationError && (
          <AlertV2 tone="error" className={styles.error}>
            {navigationError}
          </AlertV2>
        )}
        <nav aria-label="Primary navigation" className={styles.nav}>
          <h2 className={styles.sectionTitle}>Workspace</h2>
          {SIDEBAR_DESTINATIONS.map((id) => {
            const destination = DESTINATIONS[id];
            return (
              <NavigationItem
                key={id}
                to={destination.path ?? '/'}
                label={destination.label}
                icon={icons[id]}
                active={activeDest === id}
                disabled={!destination.path}
                title={
                  destination.path ? destination.label : `${destination.label}: ${destination.note}`
                }
                aria-label={
                  destination.path ? destination.label : `${destination.label} (not available yet)`
                }
                className={styles.item}
              />
            );
          })}
        </nav>
        {navigationWorkspaceId && (
          <nav aria-label="Project navigation" className={styles.nav}>
            <div className={styles.sectionRow}>
              <h2 className={styles.sectionTitle}>Projects</h2>
              <button
                type="button"
                className={styles.sectionButton}
                aria-label="Open project search"
                aria-expanded={projectSearchOpen}
                onClick={() => setProjectSearchOpen((open) => !open)}
              >
                <Search aria-hidden="true" size={16} />
              </button>
              <button
                type="button"
                className={styles.sectionButton}
                aria-label={projectsExpanded ? 'Collapse projects' : 'Expand projects'}
                aria-expanded={projectsExpanded}
                onClick={() => setProjectsExpanded((expanded) => !expanded)}
              >
                {projectsExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            </div>
            {projectSearchOpen && (
              <SearchField
                aria-label="Search projects"
                className={styles.search}
                value={projectQuery}
                onChange={(event) => setProjectQuery(event.currentTarget.value)}
                placeholder="Search projects"
                clearLabel="Clear project search"
                onClear={() => setProjectQuery('')}
              />
            )}
            {projectsExpanded && (
              <div className={styles.projectList}>
                {projectWorkspaceId !== navigationWorkspaceId ? (
                  <span className={styles.empty}>Loading projects…</span>
                ) : projects.length === 0 ? (
                  <span className={styles.empty}>No active projects</span>
                ) : filteredProjects.length === 0 ? (
                  <span className={styles.empty}>No matching projects</span>
                ) : (
                  filteredProjects.map((project) => (
                    <NavigationItem
                      key={project.id}
                      to={`/projects/${navigationWorkspaceId}/${project.id}`}
                      label={project.name}
                      icon={<Layers aria-hidden="true" size={14} />}
                      active={context?.projectId === project.id}
                      title={project.name}
                      className={styles.item}
                    />
                  ))
                )}
              </div>
            )}
          </nav>
        )}
        <div className={styles.footer}>
          <NavigationItem
            to={settingsPath ?? '/'}
            label="Settings"
            icon={<Settings aria-hidden="true" size={16} />}
            active={activeDest === 'settings'}
            disabled={!settingsPath}
            className={styles.item}
          />
          <DropdownMenuV2
            aria-label="Storage providers"
            placement="top"
            density="comfortable"
            trigger={
              <button
                type="button"
                className={styles.storage}
                aria-label={`Storage providers: ${storageLabel}`}
                data-status={storageSnapshot.status}
              >
                <span className={styles.statusDot} aria-hidden="true" />
                <span className={styles.storageLabel}>{storageLabel}</span>
                <ChevronDown aria-hidden="true" size={14} className={styles.storageChevron} />
              </button>
            }
            items={[
              {
                id: 'configure-storage',
                label: 'Configure storage',
                icon: <Settings aria-hidden="true" size={15} />,
                onSelect: () => go('/settings/storage'),
              },
              { type: 'separator', id: 'storage-separator' },
              ...configuredStorageProviders.map((provider) => ({
                id: `storage-${provider}`,
                label: `${provider === 'local' ? 'Local SQLite' : 'Supabase'}${
                  storageSnapshot.provider === provider ? ' (active)' : ''
                }`,
                onSelect: () => selectStorageProvider(provider),
              })),
            ]}
          />
        </div>
      </aside>
    </NavigationThemeScope>
  );
}
