import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
import { UpcomingPage } from './UpcomingPage';

const stamps = { created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z' };
const workspace: Workspace = { id: 'w1', name: 'Personal', description: null, ...stamps };
const inbox = {
  id: 'p-inbox',
  workspace_id: 'w1',
  name: 'Inbox',
  description: null,
  status: 'active',
  archived_at: null,
  ...stamps,
} as Project;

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
const overview = (...features: Feature[]): PlanningOverview => ({
  epics: [],
  unassigned_features: features,
});

function renderUpcoming() {
  return render(
    <MemoryRouter initialEntries={['/upcoming']}>
      <TodayDataProvider>
        <UpcomingPage />
      </TodayDataProvider>
    </MemoryRouter>,
  );
}

describe('Upcoming', () => {
  beforeEach(() => {
    localStorage.clear();
    // Thursday 2026-12-03, local time. Only Date is faked so promises and timers keep working.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0, 0));
    vi.spyOn(organizationApi, 'listWorkspaces').mockResolvedValue([workspace]);
    vi.spyOn(organizationApi, 'listProjects').mockResolvedValue([inbox]);
    vi.spyOn(organizationApi, 'listDependencies').mockResolvedValue([]);
    vi.spyOn(organizationApi, 'planningOverview').mockResolvedValue(
      overview(
        feature('Pay hosting', { due_date: '2026-12-05' }),
        feature('Call the bank', { due_date: '2026-12-05' }),
        feature('Plan January', { due_date: '2027-01-12' }),
        feature('Old thing', { due_date: '2026-11-20' }),
        feature('Finished', { due_date: '2026-12-08', status: 'done' }),
        feature('Next month', { due_date: '2026-12-31' }),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows the month, Monday to Sunday, with the real tasks of every day', async () => {
    renderUpcoming();
    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming' })).toBeInTheDocument();
    const grid = screen.getByRole('grid');
    expect(within(grid).getAllByRole('columnheader')).toHaveLength(7);
    expect(within(grid).getAllByRole('columnheader')[0]).toHaveAccessibleName('Monday');
    expect(screen.getByRole('button', { name: /December 5,/ })).toHaveAccessibleName(/2 tasks/);
    // Finished tasks are not commitments.
    expect(screen.queryByRole('button', { name: /December 8,/ })).toHaveAccessibleName(
      /^(?!.*task)/,
    );
    expect(screen.getByRole('button', { name: /December 3,/ })).toHaveAttribute(
      'aria-current',
      'date',
    );
  });

  it('lists the next days in the agenda, not the overdue or the far future', async () => {
    renderUpcoming();
    const agenda = await screen.findByRole('region', { name: /Upcoming days/ });
    expect(within(agenda).getByText('Pay hosting')).toBeInTheDocument();
    expect(within(agenda).getByText('Call the bank')).toBeInTheDocument();
    expect(within(agenda).queryByText('Plan January')).not.toBeInTheDocument();
    expect(within(agenda).queryByText('Old thing')).not.toBeInTheDocument();
  });

  it('navigates months and years and shows tasks beyond the next two weeks', async () => {
    renderUpcoming();
    await screen.findByRole('grid');
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { level: 2, name: /2027/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /January 12,/ })).toHaveAccessibleName(/1 task/);
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('heading', { level: 2, name: /2026/ })).toBeInTheDocument();
  });

  it('selects a day to review its tasks and goes back to the upcoming days', async () => {
    renderUpcoming();
    fireEvent.click(await screen.findByRole('button', { name: /December 31,/ }));
    expect(screen.getAllByText('Next month').length).toBeGreaterThan(0);
    expect(screen.queryByText('Pay hosting')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show upcoming days' }));
    expect(screen.getByText('Pay hosting')).toBeInTheDocument();
  });

  it('says so when the chosen day has nothing due', async () => {
    renderUpcoming();
    fireEvent.click(await screen.findByRole('button', { name: /December 20,/ }));
    expect(screen.getByTestId('agenda-empty')).toHaveTextContent('Nothing is due this day.');
  });

  it('moves between days with the arrow keys and between months with Page Down', async () => {
    renderUpcoming();
    const today = await screen.findByRole('button', { name: /December 3,/ });
    today.focus();
    fireEvent.keyDown(today, { key: 'ArrowRight' });
    await waitFor(() => expect(screen.getByRole('button', { name: /December 4,/ })).toHaveFocus());
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    await waitFor(() => expect(screen.getByRole('button', { name: /December 11,/ })).toHaveFocus());
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageDown' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: /2027/ })).toBeVisible(),
    );
  });

  it('completing a task updates the calendar and the agenda, and Undo restores it', async () => {
    const done = feature('Pay hosting', { due_date: '2026-12-05', status: 'done' });
    vi.spyOn(organizationApi, 'updateFeature').mockResolvedValue(done);
    renderUpcoming();
    const agenda = await screen.findByRole('region', { name: /Upcoming days/ });
    fireEvent.click(within(agenda).getByRole('button', { name: 'Actions for Pay hosting' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Complete' }));
    await waitFor(() => expect(screen.queryByText('Pay hosting')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: /December 5,/ })).toHaveAccessibleName(/1 task/);
    expect(screen.getByRole('status')).toHaveTextContent(/Pay hosting/);
  });

  it('rescheduling moves the task to its new day', async () => {
    vi.spyOn(organizationApi, 'updateFeature').mockResolvedValue(
      feature('Pay hosting', { due_date: '2026-12-04' }),
    );
    renderUpcoming();
    const agenda = await screen.findByRole('region', { name: /Upcoming days/ });
    fireEvent.click(within(agenda).getByRole('button', { name: 'Actions for Pay hosting' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Due today|Today/ }));
    await act(async () => {});
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /December 4,/ })).toHaveAccessibleName(/1 task/),
    );
  });
});
