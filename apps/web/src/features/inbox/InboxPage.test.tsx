import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  organizationApi,
  type Feature,
  type PlanningOverview,
  type Project,
  type Workspace,
} from '@forge-org/api-client';
import { TodayDataProvider } from '../today/index';
import { InboxPage } from './InboxPage';

const stamps = { created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z' };
const workspace: Workspace = { id: 'w1', name: 'Personal', description: null, ...stamps };
function project(id: string, name: string): Project {
  return {
    id,
    workspace_id: 'w1',
    name,
    description: null,
    status: 'active',
    archived_at: null,
    ...stamps,
  } as Project;
}
const inbox = project('p-inbox', 'Inbox');
const forge = project('p-forge', 'Forge');

function feature(id: string, overrides: Partial<Feature> = {}): Feature {
  return {
    id,
    project_id: 'p-inbox',
    epic_id: null,
    title: id,
    description: null,
    goal: null,
    priority: 'medium',
    status: 'backlog',
    kind: 'story',
    due_date: null,
    tags: [],
    ...stamps,
    ...overrides,
  } as Feature;
}

function overview(...features: Feature[]): PlanningOverview {
  return { epics: [], unassigned_features: features };
}

function renderInbox() {
  return render(
    <MemoryRouter initialEntries={['/inbox']}>
      <TodayDataProvider>
        <InboxPage />
      </TodayDataProvider>
    </MemoryRouter>,
  );
}

describe('Inbox', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(organizationApi, 'listWorkspaces').mockResolvedValue([workspace]);
    vi.spyOn(organizationApi, 'listProjects').mockResolvedValue([inbox, forge]);
    vi.spyOn(organizationApi, 'listDependencies').mockResolvedValue([]);
    vi.spyOn(organizationApi, 'planningOverview').mockImplementation(async (_w, projectId) =>
      projectId === 'p-inbox'
        ? overview(
            feature('Evaluate component'),
            feature('Improve first load'),
            feature('Has epic', { epic_id: 'e1' }),
            feature('Finished', { status: 'done' }),
          )
        : overview(),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('lists only what is pending to organize, with the Figma composition', async () => {
    renderInbox();
    expect(await screen.findByRole('heading', { level: 1, name: 'Inbox' })).toBeInTheDocument();
    expect(screen.getByText('Capture first. Organize later.')).toBeInTheDocument();
    const section = screen.getByRole('region', { name: /Unorganized/ });
    const rows = within(section).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(section).getByRole('link', { name: 'Evaluate component' })).toHaveAttribute(
      'href',
      '/planning/w1/p-inbox/features/' + 'Evaluate component',
    );
    expect(within(rows[0]).getByText(/^No project · Captured/)).toBeInTheDocument();
    expect(screen.getByTestId('inbox-count')).toHaveTextContent('2 items to organize');
    expect(screen.queryByRole('link', { name: 'Has epic' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Finished' })).not.toBeInTheDocument();
  });

  it('shows a sober empty state and no triage when nothing is pending', async () => {
    vi.mocked(organizationApi.planningOverview).mockResolvedValue(overview());
    renderInbox();
    expect(await screen.findByTestId('inbox-empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Organize/ })).not.toBeInTheDocument();
  });

  it('captures a task into the Inbox project, once, and keeps the text on failure', async () => {
    const created = feature('Buy domain');
    const createFeature = vi
      .spyOn(organizationApi, 'createFeature')
      .mockRejectedValueOnce(new Error('Storage unavailable'))
      .mockResolvedValueOnce(created);
    renderInbox();
    const field = await screen.findByRole('textbox', { name: 'Capture a task' });
    fireEvent.change(field, { target: { value: 'Buy domain' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Storage unavailable')).toBeInTheDocument();
    expect(field).toHaveValue('Buy domain');

    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(field).toHaveValue(''));
    expect(createFeature).toHaveBeenLastCalledWith(
      'w1',
      'p-inbox',
      'Buy domain',
      undefined,
      undefined,
    );
    expect(
      within(screen.getByRole('region', { name: /Unorganized/ })).getByRole('link', {
        name: 'Buy domain',
      }),
    ).toBeInTheDocument();
  });

  it('reads a natural date in the capture line and saves it without moving the task', async () => {
    const createFeature = vi
      .spyOn(organizationApi, 'createFeature')
      .mockResolvedValue(feature('Pay hosting', { due_date: '2026-12-05' }));
    renderInbox();
    const field = await screen.findByRole('textbox', { name: 'Capture a task' });
    fireEvent.change(field, { target: { value: 'Pay hosting 2026-12-05' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(createFeature).toHaveBeenCalled());
    expect(createFeature).toHaveBeenCalledWith('w1', 'p-inbox', 'Pay hosting', undefined, {
      due_date: '2026-12-05',
    });
  });

  describe('checkbox and selection are different things', () => {
    it('the circle completes the task and offers Undo; it never selects', async () => {
      const update = vi
        .spyOn(organizationApi, 'updateFeature')
        .mockImplementation(async (_w, _p, id, values) => feature(String(id), values as never));
      renderInbox();
      fireEvent.click(await screen.findByRole('checkbox', { name: 'Complete Evaluate component' }));

      await waitFor(() =>
        expect(update).toHaveBeenCalledWith('w1', 'p-inbox', 'Evaluate component', {
          status: 'done',
        }),
      );
      await waitFor(() =>
        expect(screen.queryByRole('link', { name: 'Evaluate component' })).not.toBeInTheDocument(),
      );
      expect(screen.getByTestId('inbox-count')).toHaveTextContent('1 item to organize');

      fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
      expect(await screen.findByRole('link', { name: 'Evaluate component' })).toBeInTheDocument();
      expect(update).toHaveBeenLastCalledWith('w1', 'p-inbox', 'Evaluate component', {
        status: 'backlog',
      });
    });

    it('selecting happens from the row menu, marks the row and changes the count', async () => {
      renderInbox();
      fireEvent.click(
        await screen.findByRole('button', { name: 'Actions for Improve first load' }),
      );
      fireEvent.click(await screen.findByRole('menuitem', { name: 'Select to organize' }));

      const row = screen.getByRole('link', { name: 'Improve first load' }).closest('li')!;
      expect(row).toHaveAttribute('data-selected', 'true');
      expect(screen.getByTestId('inbox-count')).toHaveTextContent('1 of 2 selected');
      expect(
        screen.getByRole('checkbox', { name: 'Complete Improve first load' }),
      ).not.toBeChecked();
    });
  });

  describe('organizing', () => {
    async function openBulk() {
      fireEvent.click(await screen.findByRole('button', { name: /Organize/ }));
      return screen.findByRole('dialog');
    }

    it('without a selection the action covers everything pending', async () => {
      renderInbox();
      const dialog = await openBulk();
      expect(within(dialog).getByText('2 tasks')).toBeInTheDocument();
    });

    it('applies project and priority to the selection only', async () => {
      const move = vi
        .spyOn(organizationApi, 'moveFeature')
        .mockImplementation(async (_w, _p, id) => feature(String(id), { project_id: 'p-forge' }));
      const update = vi
        .spyOn(organizationApi, 'updateFeature')
        .mockImplementation(async (_w, _p, id, values) => feature(String(id), values as never));
      renderInbox();
      fireEvent.click(
        await screen.findByRole('button', { name: 'Actions for Improve first load' }),
      );
      fireEvent.click(await screen.findByRole('menuitem', { name: 'Select to organize' }));

      const dialog = await openBulk();
      expect(within(dialog).getByText('1 task')).toBeInTheDocument();
      fireEvent.change(within(dialog).getByLabelText('Project'), { target: { value: 'p-forge' } });
      fireEvent.change(within(dialog).getByLabelText('Priority'), { target: { value: 'high' } });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Organize' }));

      await waitFor(() =>
        expect(move).toHaveBeenCalledWith('w1', 'p-inbox', 'Improve first load', 'p-forge', null),
      );
      expect(move).toHaveBeenCalledTimes(1);
      await waitFor(() =>
        expect(update).toHaveBeenCalledWith('w1', 'p-forge', 'Improve first load', {
          priority: 'high',
        }),
      );
      expect(await screen.findByText('Organized 1 task')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Improve first load' })).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Evaluate component' })).toBeInTheDocument();
    });

    it('does not widen the open dialog when the only selected task disappears', async () => {
      const update = vi
        .spyOn(organizationApi, 'updateFeature')
        .mockImplementation(async (_w, _p, id, values) => feature(String(id), values as never));
      renderInbox();
      fireEvent.click(
        await screen.findByRole('button', { name: 'Actions for Improve first load' }),
      );
      fireEvent.click(await screen.findByRole('menuitem', { name: 'Select to organize' }));
      const complete = screen.getByRole('checkbox', { name: 'Complete Improve first load' });
      const dialog = await openBulk();
      fireEvent.click(complete);
      await waitFor(() =>
        expect(screen.getByTestId('inbox-count')).toHaveTextContent('1 item to organize'),
      );
      fireEvent.change(within(dialog).getByLabelText('Priority'), { target: { value: 'high' } });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Organize' }));
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith('w1', 'p-inbox', 'Improve first load', {
        status: 'done',
      });
    });

    it('keeps the tasks that failed, lists why, and does not lose the others', async () => {
      vi.spyOn(organizationApi, 'moveFeature').mockImplementation(async (_w, _p, id) => {
        if (id === 'Improve first load') throw new Error('Dependencies block the move');
        return feature(String(id), { project_id: 'p-forge' });
      });
      renderInbox();
      const dialog = await openBulk();
      fireEvent.change(within(dialog).getByLabelText('Project'), { target: { value: 'p-forge' } });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Organize' }));

      expect(await within(dialog).findByText(/Dependencies block the move/)).toBeInTheDocument();
      expect(within(dialog).getByText(/“Improve first load”/)).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      // The one that failed is still here, selected for a retry; the one that moved is gone.
      expect(screen.getByRole('link', { name: 'Improve first load' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Evaluate component' })).not.toBeInTheDocument();
      expect(screen.getByTestId('inbox-count')).toHaveTextContent('1 of 1 selected');
    });
  });
});
