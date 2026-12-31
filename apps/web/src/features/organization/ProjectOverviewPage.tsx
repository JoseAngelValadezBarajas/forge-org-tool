import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { FigmaIcon } from '../../design/figmaIcons';
import { DialogV2 } from '@corefoundry-labs/forge-ui';
import { FormFieldV2, TextInputV2, TextareaV2 } from '@forge-org/ui';
import { AlertV2, ButtonV2, FeedbackStateV2, ListItemV2 } from '@forge-org/ui';
import styles from './ProjectOverviewPage.module.css';
import { useProjectOverviewController } from './useProjectOverviewController';

export function ProjectOverviewPage() {
  const { workspaceId = '', projectId = '' } = useParams();
  const [params] = useSearchParams();
  return (
    <ProjectOverview
      key={`${workspaceId}/${projectId}`}
      workspaceId={workspaceId}
      projectId={projectId}
      epicsOnly={params.get('view') === 'epics'}
    />
  );
}

function ProjectOverview({
  workspaceId,
  projectId,
  epicsOnly,
}: {
  workspaceId: string;
  projectId: string;
  epicsOnly: boolean;
}) {
  const model = useProjectOverviewController({ workspaceId, projectId });
  const {
    overview,
    project,
    activeEpics,
    featureCount,
    progress,
    loadError,
    retryLoad,
    busy,
    setName,
    setDescription,
    setEditing,
    setConfirmArchive,
    clearFeedback,
    mutate,
  } = model;
  const base = `/projects/${workspaceId}/${projectId}`;
  const planning = `/planning/${workspaceId}/${projectId}`;

  if (loadError)
    return (
      <FeedbackStateV2
        state="error"
        title="Project overview unavailable"
        description={loadError}
        actions={<ButtonV2 onClick={retryLoad}>Retry loading overview</ButtonV2>}
      />
    );
  if (!overview || !project)
    return <FeedbackStateV2 state="loading" title="Loading project overview" />;

  const listedEpics = epicsOnly
    ? overview.planning.epics
    : activeEpics.filter((epic) => epic.status !== 'done');
  const newEpic =
    project.status === 'active' && !overview.workspace.archived_at ? (
      <ButtonV2
        className={styles.primary}
        aria-label="New Epic"
        onClick={() => model.openEpic(true)}
      >
        + Epic
      </ButtonV2>
    ) : null;
  return (
    <div className={styles.stack} data-hc-bridge="">
      <header className={styles.heading}>
        <h1>{project.name}</h1>
        <p>
          {activeEpics.length} epics · {featureCount} items · {overview.workspace.name}
        </p>
        <details className={styles.actions}>
          <summary aria-label="Project actions">⋯</summary>
          <div className={styles.actionPanel} role="region" aria-label="Project details">
            {project.description && <p>{project.description}</p>}
            <p>{progress}% completed</p>
            <p>{project.status}</p>
            {project.archived_at && (
              <time dateTime={project.archived_at}>{project.archived_at}</time>
            )}
            <time dateTime={project.updated_at}>{project.updated_at}</time>
            <ButtonV2
              variant="ghost"
              disabled={busy}
              onClick={() => {
                clearFeedback();
                setName(project.name);
                setDescription(project.description ?? '');
                setEditing(true);
              }}
            >
              Edit project
            </ButtonV2>
            <ButtonV2
              variant="ghost"
              disabled={busy}
              onClick={() => {
                if (project.status === 'archived') void mutate('restore');
                else setConfirmArchive(true);
              }}
            >
              {project.status === 'archived' ? 'Restore project' : 'Archive project'}
            </ButtonV2>
            <Link to={`/transfer/${workspaceId}/${projectId}`}>Transfer / export</Link>
            <Link to={`/transfer/${workspaceId}/${projectId}/epics/${projectId}`}>Import Epic</Link>
          </div>
        </details>
      </header>
      <div className={styles.toolbar}>
        <nav className={styles.sections} aria-label="Project sections">
          <Link to={base} aria-current={epicsOnly ? undefined : 'page'}>
            Overview
          </Link>
          <Link to={`${base}?view=epics`} aria-current={epicsOnly ? 'page' : undefined}>
            Epics
          </Link>
          <NavLink to={`${planning}/board`}>Board</NavLink>
        </nav>
      </div>
      <section className={styles.epics} aria-labelledby="project-epics">
        <h2 id="project-epics">
          {epicsOnly ? 'Epics' : 'Active Epics'}
          <span>{listedEpics.length}</span>
        </h2>
        {listedEpics.map((epic) => (
          <ListItemV2
            key={epic.id}
            className={styles.epic}
            title={<span className={styles.epicTitle}>{epic.title}</span>}
            secondary={
              <span className={styles.epicMeta}>
                {epic.features.length} items · {epic.progress ?? 0}%
                {epic.archived_at ? ' · Archived' : ''}
              </span>
            }
            control={Link}
            controlProps={{ to: `${planning}/epics/${epic.id}`, 'aria-label': epic.title }}
            href={`${planning}/epics/${epic.id}`}
            chevron={false}
            end={<FigmaIcon name="ChevronRight" className={styles.chevron} size={18} />}
          />
        ))}
        {listedEpics.length === 0 && <p>No {epicsOnly ? '' : 'active '}Epics yet.</p>}
      </section>
      <section className={styles.milestone} aria-labelledby="next-milestone">
        <h2 id="next-milestone">Next milestone</h2>
        <p>No milestone scheduled.</p>
      </section>
      {newEpic}
      {model.success && <AlertV2 tone="success">{model.success}</AlertV2>}
      {model.mutationError && (
        <AlertV2
          tone="error"
          actions={
            <ButtonV2
              disabled={busy}
              onClick={() => {
                if (model.mutationError?.action === 'archive') setConfirmArchive(true);
                else if (model.mutationError) void mutate(model.mutationError.action);
              }}
            >
              Retry update
            </ButtonV2>
          }
        >
          {model.mutationError.message}
        </AlertV2>
      )}
      <DialogV2 open={model.epicOpen} onOpenChange={model.openEpic} title="New Epic">
        {model.epicError && <AlertV2 tone="error">{model.epicError}</AlertV2>}
        <form className={styles.form} onSubmit={(event) => void model.createEpic(event)}>
          <FormFieldV2 label="Epic title">
            <TextInputV2 name="title" required disabled={busy} />
          </FormFieldV2>
          <FormFieldV2 label="Description">
            <TextareaV2 name="description" disabled={busy} />
          </FormFieldV2>
          <ButtonV2 type="submit" disabled={busy}>
            Create Epic
          </ButtonV2>
        </form>
      </DialogV2>
      <DialogV2 open={model.editing} onOpenChange={setEditing} title="Edit project">
        <form className={styles.form} onSubmit={model.save}>
          <FormFieldV2 label="Project name">
            <TextInputV2
              required
              value={model.name}
              disabled={busy}
              onChange={(event) => setName(event.target.value)}
            />
          </FormFieldV2>
          <FormFieldV2 label="Description">
            <TextareaV2
              value={model.description}
              disabled={busy}
              onChange={(event) => setDescription(event.target.value)}
            />
          </FormFieldV2>
          <ButtonV2 type="submit" disabled={busy}>
            Save project
          </ButtonV2>
        </form>
      </DialogV2>
      <DialogV2
        open={model.confirmArchive}
        onOpenChange={setConfirmArchive}
        title="Archive project?"
        description={`Archive ${project.name}? Planning will be read-only until the Project is restored.`}
        footer={
          <>
            <ButtonV2 variant="secondary" onClick={() => setConfirmArchive(false)}>
              Cancel
            </ButtonV2>
            <ButtonV2 disabled={busy} onClick={() => void mutate('archive')}>
              Confirm archive
            </ButtonV2>
          </>
        }
      />
    </div>
  );
}
