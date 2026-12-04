import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  organizationApi,
  type Feature,
  type PlanningOverview,
  type Project,
  type Workspace,
} from '@forge-org/api-client';
import { InboxPage } from '../inbox/index';
import { TodayDataProvider } from '../today/index';
import { NewTaskPage } from './NewTaskPage';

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
    priority: 'medium',
    status: 'backlog',
    kind: 'story',
    due_date: null,
    tags: [],
    ...stamps,
    ...overrides,
  } as Feature;
}
const empty: PlanningOverview = { epics: [], unassigned_features: [] };

function renderForm(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/inbox/new', state }]}>
      <TodayDataProvider>
        <Routes>
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/inbox/new" element={<NewTaskPage />} />
        </Routes>
      </TodayDataProvider>
    </MemoryRouter>,
  );
}

describe('New task', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(organizationApi, 'listWorkspaces').mockResolvedValue([workspace]);
    vi.spyOn(organizationApi, 'listProjects').mockResolvedValue([inbox, forge]);
    vi.spyOn(organizationApi, 'listDependencies').mockResolvedValue([]);
    vi.spyOn(organizationApi, 'planningOverview').mockResolvedValue(empty);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows the fields of the frame and starts on the title', async () => {
    renderForm();
    const title = await screen.findByRole('textbox', { name: /^Title/ });
    // Focus is set by an effect once the form has loaded, so it can land just after the field appears.
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByRole('textbox', { name: 'Notes (optional)' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Date' })).toHaveValue('none');
    expect(screen.getByTestId('new-task-destination')).toHaveTextContent('Will be saved in Inbox');
    expect(screen.getByRole('button', { name: 'Capture task' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('offers every project but the Inbox, and says where the task will go', async () => {
    renderForm();
    const select = await screen.findByRole('combobox', { name: 'Project' });
    expect(Array.from(select.querySelectorAll('option')).map((o) => o.textContent)).toEqual([
      'No project',
      'Forge',
    ]);
    fireEvent.change(select, { target: { value: 'p-forge' } });
    expect(screen.getByTestId('new-task-destination')).toHaveTextContent('Will be saved in Forge');
  });

  it('asks for a title and creates nothing without one', async () => {
    const create = vi.spyOn(organizationApi, 'createFeature');
    renderForm();
    await screen.findByRole('textbox', { name: /^Title/ });
    fireEvent.click(screen.getByRole('button', { name: 'Capture task' }));
    expect(await screen.findByText('Enter a title to capture the task.')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('saves title, notes and date in the Inbox and tells the Inbox about it', async () => {
    const create = vi
      .spyOn(organizationApi, 'createFeature')
      .mockResolvedValue(feature('Review packages', { due_date: '2026-12-07', notes: 'Theme' }));
    renderForm();
    fireEvent.change(await screen.findByRole('textbox', { name: /^Title/ }), {
      target: { value: 'Review packages' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Notes (optional)' }), {
      target: { value: 'Theme' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Date' }), {
      target: { value: 'custom' },
    });
    fireEvent.change(screen.getByLabelText('Chosen date'), { target: { value: '2026-12-07' } });
    fireEvent.click(screen.getByRole('button', { name: 'Capture task' }));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith('w1', 'p-inbox', 'Review packages', undefined, {
        due_date: '2026-12-07',
        notes: 'Theme',
      }),
    );
    expect(create).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('heading', { level: 1, name: 'Inbox' })).toBeInTheDocument();
    expect(await screen.findByText('Added “Review packages” to Inbox')).toBeInTheDocument();
  });

  it('creates the task directly in the chosen project', async () => {
    const create = vi
      .spyOn(organizationApi, 'createFeature')
      .mockResolvedValue(feature('Ship it', { project_id: 'p-forge' }));
    renderForm();
    fireEvent.change(await screen.findByRole('textbox', { name: /^Title/ }), {
      target: { value: 'Ship it' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Project' }), {
      target: { value: 'p-forge' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Capture task' }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith('w1', 'p-forge', 'Ship it', undefined, undefined),
    );
    expect(await screen.findByText('Added “Ship it” to Forge')).toBeInTheDocument();
  });

  it('keeps everything that was typed when saving fails, and does not double submit', async () => {
    let calls = 0;
    vi.spyOn(organizationApi, 'createFeature').mockImplementation(async () => {
      calls += 1;
      throw new Error('Storage unavailable');
    });
    renderForm();
    fireEvent.change(await screen.findByRole('textbox', { name: /^Title/ }), {
      target: { value: 'Keep me' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Notes (optional)' }), {
      target: { value: 'My notes' },
    });
    const submit = screen.getByRole('button', { name: 'Capture task' });
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(await screen.findByText('Storage unavailable')).toBeInTheDocument();
    expect(calls).toBe(1);
    expect(screen.getByRole('textbox', { name: /^Title/ })).toHaveValue('Keep me');
    expect(screen.getByRole('textbox', { name: 'Notes (optional)' })).toHaveValue('My notes');
  });

  it('starts from the line typed in quick capture, date included', async () => {
    renderForm({ draft: 'Pay hosting 2026-12-05' });
    expect(await screen.findByRole('textbox', { name: /^Title/ })).toHaveValue('Pay hosting');
    expect(screen.getByRole('combobox', { name: 'Date' })).toHaveValue('custom');
    expect(screen.getByLabelText('Chosen date')).toHaveValue('2026-12-05');
  });

  it('cancels back to the Inbox without saving', async () => {
    const create = vi.spyOn(organizationApi, 'createFeature');
    renderForm();
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Inbox' })).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });
});
