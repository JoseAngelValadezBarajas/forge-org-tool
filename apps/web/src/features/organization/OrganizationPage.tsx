import { type FormEvent } from 'react';
import { FigmaIcon } from '../../design/figmaIcons';
import { Link } from 'react-router-dom';
import { DialogV2 } from '@corefoundry-labs/forge-ui';
import { FormFieldV2, SearchField, TextInputV2, TextareaV2 } from '@forge-org/ui';
import { AlertV2, ButtonV2, CardV2, FeedbackStateV2, ListItemV2, ProgressV2 } from '@forge-org/ui';
import styles from './OrganizationPage.module.css';
import { useOrganizationPage } from './useOrganizationPage';

export function OrganizationPage() {
  const model = useOrganizationPage();
  const {
    activeProjects,
    createWorkspace,
    error,
    loading,
    projectDescription,
    projectDialogOpen,
    projectName,
    recentItems,
    retryWorkspaces,
    search,
    selectedWorkspace,
    summaries,
    setProjectDescription,
    setProjectDialogOpen,
    setProjectName,
    setSearch,
    setShowArchived,
    setWorkspaceDescription,
    setWorkspaceName,
    showArchived,
    submitProject,
    visibleProjects,
    workspaceDescription,
    workspaceId,
    workspaceName,
  } = model;

  if (loading) return <FeedbackStateV2 state="loading" title="Loading workspace…" />;
  if (!selectedWorkspace) {
    return (
      <div className={styles.stack}>
        {error && <AlertV2 tone="error">{error}</AlertV2>}
        <WorkspaceEmptyState
          workspaceName={workspaceName}
          setWorkspaceName={setWorkspaceName}
          workspaceDescription={workspaceDescription}
          setWorkspaceDescription={setWorkspaceDescription}
          createWorkspace={createWorkspace}
          retryWorkspaces={retryWorkspaces}
          error={error}
        />
      </div>
    );
  }

  return (
    <div className={styles.stack} data-hc-bridge="">
      <header className={styles.heading}>
        <h1>Projects</h1>
        <p>From a single task to a complete project.</p>
      </header>
      {error && <AlertV2 tone="error">{error}</AlertV2>}
      {selectedWorkspace.archived_at && (
        <AlertV2 tone="info">
          This Workspace is archived. Restore it in settings to create projects.
        </AlertV2>
      )}
      <div className={styles.toolbar} role="group" aria-label="Project list controls">
        <details className={styles.filters}>
          <summary aria-label="Project filters">
            {showArchived ? 'Archived' : `Active · ${activeProjects}`}
          </summary>
          <div className={styles.filterPanel}>
            <ButtonV2 variant="ghost" onClick={() => setShowArchived(false)}>
              Active
            </ButtonV2>
            <ButtonV2 variant="ghost" onClick={() => setShowArchived(true)}>
              Archived
            </ButtonV2>
            <SearchField
              aria-label="Search projects"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Link to={`/workspaces/${workspaceId}/settings`}>Workspace settings</Link>
            <Link to={`/transfer/workspaces/${workspaceId}`}>Import Project</Link>
          </div>
        </details>
        <ButtonV2
          className={styles.archiveFilter}
          variant="ghost"
          aria-pressed={showArchived}
          onClick={() => setShowArchived(!showArchived)}
        >
          Archived
        </ButtonV2>
        {!selectedWorkspace.archived_at && (
          <ButtonV2
            className={styles.primary}
            aria-label="New project"
            onClick={() => setProjectDialogOpen(true)}
          >
            + New<span className={styles.desktop}> project</span>
          </ButtonV2>
        )}
      </div>
      <section className={styles.projects} aria-label="Projects">
        {visibleProjects.map((project) => {
          const summary = summaries.get(project.id);
          const loaded = summary && !summary.unavailable;
          return (
            <CardV2
              data-layout="flow"
              variant="outlined"
              as="article"
              key={project.id}
              className={styles.project}
              aria-label={project.name}
              data-state={project.status === 'active' ? 'Active' : 'Archived'}
            >
              <Link className={styles.projectLink} to={`/projects/${workspaceId}/${project.id}`}>
                <FigmaIcon name="Folder" size={20} />
                <span>{project.name}</span>
                <FigmaIcon name="ChevronRight" size={18} />
              </Link>
              <p>
                {loaded
                  ? `${summary.epicCount} epics · ${summary.featureCount} items`
                  : summary?.unavailable
                    ? 'Planning summary unavailable'
                    : 'Loading project summary…'}
              </p>
              {loaded && (
                <div className={styles.progress}>
                  <ProgressV2
                    className={styles.progressTrack}
                    aria-label={`Progress for ${project.name}`}
                    value={summary.progress}
                    valueLabel={null}
                  />
                  <span aria-hidden="true">{summary.progress}%</span>
                </div>
              )}
            </CardV2>
          );
        })}
      </section>
      {visibleProjects.length === 0 && (
        <div>
          <p>
            {search.trim()
              ? 'No projects match this search and archive filter.'
              : showArchived
                ? 'No archived projects.'
                : 'No active projects.'}
          </p>
          {!showArchived &&
            !search.trim() &&
            !selectedWorkspace.archived_at &&
            activeProjects === 0 && (
              <ButtonV2 variant="secondary" onClick={() => setProjectDialogOpen(true)}>
                Create your first project
              </ButtonV2>
            )}
        </div>
      )}
      {!showArchived && visibleProjects.length > 0 && (
        <section aria-label="Recent activity" className={styles.recent}>
          <h2>Recent</h2>
          {recentItems.length > 0 ? (
            recentItems
              .slice(0, 1)
              .map((item) => (
                <ListItemV2
                  key={item.href}
                  title={item.title}
                  secondary={`${item.project.name} · ${'feature_count' in item ? `${item.feature_count} work ${item.feature_count === 1 ? 'item' : 'items'}` : item.status.replaceAll('_', ' ')}`}
                  control={Link}
                  controlProps={{ to: item.href, 'aria-label': item.title }}
                  href={item.href}
                />
              ))
          ) : (
            <p>No recent updates.</p>
          )}
        </section>
      )}

      <DialogV2
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setProjectDialogOpen(false);
        }}
        title="Create project"
        description="Give this project a name. You can add its Epics from the project board."
        open={projectDialogOpen}
      >
        {error && <AlertV2 tone="error">{error}</AlertV2>}
        <form onSubmit={(event) => void submitProject(event)} className={styles.form}>
          <FormFieldV2 label="Project name">
            <TextInputV2
              aria-label="Project name"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              required
            />
          </FormFieldV2>
          <FormFieldV2 label="Description">
            <TextareaV2
              aria-label="Project description"
              rows={3}
              value={projectDescription}
              onChange={(event) => setProjectDescription(event.target.value)}
            />
          </FormFieldV2>
          <div className={styles.formActions}>
            <ButtonV2 type="button" variant="secondary" onClick={() => setProjectDialogOpen(false)}>
              Cancel
            </ButtonV2>
            <ButtonV2 type="submit">Create project</ButtonV2>
          </div>
        </form>
      </DialogV2>
    </div>
  );
}

