import { Link } from 'react-router-dom';
import { TooltipV2 } from '@corefoundry-labs/forge-ui';
import { AlertV2 } from '@forge-org/ui';
import { PanelLeft, PanelRight } from '@forge-org/ui';
import { FigmaIcon } from '../../../../design/figmaIcons';
import { useTodayCounts } from '../../../../features/today';
import { DESTINATIONS, SIDEBAR_DESTINATIONS, type DestinationId } from '../../destinations';
import { destinationIcons } from '../../destinationIcons';
import type { ApplicationShell } from '../../useApplicationShell';
import { NavigationItem } from '../NavigationItem';
import { NavigationThemeScope } from '../NavigationThemeScope';
import styles from './AppSidebar.module.css';

const icons = destinationIcons(16);

/** The desktop sidebar (Figma 390:30): identity, destinations with counts, projects, settings. */
export function AppSidebar({ shell }: { shell: ApplicationShell }) {
  const {
    navigationError,
    navigationWorkspaceId,
    activeDest,
    context,
    sidebarCollapsed,
    setSidebarCollapsed,
    projectWorkspaceId,
    projects,
    location,
    projectsHeader,
    settingsPath,
    go,
  } = shell;
  const counts = useTodayCounts();
  const projectLinks =
    projectsHeader || location.pathname === '/overview'
      ? projects.filter((project) => project.name.trim().toLowerCase() !== 'inbox')
      : projects;
  const toggleLabel = sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
  const countFor = (id: DestinationId): number =>
    id === 'today' ? (counts?.today ?? 0) : id === 'inbox' ? (counts?.inbox ?? 0) : 0;

  return (
    <NavigationThemeScope>
      <aside
        id="app-sidebar"
        className={styles.sidebar}
        data-testid="app-sidebar"
        data-hc-bridge=""
        data-collapsed={String(sidebarCollapsed)}
        data-node-id="390:30"
      >
        <div className={styles.header}>
          <Link to="/" className={styles.brand} data-node-id="390:31">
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
        <div className={styles.rule} aria-hidden="true" />
        {navigationError && (
          <AlertV2 tone="error" className={styles.error}>
            {navigationError}
          </AlertV2>
        )}
        <nav aria-label="Primary navigation" className={styles.nav}>
          <h2 className={styles.sectionTitle}>Workspace</h2>
          {SIDEBAR_DESTINATIONS.map((id) => {
            const destination = DESTINATIONS[id];
            const count = countFor(id);
            return (
              <NavigationItem
                key={id}
                to={destination.path ?? '/'}
                label={destination.label}
                icon={icons[id]}
                trailing={
                  count > 0 ? (
                    <span className={styles.count} aria-label={`${count} open`}>
                      {count}
                    </span>
                  ) : undefined
                }
                active={activeDest === id}
                disabled={!destination.path}
                title={
                  destination.path ? destination.label : `${destination.label}: ${destination.note}`
                }
                aria-label={
                  destination.path ? undefined : `${destination.label} (not available yet)`
                }
                className={styles.item}
              />
            );
          })}
        </nav>
        {navigationWorkspaceId && (
          <>
            <div className={styles.rule} aria-hidden="true" />
            <nav aria-label="Project navigation" className={styles.nav}>
              <div className={styles.sectionRow}>
                <h2 className={styles.sectionTitle}>Projects</h2>
                <button
                  type="button"
                  className={styles.sectionButton}
                  aria-label="New project"
                  onClick={() => go('/overview?new=project')}
                >
                  <FigmaIcon name="Plus" size={14} />
                </button>
              </div>
              {projectWorkspaceId !== navigationWorkspaceId ? (
                <span className={styles.empty}>Loading projects…</span>
              ) : projectLinks.length === 0 ? (
                <span className={styles.empty}>No active projects</span>
              ) : (
                projectLinks.map((project) => (
                  <NavigationItem
                    key={project.id}
                    to={`/projects/${navigationWorkspaceId}/${project.id}`}
                    label={project.name}
                    icon={<FigmaIcon name="Folder" size={14} />}
                    active={context?.projectId === project.id}
                    title={project.name}
                    className={`${styles.item} ${styles.projectItem}`}
                  />
                ))
              )}
            </nav>
          </>
        )}
        <div className={styles.footer}>
          <NavigationItem
            to={settingsPath}
            label="Settings"
            icon={<FigmaIcon name="Settings" size={16} />}
            active={activeDest === 'settings'}
            className={styles.item}
          />
        </div>
      </aside>
    </NavigationThemeScope>
  );
}
