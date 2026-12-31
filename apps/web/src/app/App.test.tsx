import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { act } from '@testing-library/react';
import { waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  configureStorage,
  getStorageSnapshot,
  inspectStorage,
  signInSupabase,
  switchStorageProvider,
} from '@forge-org/api-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import parity from '../../../../docs/design/design-system-parity.json';
import { productPatternCatalogIds } from './component-gallery/catalog/product-patterns';
import { App } from './App';
// The lazy component gallery is now the only importer of the published library. Load it here, as the
// application shell did before F4, so that its cost is not counted inside the first gallery test.
import '@corefoundry-labs/forge-ui';

function renderRoute(path: string) {
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  if (path === '/__components') {
    return screen.findByRole('heading', { name: 'Component Host' }).then(() => result);
  }
  return result;
}

describe('M1 application shell', () => {
  afterEach(() => {
    cleanup();
    configureStorage({ provider: 'local' });
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('[]', { status: 200 }))),
    );
  });

  it('shows an actionable empty organization state', async () => {
    renderRoute('/overview');

    expect(await screen.findByRole('heading', { name: 'No workspaces yet' })).toBeInTheDocument();
    expect(screen.getByText('No workspaces yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create workspace/i })).toBeEnabled();
  });

  it('does not let a late initial workspace read erase a just-created active workspace', async () => {
    const workspaceResponses: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        if (String(input) === '/api/v1/workspaces') {
          return new Promise<Response>((resolve) => workspaceResponses.push(resolve));
        }
        return Promise.resolve(new Response('[]', { status: 200 }));
      }),
    );
    renderRoute('/overview');
    await waitFor(() => expect(workspaceResponses.length).toBeGreaterThan(0));

    const workspace = {
      id: 'created-workspace',
      name: 'Created during startup',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    await act(async () => {
      window.dispatchEvent(new CustomEvent('forge:workspace-created', { detail: { workspace } }));
      window.dispatchEvent(
        new CustomEvent('forge:active-workspace-change', {
          detail: { workspaceId: workspace.id },
        }),
      );
      for (const resolve of workspaceResponses) resolve(new Response('[]', { status: 200 }));
    });

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: 'Workspace: Created during startup' }),
      ).toHaveLength(2);
      expect(screen.getByRole('heading', { name: 'Projects', level: 1 })).toBeInTheDocument();
    });
    expect(localStorage.getItem('forge-active-workspace')).toBe(workspace.id);
  });

  it('does not repopulate Local workspaces after switching to Supabase', async () => {
    let resolveLocalWorkspaces: ((response: Response) => void) | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        if (String(input) === '/api/v1/workspaces') {
          return new Promise<Response>((resolve) => {
            resolveLocalWorkspaces = resolve;
          });
        }
        return Promise.resolve(new Response('[]', { status: 200 }));
      }),
    );
    renderRoute('/overview');
    await waitFor(() => expect(resolveLocalWorkspaces).toBeTypeOf('function'));

    configureStorage({
      provider: 'supabase',
      projectUrl: 'https://example123.supabase.co',
      publishableKey: 'sb_publishable_testkey123',
    });
    await act(async () => {
      resolveLocalWorkspaces?.(
        new Response(
          JSON.stringify([
            {
              id: 'local-workspace',
              name: 'Local workspace',
              status: 'active',
              created_at: '',
              updated_at: '',
              archived_at: null,
            },
          ]),
          { status: 200 },
        ),
      );
    });

    await waitFor(() =>
      expect(screen.getByText('Provider Supabase - Sign in required')).toBeInTheDocument(),
    );
    expect(screen.queryByText('Local workspace')).toBeNull();
  });

  it('opens an Epic detail route with project context', async () => {
    const workspace = {
      id: 'w1',
      name: 'Research',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    const project = {
      id: 'p1',
      workspace_id: 'w1',
      name: 'Atlas',
      description: null,
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    const epic = {
      id: 'e1',
      project_id: 'p1',
      title: 'Release',
      description: null,
      status: 'backlog',
      archived_at: null,
      priority: 'medium',
      tags: [],
      feature_count: 0,
      completed_feature_count: 0,
      progress: 0,
      features: [],
      created_at: '',
      updated_at: '',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const payload =
          path === '/api/v1/workspaces'
            ? [workspace]
            : path === '/api/v1/workspaces/w1/projects?search=&status=active'
              ? [project]
              : path === '/api/v1/workspaces/w1/projects/p1'
                ? project
                : path === '/api/v1/workspaces/w1/projects/p1/planning/overview'
                  ? { epics: [epic], unassigned_features: [] }
                  : [];
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    renderRoute('/planning/w1/p1/epics/e1');
    expect(await screen.findByRole('heading', { name: 'Board' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('main')).toHaveTextContent('Atlas / Release'));
    const topbarNavigation = screen.getByRole('navigation', { name: 'Current location' });
    expect(
      await within(topbarNavigation).findByRole('button', { name: 'Workspace: Research' }),
    ).toBeInTheDocument();
    expect(within(topbarNavigation).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/overview',
    );
    expect(within(topbarNavigation).getByText('Board')).toHaveAttribute('aria-current', 'page');
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Atlas' })).toHaveAttribute(
      'href',
      '/projects/w1/p1',
    );
  });

  it('exposes the Figma sidebar hierarchy and keeps workspace controls in the shell', async () => {
    const workspace = {
      id: 'w1',
      name: 'Personal',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    const project = {
      id: 'p1',
      workspace_id: 'w1',
      name: 'FormiAI',
      description: null,
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const payload =
          path === '/api/v1/workspaces'
            ? [workspace]
            : path.includes('/projects?')
              ? [project]
              : [];
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    renderRoute('/overview');

    const sidebar = screen.getByTestId('app-sidebar');
    expect(
      await within(sidebar).findByRole('navigation', { name: 'Project navigation' }),
    ).toBeInTheDocument();
    // Workspace switching lives in the header context, not under the wordmark.
    expect(within(sidebar).queryByRole('button', { name: /^Workspace:/ })).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('app-topbar')).getByRole('button', { name: /^Workspace:/ }),
    ).toBeInTheDocument();
    expect(await within(sidebar).findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    const projectNavigation = await within(sidebar).findByRole('navigation', {
      name: 'Project navigation',
    });
    const primary = within(sidebar).getByRole('navigation', { name: 'Primary navigation' });
    expect(within(primary).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(primary).getByRole('link', { name: 'Today' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(
      await within(projectNavigation).findByRole('link', { name: 'FormiAI' }),
    ).not.toHaveAttribute('aria-current', 'page');
    expect(within(screen.getByTestId('status-bar')).getByText('Local DB')).toBeInTheDocument();
  });

  it('opens the storage menu with configured providers and switches the active provider', async () => {
    configureStorage({
      provider: 'supabase',
      projectUrl: 'https://example123.supabase.co',
      publishableKey: 'sb_publishable_testkey123',
    });
    renderRoute('/overview');

    const statusBar = screen.getByTestId('status-bar');
    const storageButton = within(statusBar).getByRole('button', {
      name: /Storage providers.*Provider Supabase/i,
    });
    fireEvent.click(storageButton);

    const menu = screen.getByRole('menu', { name: 'Storage providers' });
    expect(within(menu).getByRole('menuitem', { name: 'Configure storage' })).toBeInTheDocument();
    expect(within(menu).getByRole('separator')).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Local SQLite' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Supabase (active)' })).toBeInTheDocument();

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Local SQLite' }));
    expect(getStorageSnapshot().provider).toBe('local');

    fireEvent.click(
      within(statusBar).getByRole('button', { name: /Storage providers.*Local DB/i }),
    );
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Storage providers' })).getByRole('menuitem', {
        name: 'Supabase',
      }),
    );
    expect(getStorageSnapshot().provider).toBe('supabase');
  });

  it('shows Supabase online state and reloads the workspace from the active provider', async () => {
    const workspace = {
      id: 'cloud-workspace',
      name: 'Cloud workspace',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const url = String(input);
        if (url.includes('/auth/v1/token')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                access_token: 'access-token',
                refresh_token: 'refresh-token',
                expires_in: 3600,
                user: { id: 'user-a', email: 'a@example.test' },
              }),
              { status: 200 },
            ),
          );
        }
        if (url.includes('/rpc/forge_storage_preflight')) {
          return Promise.resolve(
            new Response(JSON.stringify({ schema_version: 'forge-byoc-v2' }), { status: 200 }),
          );
        }
        if (url.includes('/rest/v1/workspaces')) {
          return Promise.resolve(new Response(JSON.stringify([workspace]), { status: 200 }));
        }
        return Promise.resolve(new Response('[]', { status: 200 }));
      }),
    );
    configureStorage({
      provider: 'supabase',
      projectUrl: 'https://example123.supabase.co',
      publishableKey: 'sb_publishable_testkey123',
    });
    renderRoute('/overview');

    await signInSupabase('a@example.test', 'temporary-password');
    await inspectStorage();

    await waitFor(() => {
      expect(screen.getByText('Provider Supabase - Online')).toBeInTheDocument();
      expect(screen.getAllByText('Cloud workspace').length).toBeGreaterThan(0);
    });
  });

  it('navigates from the storage menu to Storage Settings', async () => {
    renderRoute('/overview');

    const statusBar = screen.getByTestId('status-bar');
    fireEvent.click(
      within(statusBar).getByRole('button', { name: /Storage providers.*Local DB/i }),
    );
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Storage providers' })).getByRole('menuitem', {
        name: 'Configure storage',
      }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Where FORGE stores your work' }),
    ).toBeVisible();
  });

  it('keeps the storage menu accessible when the sidebar is collapsed', () => {
    renderRoute('/overview');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    const storageButton = screen.getByRole('button', {
      name: /Storage providers.*Local DB/i,
    });
    expect(storageButton).toBeVisible();
    fireEvent.click(storageButton);
    expect(screen.getByRole('menu', { name: 'Storage providers' })).toBeVisible();
  });

  it('supports keyboard focus management for the storage menu', () => {
    configureStorage({
      provider: 'supabase',
      projectUrl: 'https://example123.supabase.co',
      publishableKey: 'sb_publishable_testkey123',
    });
    switchStorageProvider('local');
    renderRoute('/overview');

    const storageButton = screen.getByRole('button', {
      name: /Storage providers.*Local DB/i,
    });
    fireEvent.click(storageButton);
    const menu = screen.getByRole('menu', { name: 'Storage providers' });
    const configureItem = within(menu).getByRole('menuitem', { name: 'Configure storage' });
    const localItem = within(menu).getByRole('menuitem', { name: 'Local SQLite (active)' });
    const supabaseItem = within(menu).getByRole('menuitem', { name: 'Supabase' });

    expect(configureItem).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(localItem).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(supabaseItem).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(storageButton).toHaveFocus();
    expect(screen.queryByRole('menu', { name: 'Storage providers' })).toBeNull();
  });

  it('reloads shell data after a storage change notification', async () => {
    configureStorage({
      provider: 'supabase',
      projectUrl: 'https://example123.supabase.co',
      publishableKey: 'sb_publishable_testkey123',
    });
    switchStorageProvider('local');
    let workspaceRequests = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        if (String(input) === '/api/v1/workspaces') workspaceRequests += 1;
        return Promise.resolve(new Response('[]', { status: 200 }));
      }),
    );
    renderRoute('/overview');
    await waitFor(() => expect(workspaceRequests).toBeGreaterThan(0));
    const before = workspaceRequests;

    switchStorageProvider('local');
    await waitFor(() => expect(workspaceRequests).toBeGreaterThan(before));
  });

  it('creates a project from the sidebar and opens projects from the command palette', async () => {
    const workspace = {
      id: 'w1',
      name: 'Personal',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    const projects = [
      {
        id: 'p1',
        workspace_id: 'w1',
        name: 'Forge',
        description: null,
        status: 'active',
        created_at: '',
        updated_at: '',
        archived_at: null,
      },
      {
        id: 'p2',
        workspace_id: 'w1',
        name: 'FormiAI',
        description: null,
        status: 'active',
        created_at: '',
        updated_at: '',
        archived_at: null,
      },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const payload = path === '/api/v1/workspaces' ? [workspace] : projects;
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    renderRoute('/overview');

    const sidebar = screen.getByRole('complementary');
    const projectNavigation = await within(sidebar).findByRole('navigation', {
      name: 'Project navigation',
    });
    expect(await within(projectNavigation).findByRole('link', { name: 'Forge' })).toBeVisible();
    expect(within(projectNavigation).getByRole('link', { name: 'FormiAI' })).toBeVisible();

    // The "+" next to Projects opens the real create-project action.
    fireEvent.click(within(sidebar).getByRole('button', { name: 'New project' }));
    expect(await screen.findByRole('dialog', { name: 'Create project' })).toBeVisible();
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Create project' }), { key: 'Escape' });

    // Projects are also reachable from the command palette.
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    fireEvent.click(await screen.findByRole('button', { name: 'Go to Project: FormiAI' }));
    expect(
      await within(screen.getByRole('navigation', { name: 'Current location' })).findByText(
        'FormiAI',
      ),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('collapses the desktop sidebar into an accessible icon rail and restores the preference', async () => {
    const workspace = {
      id: 'w1',
      name: 'Personal',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    const project = {
      id: 'p1',
      workspace_id: 'w1',
      name: 'FormiAI',
      description: null,
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const payload = path === '/api/v1/workspaces' ? [workspace] : [project];
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    renderRoute('/overview');

    const sidebar = screen.getByRole('complementary');
    const projectNavigation = await within(sidebar).findByRole('navigation', {
      name: 'Project navigation',
    });
    const toggle = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(screen.getByTestId('app-shell-grid')).toHaveAttribute('data-sidebar-collapsed', 'false');
    expect(await within(projectNavigation).findByRole('link', { name: 'FormiAI' })).toBeVisible();

    fireEvent.click(toggle);

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(screen.getByTestId('app-shell-grid')).toHaveAttribute('data-sidebar-collapsed', 'true');
    expect(localStorage.getItem('forge-sidebar-collapsed')).toBe('true');
    expect(
      within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', {
        name: 'Projects',
      }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      within(projectNavigation)
        .getByRole('link', { name: 'FormiAI' })
        .querySelector('[data-icon="Folder"]'),
    ).not.toBeNull();

    cleanup();
    renderRoute('/overview');
    expect(await screen.findByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(screen.getByTestId('app-shell-grid')).toHaveAttribute('data-sidebar-collapsed', 'true');
  });

  it('provides bottom navigation with the five Forge destinations and Search in the header', () => {
    renderRoute('/overview');

    const navigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
    const hrefs = Object.fromEntries(
      within(navigation)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    );
    expect(hrefs).toEqual({
      Today: '/',
      Inbox: '/inbox',
      Upcoming: '/upcoming',
      Projects: '/overview',
      More: '/more',
    });
    expect(within(navigation).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(navigation).toHaveAttribute('data-destinations', '5');
    expect(
      within(screen.getByRole('banner', { name: 'Workspace controls' })).getByRole('button', {
        name: 'Search',
      }),
    ).toBeInTheDocument();
  });

  it.each([
    ['/?view=unorganized', 'Inbox'],
    ['/inbox', 'Inbox'],
    ['/inbox/new', 'Inbox'],
    ['/upcoming', 'Upcoming'],
    ['/?view=verify', 'More'],
    ['/planning/w1/p1', 'Projects'],
    ['/workspaces/w1/settings', 'More'],
    ['/more', 'More'],
  ])('marks the matching bottom destination current at %s', (route, expected) => {
    renderRoute(route);
    const navigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
    const current = within(navigation)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.map((link) => link.textContent)).toEqual([expected]);
  });

  it('moves Upcoming into More when five labels do not fit, without limiting text scale', () => {
    const width = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === 'bottom-navigation' ? 320 : 0;
      });
    // 10 px per character: "Upcoming" needs 80 px in a 64 px cell, "Projects" fits an 80 px cell.
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return { width: (this.textContent?.length ?? 0) * 10 } as DOMRect;
    });
    try {
      renderRoute('/upcoming');
      const navigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
      expect(navigation).toHaveAttribute('data-destinations', '4');
      expect(within(navigation).queryByRole('link', { name: 'Upcoming' })).toBeNull();
      // Upcoming now lives in More, so More is the current destination.
      expect(within(navigation).getByRole('link', { name: 'More' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      fireEvent.click(within(navigation).getByRole('link', { name: 'More' }));
      expect(
        within(screen.getByTestId('more-view')).getByRole('link', { name: /^Upcoming/ }),
      ).toHaveAttribute('href', '/upcoming');
    } finally {
      width.mockRestore();
      rect.mockRestore();
    }
  });

  it('drops to three destinations when even four would break a word, and More lists the rest', () => {
    const width = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === 'bottom-navigation' ? 320 : 0;
      });
    // 12 px per character: "Projects" needs 96 px, more than an 80 px cell, less than a 106 px one.
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return { width: (this.textContent?.length ?? 0) * 12 } as DOMRect;
    });
    try {
      renderRoute('/more');
      const navigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
      expect(navigation).toHaveAttribute('data-destinations', '3');
      expect(
        within(navigation)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual(['Today', 'Projects', 'More']);
      const more = within(screen.getByTestId('more-view'));
      expect(more.getByRole('link', { name: /^Inbox/ })).toHaveAttribute('href', '/inbox');
      expect(more.getByRole('link', { name: /^Upcoming/ })).toBeInTheDocument();
    } finally {
      width.mockRestore();
      rect.mockRestore();
    }
  });

  it('keeps five destinations when the labels fit', () => {
    const width = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === 'bottom-navigation' ? 390 : 0;
      });
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return { width: (this.textContent?.length ?? 0) * 8 } as DOMRect;
    });
    try {
      renderRoute('/');
      expect(screen.getByTestId('bottom-navigation')).toHaveAttribute('data-destinations', '5');
    } finally {
      width.mockRestore();
      rect.mockRestore();
    }
  });

  it('opens More with secondary destinations, Review, Insights and storage', () => {
    renderRoute('/more');
    const more = screen.getByTestId('more-view');
    expect(within(more).getByRole('link', { name: /^Review/ })).toHaveAttribute('href', '/review');
    expect(within(more).getByRole('link', { name: /^Insights/ })).toHaveAttribute(
      'href',
      '/insights',
    );
    expect(
      within(more).getByText('Activity and bottlenecks of this workspace'),
    ).toBeInTheDocument();
    expect(within(more).getByTestId('more-storage')).toHaveAttribute('href', '/settings/storage');
    expect(within(more).getByRole('link', { name: /^Settings/ })).toHaveAttribute(
      'href',
      '/settings',
    );
    // Appearance moved to Settings.
    expect(within(more).queryByLabelText('Theme')).toBeNull();
  });

  it('lists every sidebar destination and tracks the decision views', () => {
    renderRoute('/?view=verify');
    const primary = within(screen.getByTestId('app-sidebar')).getByRole('navigation', {
      name: 'Primary navigation',
    });
    expect(
      within(primary)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Today', 'Inbox', 'Upcoming', 'Projects', 'Review', 'Insights']);
    expect(within(primary).getByRole('link', { name: 'Review' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const insights = within(primary).getByRole('link', { name: /Insights/ });
    expect(insights).toHaveAttribute('href', '/insights');
    expect(insights).not.toHaveAttribute('aria-disabled');
  });

  it('opens the command palette with Ctrl+K and offers the primary destinations', () => {
    renderRoute('/');
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    for (const name of [
      'Go to Inbox',
      'Go to Upcoming',
      'Go to Review',
      'Go to Insights',
      'Go to More',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('keeps the active Workspace and its Projects in the persistent shell navigation', async () => {
    const workspaces = [
      { id: 'w1', name: 'Research', status: 'active', created_at: '', updated_at: '' },
      { id: 'w2', name: 'Studio', status: 'active', created_at: '', updated_at: '' },
    ];
    const projects = {
      w1: [
        {
          id: 'p1',
          workspace_id: 'w1',
          name: 'Atlas',
          description: null,
          status: 'active',
          created_at: '',
          updated_at: '',
          archived_at: null,
        },
      ],
      w2: [
        {
          id: 'p2',
          workspace_id: 'w2',
          name: 'Signal',
          description: null,
          status: 'active',
          created_at: '',
          updated_at: '',
          archived_at: null,
        },
      ],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const workspaceId = path.match(/workspaces\/(w[12])\/projects\?/u)?.[1] as
          'w1' | 'w2' | undefined;
        const payload =
          path === '/api/v1/workspaces' ? workspaces : workspaceId ? projects[workspaceId] : [];
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    localStorage.setItem('forge-active-workspace', 'w1');
    const app = render(
      <MemoryRouter initialEntries={['/overview']}>
        <App />
      </MemoryRouter>,
    );

    const sidebar = screen.getByRole('complementary');
    const projectNavigation = within(sidebar).getByRole('navigation', {
      name: 'Project navigation',
    });
    expect(await within(projectNavigation).findByRole('link', { name: 'Atlas' })).toHaveAttribute(
      'href',
      '/projects/w1/p1',
    );
    fireEvent.click(
      within(screen.getByTestId('app-topbar')).getByRole('button', { name: 'Workspace: Research' }),
    );
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Workspaces' })).getByRole('menuitem', {
        name: 'Studio',
      }),
    );

    expect(await within(projectNavigation).findByRole('link', { name: 'Signal' })).toHaveAttribute(
      'href',
      '/projects/w2/p2',
    );
    expect(localStorage.getItem('forge-active-workspace')).toBe('w2');
    expect(await screen.findByRole('heading', { name: 'Projects', level: 1 })).toBeInTheDocument();
    app.unmount();
    renderRoute('/overview');
    const restoredSidebar = screen.getByRole('complementary');
    expect(await within(restoredSidebar).findByRole('link', { name: 'Signal' })).toHaveAttribute(
      'href',
      '/projects/w2/p2',
    );
    expect(
      await within(screen.getByTestId('app-topbar')).findByRole('button', {
        name: 'Workspace: Studio',
      }),
    ).toBeInTheDocument();
  });

  it('discards an old Workspace project response after changing the global selector', async () => {
    const pending = new Map<string, Array<(response: Response) => void>>();
    const project = (workspaceId: string, id: string, name: string) => ({
      id,
      workspace_id: workspaceId,
      name,
      description: null,
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        if (path === '/api/v1/workspaces')
          return Promise.resolve(
            new Response(
              JSON.stringify([
                { id: 'w1', name: 'One', status: 'active', created_at: '', updated_at: '' },
                { id: 'w2', name: 'Two', status: 'active', created_at: '', updated_at: '' },
              ]),
              { status: 200 },
            ),
          );
        const workspaceId = path.match(/workspaces\/(w[12])\/projects\?/u)?.[1];
        if (workspaceId)
          return new Promise<Response>((resolve) => {
            pending.set(workspaceId, [...(pending.get(workspaceId) ?? []), resolve]);
          });
        return Promise.resolve(new Response('[]', { status: 200 }));
      }),
    );
    renderRoute('/overview');
    const topbar = screen.getByTestId('app-topbar');
    await within(topbar).findByRole('button', { name: 'Workspace: One' });
    fireEvent.click(within(topbar).getByRole('button', { name: 'Workspace: One' }));
    await screen.findByRole('menuitem', { name: 'One (active)' });
    await waitFor(() => expect(pending.get('w1')?.length ?? 0).toBeGreaterThanOrEqual(2));
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Workspaces' })).getByRole('menuitem', {
        name: 'Two',
      }),
    );
    await waitFor(() => expect(pending.get('w2')?.length ?? 0).toBeGreaterThanOrEqual(2));
    pending
      .get('w2')
      ?.forEach((resolve) =>
        resolve(
          new Response(JSON.stringify([project('w2', 'p2', 'Current project')]), { status: 200 }),
        ),
      );
    expect(await screen.findByRole('article', { name: 'Current project' })).toBeInTheDocument();
    pending
      .get('w1')
      ?.forEach((resolve) =>
        resolve(
          new Response(JSON.stringify([project('w1', 'p1', 'Stale project')]), { status: 200 }),
        ),
      );
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: 'Stale project' })).not.toBeInTheDocument(),
    );
  });

  it('opens workspace management from the workspace dropdown', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const payload =
          path === '/api/v1/workspaces'
            ? [{ id: 'w1', name: 'Research', status: 'active', created_at: '', updated_at: '' }]
            : [];
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    renderRoute('/overview');
    const workspaceButton = await within(screen.getByTestId('app-topbar')).findByRole('button', {
      name: 'Workspace: Research',
    });
    fireEvent.click(workspaceButton);
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Workspaces' })).getByRole('menuitem', {
        name: 'Manage workspaces',
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Manage workspaces' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText('Manage workspaces'),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('keeps Workspace tag administration on its own settings route', async () => {
    const workspace = {
      id: 'w1',
      name: 'Research',
      description: 'Planning workspace',
      status: 'active',
      created_at: '',
      updated_at: '',
      archived_at: null,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const path = String(input);
        const payload = path === '/api/v1/workspaces' ? [workspace] : [];
        return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
      }),
    );
    renderRoute('/workspaces/w1/settings');

    expect(
      await screen.findByRole('heading', { name: 'Manage workspace tags' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Projects' })).toHaveAttribute(
      'href',
      '/overview',
    );
  });

  it('keeps supported product destinations reachable from the compact project sidebar and palette', () => {
    renderRoute('/planning/w1/p1');

    const navigation = screen.getByRole('navigation', { name: 'Project navigation' });
    expect(
      within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', {
        name: 'Projects',
      }),
    ).toHaveAttribute('href', '/overview');
    fireEvent.click(
      within(screen.getByRole('banner', { name: 'Application controls' })).getByRole('button', {
        name: /^Search/,
      }),
    );
    expect(screen.getByRole('button', { name: 'Go to Planning' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to Transfer' })).toBeInTheDocument();
    expect(
      within(navigation).queryAllByText(/Readiness|Workbench|Delivery|Repositories|Context/),
    ).toHaveLength(0);
  });

  it.each(['/readiness/w1/p1/f1', '/workbench/w1/p1', '/delivery/w1/p1'])(
    'does not mount retired product route %s',
    async (path) => {
      renderRoute(path);
      expect(await screen.findByText('Page not found.')).toBeInTheDocument();
    },
  );

  it('keeps a workspace-to-project breadcrumb in the supported planning workflow', () => {
    renderRoute('/planning/w1/p1');

    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumb).getByRole('link', { name: 'Workspace' })).toHaveAttribute(
      'href',
      '/overview',
    );
    expect(within(breadcrumb).getByText('Project board')).toHaveAttribute('aria-current', 'page');
  });

  it('exposes loading state and prevents native button interaction', async () => {
    await renderRoute('/__components');

    const loadingButton = screen.getByRole('button', { name: /working/i });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute('aria-busy', 'true');
  });

  it('gives host form controls accessible names from their visible labels', async () => {
    await renderRoute('/__components');

    expect(screen.getByRole('checkbox', { name: 'Unchecked' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Read only' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Off' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'On' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Disabled' })).toBeDisabled();
  });

  it('previews the canonical PageHeader breadcrumb composition', async () => {
    await renderRoute('/__components');

    expect(
      screen.getByText('Feature detail', { selector: '[aria-current="page"]' }),
    ).toBeInTheDocument();
    expect(
      within(
        document.querySelector('[data-product-pattern="page-header"]') as HTMLElement,
      ).getByRole('link', { name: /^Planning$/ }),
    ).toHaveAttribute('href', '/planning/preview');
  });

  it('previews Disabled navigation and every DependencyGroup state', async () => {
    await renderRoute('/__components');

    const disabledItem = document.querySelector(
      '[data-product-pattern="navigation-item"] [aria-disabled="true"]',
    );
    expect(disabledItem).toHaveTextContent('Unavailable');
    expect(disabledItem?.closest('a')).toBeNull();

    const dependencies = document.querySelector('[data-product-pattern="dependency-group"]');
    expect(within(dependencies as HTMLElement).getByText('BLOCKED')).toBeInTheDocument();
  });

  it('previews each supported product state from the feature-owned components', async () => {
    await renderRoute('/__components');

    const planning = document.querySelector('[data-product-pattern="project-planning-home"]');
    expect(within(planning as HTMLElement).getByText('DEFAULT')).toBeInTheDocument();
  });

  it('supports gallery interaction and dark/light switching', async () => {
    await renderRoute('/__components');

    const gallery = screen.getByRole('heading', { name: 'Component Host' }).closest('[data-theme]');
    expect(gallery).toHaveAttribute('data-theme', 'dark');

    fireEvent.click(screen.getByRole('button', { name: /increment 0/i }));
    expect(screen.getByRole('button', { name: /increment 1/i })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Preview theme' }), {
      target: { value: 'light' },
    });
    expect(gallery).toHaveAttribute('data-theme', 'light');
    expect(screen.getByRole('combobox', { name: 'Preview theme' })).toHaveValue('light');
  });

  it('keeps the Component Host preview isolated from persisted application appearance', async () => {
    localStorage.setItem('forge-theme', 'dark');
    await renderRoute('/__components');

    const app = screen.getByTestId('application-shell');
    const gallery = screen.getByRole('heading', { name: 'Component Host' }).closest('[data-theme]');
    expect(app).toHaveAttribute('data-theme', 'dark');
    expect(gallery).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    fireEvent.change(screen.getByRole('combobox', { name: 'Preview theme' }), {
      target: { value: 'light' },
    });
    expect(gallery).toHaveAttribute('data-theme', 'light');
    expect(app).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('forge-theme')).toBe('dark');
  });

  it('previews primitive palette tokens alongside semantic theme tokens', async () => {
    await renderRoute('/__components');

    expect(screen.getByText('--forge-palette-graphite-950')).toBeInTheDocument();
    expect(screen.getByText('--forge-palette-copper-500')).toBeInTheDocument();
  });

  it('provides a three-mode persistent application appearance control in Settings', () => {
    renderRoute('/settings');

    // Appearance is no longer a permanent header control: it lives in Settings.
    expect(
      within(screen.getByTestId('app-topbar')).queryByRole('combobox', { name: 'Appearance' }),
    ).toBeNull();
    // The row names its real value and opens the choice in its own view.
    const settingsView = screen.getByTestId('settings-view');
    expect(within(settingsView).getByRole('button', { name: /Appearance/ })).toHaveTextContent(
      'Dark · Forge accent',
    );
    fireEvent.click(within(settingsView).getByRole('button', { name: /Appearance/ }));
    const appearance = screen.getByLabelText('Theme');
    expect(appearance).toHaveValue('dark');
    expect(screen.getByTestId('application-shell')).toHaveAttribute('data-theme', 'dark');
    fireEvent.change(appearance, { target: { value: 'light' } });
    expect(screen.getByTestId('application-shell')).toHaveAttribute('data-theme', 'light');
    expect(localStorage.getItem('forge-theme')).toBe('light');
    fireEvent.change(appearance, { target: { value: 'system' } });
    expect(appearance).toHaveValue('system');
    expect(localStorage.getItem('forge-theme')).toBe('system');
  });

  it('lists preferences and data rows with real values, and says what is fixed', () => {
    renderRoute('/settings');
    const settingsView = screen.getByTestId('settings-view');
    expect(within(settingsView).getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    for (const title of ['Preferences', 'Data and application']) {
      expect(within(settingsView).getByRole('heading', { name: title })).toBeInTheDocument();
    }
    // Density has no persisted preference: shown as fixed, never as a control.
    expect(within(settingsView).queryByRole('button', { name: /Density/ })).toBeNull();
    expect(
      within(settingsView).getByText('Comfortable · fixed in this version'),
    ).toBeInTheDocument();
    expect(within(settingsView).getByRole('link', { name: /Storage/ })).toHaveAttribute(
      'href',
      '/settings/storage',
    );
    fireEvent.click(within(settingsView).getByRole('button', { name: /About Forge/ }));
    expect(screen.getByTestId('about-version')).toHaveTextContent(/^\d+\.\d+\.\d+/);
    expect(screen.getByTestId('about-version')).not.toHaveTextContent('ejemplo');
  });

  it('provides searchable catalog sections and clearly labels review status', async () => {
    await renderRoute('/__components');

    expect(screen.getByRole('navigation', { name: 'Component host sections' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Foundations and tokens' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Core UI primitives' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Product-specific components' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: 'Icon library' }).length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(35);
    expect(screen.getAllByText('IMPLEMENTED_NOT_REVIEWED').length).toBeGreaterThan(0);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search components' }), {
      target: { value: 'status' },
    });

    expect(screen.getByRole('heading', { name: 'StatusChip' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Button' })).not.toBeInTheDocument();
  });

  it('renders a real preview under the stable host ID for every canonical core family', async () => {
    const coreEntries = parity.inventory.filter((entry) => entry.category === 'core');

    await renderRoute('/__components');

    expect(coreEntries).toHaveLength(37);
    for (const entry of coreEntries) {
      expect(
        document.querySelector(`[data-component-id="${entry.componentHost.id}"]`),
      ).not.toBeNull();
      const preview = document.querySelector(
        `[data-component-preview="${entry.componentHost.id}"]`,
      );
      expect(
        preview?.childElementCount,
        `${entry.figmaName} must render a real preview`,
      ).toBeGreaterThan(0);
    }
  });

  it('renders a real feature-owned preview for every page-20 product pattern', async () => {
    const productEntries = parity.inventory.filter(
      (entry) =>
        entry.category === 'product' &&
        productPatternCatalogIds.includes(
          entry.componentHost.id as (typeof productPatternCatalogIds)[number],
        ),
    );

    await renderRoute('/__components');

    expect(productEntries).toHaveLength(productPatternCatalogIds.length);
    for (const entry of productEntries) {
      const hostId = entry.componentHost.id;
      expect(entry.componentHost.status, `${entry.figmaName} host coverage`).toBe('AVAILABLE');
      expect(entry.visualReviewStatus, `${entry.figmaName} visual review`).toBe(
        'NOT_HUMAN_REVIEWED',
      );
      const preview = document.querySelector(`[data-product-pattern="${hostId}"]`);
      expect(preview, `${entry.figmaName} must have a product preview`).not.toBeNull();
      expect(
        preview?.childElementCount,
        `${entry.figmaName} must render its owned export`,
      ).toBeGreaterThan(0);
      expect(document.querySelector(`[data-component-id="${hostId}"]`)).toHaveTextContent(
        'AVAILABLE',
      );
    }
  });

  it('previews the reconciled canonical Card and status variants', async () => {
    await renderRoute('/__components');

    expect(
      document.querySelector('[data-component-preview="card"] [data-variant="elevated"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-component-preview="status-chip"] [data-tone="info"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-component-preview="status-chip"] [data-tone="reported"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-component-preview="badge"] [data-tone="info"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-component-preview="alert"] [data-tone="error"]'),
    ).not.toBeNull();
  });

  it('previews the canonical MultiSelect and FilePicker state compositions', async () => {
    await renderRoute('/__components');

    expect(
      document.querySelectorAll('[data-component-preview="multi-select"] fieldset'),
    ).toHaveLength(2);
    expect(
      document.querySelector('[data-component-preview="file-picker"] [data-state="empty"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-component-preview="file-picker"] [data-state="selected"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-component-preview="file-picker"] [data-state="error"]'),
    ).not.toBeNull();
  });

  it('keeps modal previews closed until explicitly opened and lets the preview close', async () => {
    await renderRoute('/__components');
    const dialogPreview = document.querySelector(
      '[data-component-preview="dialog"]',
    ) as HTMLElement;
    const view = within(dialogPreview);

    expect(dialogPreview.querySelector('dialog[open]')).toBeNull();
    fireEvent.click(view.getByRole('button', { name: 'Preview confirm dialog' }));
    expect(await view.findByRole('dialog', { name: 'Confirm transfer' })).toBeInTheDocument();
    fireEvent.click(view.getByRole('button', { name: 'Close preview' }));
    await waitFor(() => expect(view.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('distinguishes implementation gaps from implementations awaiting visual review', async () => {
    await renderRoute('/__components');

    expect(document.querySelector('[data-component-id="checkbox"]')).toHaveTextContent(
      'IMPLEMENTED_NOT_REVIEWED',
    );
    expect(document.querySelector('[data-component-id="card"]')).toHaveTextContent(
      'IMPLEMENTED_NOT_REVIEWED',
    );
  });

  it('previews every canonical icon export under its stable inventory ID', async () => {
    await renderRoute('/__components');

    const iconEntries = parity.inventory.filter((entry) => entry.category === 'icon');
    expect(iconEntries).toHaveLength(35);
    for (const entry of iconEntries) {
      expect(
        document.querySelector(`[data-component-id="${entry.componentHost.id}"]`),
      ).not.toBeNull();
    }
  });
});
