import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  getConfiguredStorageProviders,
  getStorageSnapshot,
  inspectStorage,
  organizationApi,
  switchStorageProvider,
  type PlanningOverview,
  type Project,
  type StorageProvider,
  type StorageSnapshot,
  type Workspace,
} from '@forge-org/api-client';
import { useDueReminders } from '../../features/today';
import { useTheme } from '../theme';
import {
  BOTTOM_DESTINATIONS,
  DESTINATIONS,
  activeDestination,
  type DestinationId,
} from './destinations';
import { getProjectContext, storageProviderLabel } from './navigationContext';

const SIDEBAR_COLLAPSED_KEY = 'forge-sidebar-collapsed';

export function useApplicationShell() {
  // The morning digest runs for the whole session, including while the window is in the tray.
  useDueReminders();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, resolvedTheme, forgeTheme, setTheme } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => localStorage.getItem('forge-active-workspace') ?? '',
  );
  const activeWorkspaceIdRef = useRef(activeWorkspaceId);
  const [navigationError, setNavigationError] = useState('');
  const workspaceRevision = useRef(0);
  const context = getProjectContext(location.pathname);
  const contextWorkspaceId = context?.workspaceId;
  const contextProjectId = context?.projectId;
  const contextEpicId = context?.epicId;
  const contextFeatureId = context?.featureId;
  const routeWorkspaceId = context?.workspaceId;
  const navigationWorkspaceId = routeWorkspaceId ?? activeWorkspaceId;
  const activeWorkspace = workspaces.find((workspace) => workspace.id === navigationWorkspaceId);
  const [projectWorkspaceId, setProjectWorkspaceId] = useState('');
  const [projectRefresh, setProjectRefresh] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true',
  );
  const [storageSnapshot, setStorageSnapshot] = useState<StorageSnapshot>(() =>
    getStorageSnapshot(),
  );
  const [configuredStorageProviders, setConfiguredStorageProviders] = useState<StorageProvider[]>(
    () => getConfiguredStorageProviders(),
  );
  const [storageRevision, setStorageRevision] = useState(0);
  const storageProviderRef = useRef(storageSnapshot.provider);
  const storageDataRevision = useRef(0);
  const [contextOverview, setContextOverview] = useState<PlanningOverview | null>(null);
  // The bottom bar reports which destinations it shows; More lists the ones it leaves out.
  const [barDestinations, setBarDestinations] = useState<DestinationId[]>(BOTTOM_DESTINATIONS);
  const workspaceFallbackName = navigationError
    ? 'Workspace unavailable'
    : storageSnapshot.provider === 'supabase'
      ? 'No Supabase workspace'
      : 'Local Workspace';
  useEffect(() => {
    activeWorkspaceIdRef.current = activeWorkspaceId;
  }, [activeWorkspaceId]);
  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed));
  }, [sidebarCollapsed]);
  useEffect(() => {
    function onStorageChanged() {
      const nextSnapshot = getStorageSnapshot();
      const providerChanged = storageProviderRef.current !== nextSnapshot.provider;
      storageProviderRef.current = nextSnapshot.provider;
      storageDataRevision.current += 1;
      setStorageSnapshot(nextSnapshot);
      setConfiguredStorageProviders(getConfiguredStorageProviders());
      setStorageRevision((value) => value + 1);
      setProjectRefresh((value) => value + 1);
      setWorkspaces([]);
      setProjects([]);
      setProjectWorkspaceId('');
      setContextOverview(null);
      setNavigationError('');
      if (providerChanged) {
        workspaceRevision.current += 1;
        setActiveWorkspaceId('');
        activeWorkspaceIdRef.current = '';
        localStorage.removeItem('forge-active-workspace');
      }
    }
    window.addEventListener('forge:storage-changed', onStorageChanged);
    return () => window.removeEventListener('forge:storage-changed', onStorageChanged);
  }, []);
  useEffect(() => {
    if (storageSnapshot.provider !== 'supabase') return;
    let current = true;
    void inspectStorage().catch((cause: unknown) => {
      if (current) {
        setNavigationError(cause instanceof Error ? cause.message : 'Supabase unavailable.');
      }
    });
    return () => {
      current = false;
    };
  }, [storageSnapshot.provider]);
  useEffect(() => {
    let current = true;
    const initialRevision = workspaceRevision.current;
    const initialStorageDataRevision = storageDataRevision.current;
    void organizationApi
      .listWorkspaces()
      .then((items) => {
        if (!current) return;
        if (storageDataRevision.current !== initialStorageDataRevision) return;
        if (workspaceRevision.current !== initialRevision) {
          return;
        }
        setWorkspaces(items);
        const saved = localStorage.getItem('forge-active-workspace') ?? '';
        const selected = items.some((item) => item.id === saved) ? saved : (items[0]?.id ?? '');
        setActiveWorkspaceId(selected);
        if (selected) localStorage.setItem('forge-active-workspace', selected);
        else localStorage.removeItem('forge-active-workspace');
      })
      .catch((cause: unknown) => {
        if (current && storageDataRevision.current === initialStorageDataRevision)
          setNavigationError(
            cause instanceof Error ? cause.message : 'Workspace navigation unavailable.',
          );
      });
    return () => {
      current = false;
    };
  }, [storageRevision]);
  useEffect(() => {
    function onActiveWorkspaceChange(event: Event) {
      const id = (event as CustomEvent<{ workspaceId?: string }>).detail?.workspaceId;
      if (!id) return;
      workspaceRevision.current += 1;
      setActiveWorkspaceId(id);
      activeWorkspaceIdRef.current = id;
      localStorage.setItem('forge-active-workspace', id);
    }
    function onWorkspaceCreated(event: Event) {
      const workspace = (event as CustomEvent<{ workspace?: Workspace }>).detail?.workspace;
      if (workspace) {
        workspaceRevision.current += 1;
        setWorkspaces((items) => [...items.filter((item) => item.id !== workspace.id), workspace]);
      }
    }
    function onWorkspaceUpdated(event: Event) {
      const workspace = (event as CustomEvent<{ workspace?: Workspace }>).detail?.workspace;
      if (workspace) {
        workspaceRevision.current += 1;
        setWorkspaces((items) =>
          items.map((item) => (item.id === workspace.id ? workspace : item)),
        );
      }
    }
    function onWorkspaceDeleted(event: Event) {
      const id = (event as CustomEvent<{ workspaceId?: string }>).detail?.workspaceId;
      if (!id) return;
      workspaceRevision.current += 1;
      setWorkspaces((items) => items.filter((item) => item.id !== id));
      setProjects((items) => items.filter((item) => item.workspace_id !== id));
      if (activeWorkspaceIdRef.current === id) {
        setActiveWorkspaceId('');
        localStorage.removeItem('forge-active-workspace');
        setProjectWorkspaceId('');
      }
    }
    function onProjectsChanged() {
      setProjectRefresh((value) => value + 1);
    }
    window.addEventListener('forge:active-workspace-change', onActiveWorkspaceChange);
    window.addEventListener('forge:workspace-created', onWorkspaceCreated);
    window.addEventListener('forge:workspace-updated', onWorkspaceUpdated);
    window.addEventListener('forge:workspace-deleted', onWorkspaceDeleted);
    window.addEventListener('forge:projects-changed', onProjectsChanged);
    return () => {
      window.removeEventListener('forge:active-workspace-change', onActiveWorkspaceChange);
      window.removeEventListener('forge:workspace-created', onWorkspaceCreated);
      window.removeEventListener('forge:workspace-updated', onWorkspaceUpdated);
      window.removeEventListener('forge:workspace-deleted', onWorkspaceDeleted);
      window.removeEventListener('forge:projects-changed', onProjectsChanged);
    };
  }, []);
  useEffect(() => {
    if (routeWorkspaceId && workspaces.some((workspace) => workspace.id === routeWorkspaceId)) {
      localStorage.setItem('forge-active-workspace', routeWorkspaceId);
    }
  }, [routeWorkspaceId, workspaces]);
  useEffect(() => {
    let current = true;
    if (!navigationWorkspaceId)
      return () => {
        current = false;
      };
    void organizationApi
      .listProjects(navigationWorkspaceId, '', 'active')
      .then((items) => {
        if (current) {
          setProjects(items);
          setProjectWorkspaceId(navigationWorkspaceId);
        }
      })
      .catch((cause: unknown) => {
        if (current) {
          setProjectWorkspaceId(navigationWorkspaceId);
          setNavigationError(cause instanceof Error ? cause.message : 'Projects unavailable.');
        }
      });
    return () => {
      current = false;
    };
  }, [navigationWorkspaceId, projectRefresh]);
  useEffect(() => {
    if (!contextEpicId && !contextFeatureId) return;
    let current = true;
    void organizationApi
      .planningOverview(contextWorkspaceId!, contextProjectId!)
      .then((overview) => {
        if (current) setContextOverview(overview);
      })
      .catch(() => {
        if (current) setContextOverview(null);
      });
    return () => {
      current = false;
    };
  }, [contextEpicId, contextFeatureId, contextProjectId, contextWorkspaceId]);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  function go(path: string) {
    setPaletteOpen(false);
    navigate(path);
  }

  function selectStorageProvider(provider: StorageProvider) {
    try {
      const nextSnapshot = switchStorageProvider(provider);
      setStorageSnapshot(nextSnapshot);
      setConfiguredStorageProviders(getConfiguredStorageProviders());
      if (nextSnapshot.status === 'authentication_required') navigate('/settings/storage');
    } catch {
      navigate('/settings/storage');
    }
  }

  function selectWorkspace(id: string) {
    setActiveWorkspaceId(id);
    activeWorkspaceIdRef.current = id;
    localStorage.setItem('forge-active-workspace', id);
    window.dispatchEvent(
      new CustomEvent('forge:active-workspace-change', { detail: { workspaceId: id } }),
    );
    // Workspace-level pages stay where they are; anything deeper returns to Today.
    navigate(location.pathname === '/overview' ? '/overview' : '/');
  }
  const isMobileEpicBoard = /^\/planning\/[^/]+\/[^/]+\/epics\/[^/]+(?:\/|$)/.test(
    location.pathname,
  );
  const isBoard =
    isMobileEpicBoard || /^\/planning\/[^/]+\/[^/]+\/board\/?$/.test(location.pathname);
  const isProjectOverview = Boolean(context) && location.pathname.startsWith('/projects/');
  const isWorkItemPage = /^\/planning\/[^/]+\/[^/]+\/features\/[^/]+\/?$/.test(location.pathname);
  const projectsHeader = isProjectOverview || isBoard || isWorkItemPage;
  const activeProject = context
    ? projects.find((project) => project.id === context.projectId)
    : null;
  const activeEpic =
    contextEpicId || contextFeatureId
      ? contextOverview?.epics.find(
          (epic) =>
            epic.id === contextEpicId ||
            epic.features.some((feature: { id: string }) => feature.id === contextFeatureId),
        )
      : undefined;
  const isPlanningContext = location.pathname.startsWith('/planning/');
  const isFeatureContext = Boolean(context?.featureId);
  const isEpicContext = Boolean(context?.epicId);
  const currentContextLabel = isFeatureContext
    ? 'WORK ITEM'
    : isEpicContext
      ? (activeEpic?.title ?? 'EPIC')
      : isPlanningContext
        ? 'EPICS'
        : 'OVERVIEW';
  const mobileWorkspaceId = navigationWorkspaceId || activeWorkspaceId;
  const mobileBoardPath = context
    ? `/planning/${context.workspaceId}/${context.projectId}`
    : projectWorkspaceId === mobileWorkspaceId && projects[0]
      ? `/planning/${mobileWorkspaceId}/${projects[0].id}`
      : undefined;
  const activeDest = activeDestination(location.pathname, location.search);
  const pageLabel =
    location.pathname === '/workspaces/manage'
      ? 'Workspaces'
      : location.pathname === '/settings/storage'
        ? 'Storage'
        : DESTINATIONS[activeDestination(location.pathname, location.search)].label;
  const isNewTask = location.pathname === '/inbox/new';
  const isSettingsPage =
    location.pathname === '/settings' || location.pathname === '/settings/storage';
  const settingsPath = '/settings';
  const storageDetail =
    storageSnapshot.provider === 'local'
      ? 'Local SQLite on this device'
      : 'Supabase (your own project)';
  const storageLabel = storageProviderLabel(storageSnapshot);
  const productDestinations = [
    {
      id: 'overview',
      label: 'Overview',
      path: context ? `/projects/${context.workspaceId}/${context.projectId}` : '/overview',
    },
    { id: 'projects', label: 'Projects', path: '/overview' },
    {
      id: 'planning',
      label: 'Planning',
      path: context && `/planning/${context.workspaceId}/${context.projectId}`,
    },
    {
      id: 'transfer',
      label: 'Transfer',
      path: context && `/transfer/${context.workspaceId}/${context.projectId}`,
    },
  ];
  return {
    paletteOpen,
    setPaletteOpen,
    workspaces,
    projects,
    navigationError,
    projectWorkspaceId,
    sidebarCollapsed,
    setSidebarCollapsed,
    storageSnapshot,
    configuredStorageProviders,
    storageRevision,
    location,
    context,
    navigationWorkspaceId,
    activeWorkspace,
    workspaceFallbackName,
    isMobileEpicBoard,
    isBoard,
    isWorkItemPage,
    isProjectOverview,
    projectsHeader,
    activeProject,
    activeEpic,
    isPlanningContext,
    isFeatureContext,
    isEpicContext,
    currentContextLabel,
    isNewTask,
    isSettingsPage,
    mobileWorkspaceId,
    mobileBoardPath,
    productDestinations,
    activeDest,
    barDestinations,
    setBarDestinations,
    settingsPath,
    pageLabel,
    storageDetail,
    storageLabel,
    theme,
    resolvedTheme,
    forgeTheme,
    setTheme,
    go,
    selectStorageProvider,
    selectWorkspace,
  };
}

export type ApplicationShell = ReturnType<typeof useApplicationShell>;