function WorkspaceEmptyState({
  workspaceName,
  setWorkspaceName,
  workspaceDescription,
  setWorkspaceDescription,
  createWorkspace,
  retryWorkspaces,
  error,
}: {
  workspaceName: string;
  setWorkspaceName: (value: string) => void;
  workspaceDescription: string;
  setWorkspaceDescription: (value: string) => void;
  createWorkspace: (event: FormEvent) => void;
  retryWorkspaces: () => void;
  error: string;
}) {
  return (
    <CardV2 variant="outlined" className={styles.emptyState}>
      <h1>No workspaces yet</h1>
      <p>Create a Workspace to organize projects and planning.</p>
      {error && (
        <ButtonV2 variant="secondary" onClick={() => void retryWorkspaces()}>
          Retry loading workspaces
        </ButtonV2>
      )}
      <form onSubmit={createWorkspace} className={styles.form} aria-label="Create first workspace">
        <FormFieldV2 label="Workspace name">
          <TextInputV2
            aria-label="Workspace name"
            value={workspaceName}
            onChange={(event) => setWorkspaceName(event.target.value)}
            required
          />
        </FormFieldV2>
        <FormFieldV2 label="Workspace description">
          <TextareaV2
            aria-label="Workspace description"
            rows={3}
            value={workspaceDescription}
            onChange={(event) => setWorkspaceDescription(event.target.value)}
          />
        </FormFieldV2>
        <ButtonV2 type="submit">Create Workspace</ButtonV2>
      </form>
    </CardV2>
  );
}
