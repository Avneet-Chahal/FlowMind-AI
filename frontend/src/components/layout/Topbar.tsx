import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut, User, ChevronDown, Search, Bell, HelpCircle, ChevronRight, X, Clock3,
  Check, CheckCheck, Trash2, ArrowUpRight, LoaderCircle, CircleHelp, BookOpen,
  Workflow as WorkflowIcon, Database, LayoutDashboard, MessageSquare, History,
  BarChart3, Plug,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { fetchWorkflows, getWorkflowErrorMessage } from '@/services/workflowService';
import {
  fetchKnowledgeBases, fetchBaseDocuments, getKnowledgeErrorMessage,
} from '@/services/knowledgeService';
import {
  fetchExecutions, getExecutionErrorMessage, WORKFLOW_EXECUTION_EVENT,
} from '@/services/executionService';
import type { WorkflowExecution } from '@/types/execution';

type ActivePanel = 'search' | 'notifications' | 'help' | null;
type SearchKind = 'workflow' | 'document' | 'execution';

interface SearchResult {
  id: string;
  title: string;
  description: string;
  kind: SearchKind;
  to: string;
}

interface SessionNotification {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
}

const helpLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workflows', label: 'Workflows', icon: WorkflowIcon },
  { to: '/knowledge', label: 'Knowledge Hub', icon: Database },
  { to: '/playground', label: 'Playground', icon: MessageSquare },
  { to: '/executions', label: 'Execution History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/integrations', label: 'Integrations', icon: Plug },
];

const routeLabels: Record<string, string> = {
  '/dashboard': 'Overview',
  '/agents': 'AI Agents',
  '/workflows': 'Workflow Studio',
  '/knowledge': 'Knowledge Hub',
  '/playground': 'AI Playground',
  '/integrations': 'Integrations',
  '/executions': 'Execution History',
  '/analytics': 'Analytics',
  '/monitoring': 'System Monitoring',
  '/settings': 'Settings & Governance',
  '/profile': 'Profile & Settings',
};

export default function Topbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [notifications, setNotifications] = useState<SessionNotification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelControlsRef = useRef<HTMLDivElement>(null);
  const panelTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (panelControlsRef.current && !panelControlsRef.current.contains(e.target as Node)) {
        setActivePanel(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActivePanel(null);
        setDropdownOpen(false);
        panelTriggerRef.current?.focus();
        panelTriggerRef.current = null;
      }
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (activePanel === 'search' && searchRef.current) {
      searchRef.current.focus();
    }
  }, [activePanel]);

  useEffect(() => {
    if (activePanel !== 'search') return;

    let cancelled = false;
    async function loadSearchResults() {
      setSearchLoading(true);
      setSearchError('');
      setSearchResults([]);

      const [workflowsResponse, basesResponse, executionsResponse] = await Promise.allSettled([
        fetchWorkflows(),
        fetchKnowledgeBases(),
        fetchExecutions({ page: 0, size: 100 }),
      ]);

      if (cancelled) return;

      const results: SearchResult[] = [];
      const errors: string[] = [];
      let failedSources = 0;

      if (workflowsResponse.status === 'fulfilled') {
        results.push(...workflowsResponse.value.map((workflow) => ({
          id: workflow.id,
          title: workflow.name,
          description: `Workflow · ${workflow.status}`,
          kind: 'workflow' as const,
          to: '/workflows',
        })));
      } else {
        failedSources += 1;
        errors.push(getWorkflowErrorMessage(workflowsResponse.reason, 'Workflows could not be loaded.'));
      }

      if (basesResponse.status === 'fulfilled') {
        const documentResponses = await Promise.allSettled(
          basesResponse.value.map(async (base) => ({
            base,
            documents: await fetchBaseDocuments(base.id),
          })),
        );
        if (cancelled) return;
        documentResponses.forEach((response) => {
          if (response.status === 'rejected') {
            errors.push(getKnowledgeErrorMessage(response.reason, 'Some knowledge documents could not be loaded.'));
            return;
          }
          const { base, documents } = response.value;
          results.push(...documents.map((document) => ({
            id: document.id,
            title: document.filename,
            description: `Knowledge Hub · ${base.name} · ${document.status} · ${document.externalId}`,
            kind: 'document' as const,
            to: '/knowledge',
          })));
        });
        if (documentResponses.length > 0 && documentResponses.every((response) => response.status === 'rejected')) {
          failedSources += 1;
        }
      } else {
        failedSources += 1;
        errors.push(getKnowledgeErrorMessage(basesResponse.reason, 'Knowledge documents could not be loaded.'));
      }

      if (executionsResponse.status === 'fulfilled') {
        results.push(...executionsResponse.value.content.map((execution) => ({
          id: execution.id,
          title: execution.workflowName,
          description: `Execution · ${execution.status.toLowerCase()} · ${execution.id}`,
          kind: 'execution' as const,
          to: '/executions',
        })));
      } else {
        failedSources += 1;
        errors.push(getExecutionErrorMessage(executionsResponse.reason, 'Executions could not be loaded.'));
      }

      if (!cancelled) {
        setSearchResults(results);
        setSearchError(failedSources === 3 ? errors[0] : errors.length
          ? 'Some resources could not be loaded. Results may be incomplete.'
          : '');
        setSearchLoading(false);
      }
    }

    void loadSearchResults();
    return () => { cancelled = true; };
  }, [activePanel]);

  useEffect(() => {
    function handleExecution(event: Event) {
      const execution = (event as CustomEvent<WorkflowExecution>).detail;
      const status = execution.status.toLowerCase();
      const title = status === 'completed'
        ? 'Workflow execution completed'
        : status === 'failed'
          ? 'Workflow execution failed'
          : 'Workflow execution started';
      setNotifications((current) => [{
        id: execution.id,
        title,
        description: execution.workflowName,
        createdAt: execution.finishedAt || execution.startedAt,
        read: false,
      }, ...current.filter((notification) => notification.id !== execution.id)]);
    }

    window.addEventListener(WORKFLOW_EXECUTION_EVENT, handleExecution);
    return () => window.removeEventListener(WORKFLOW_EXECUTION_EVENT, handleExecution);
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const currentLabel = routeLabels[location.pathname] || 'FlowMind AI';
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const filteredResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    return searchResults.filter((result) =>
      `${result.title} ${result.description} ${result.id}`.toLowerCase().includes(query),
    );
  }, [searchQuery, searchResults]);

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? '?';

  return (
    <header className="fm-topbar h-[68px] border-b sticky top-0 z-20 flex items-center justify-between px-4 sm:px-7">
      {/* Left — Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-fm-text-muted">FlowMind</span>
        <ChevronRight size={14} className="text-fm-text-muted" />
        <span className="text-fm-text-primary font-medium">{currentLabel}</span>
      </div>

      {/* Right — Actions */}
      <div className="relative flex items-center gap-1.5" ref={panelControlsRef}>
        {/* Search */}
        <button
          onClick={(event) => {
            setDropdownOpen(false);
            panelTriggerRef.current = event.currentTarget;
            setActivePanel(activePanel === 'search' ? null : 'search');
          }}
          className="hidden p-2 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-card transition-colors cursor-pointer sm:inline-flex"
          title="Search"
          aria-label="Search resources"
          aria-expanded={activePanel === 'search'}
          aria-controls="topbar-search-panel"
        >
          <Search size={18} />
        </button>

        {/* Notifications */}
        <button
          onClick={(event) => {
            setDropdownOpen(false);
            panelTriggerRef.current = event.currentTarget;
            setActivePanel(activePanel === 'notifications' ? null : 'notifications');
          }}
          className="hidden p-2 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-card transition-colors cursor-pointer relative sm:inline-flex"
          title="Notifications"
          aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
          aria-expanded={activePanel === 'notifications'}
          aria-controls="topbar-notifications-panel"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 min-w-4 h-4 rounded-full bg-status-error px-1 text-[9px] font-bold leading-4 text-white text-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Help */}
        <button
          onClick={(event) => {
            setDropdownOpen(false);
            panelTriggerRef.current = event.currentTarget;
            setActivePanel(activePanel === 'help' ? null : 'help');
          }}
          className="hidden p-2 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-card transition-colors cursor-pointer sm:inline-flex"
          title="Help"
          aria-label="Help and navigation"
          aria-expanded={activePanel === 'help'}
          aria-controls="topbar-help-panel"
        >
          <HelpCircle size={18} />
        </button>

        <AnimatePresence>
          {activePanel === 'search' && (
            <motion.section
              id="topbar-search-panel"
              role="dialog"
              aria-label="Search FlowMind"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full z-50 mt-3 w-[min(92vw,440px)] overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-elevated"
            >
              <div className="border-b border-border-default p-4">
                <div className="flex items-center gap-3 rounded-xl border border-border-default bg-bg-elevated px-3 py-2.5 focus-within:border-brand-orange">
                  <Search size={17} className="shrink-0 text-fm-text-muted" />
                  <input
                    ref={searchRef}
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search workflows, documents, executions…"
                    aria-label="Search workflows, documents, and executions"
                    className="min-w-0 flex-1 bg-transparent text-sm text-fm-text-primary outline-none placeholder:text-fm-text-muted"
                  />
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); searchRef.current?.focus(); }}
                    className="rounded px-1.5 py-0.5 text-[10px] text-fm-text-muted hover:bg-bg-hover"
                    aria-label="Clear search"
                  >
                    Clear
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-fm-text-muted">Searches your workflows, knowledge documents, and recent executions.</p>
              </div>
              <div className="max-h-[min(55vh,380px)] overflow-y-auto p-2" aria-live="polite">
                {searchLoading ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-9 text-sm text-fm-text-muted">
                    <LoaderCircle size={16} className="animate-spin" /> Loading your resources…
                  </div>
                ) : (
                  <>
                    {searchError && (
                      <p className="px-3 pb-2 pt-1 text-xs text-status-error" role="status">
                        {searchError}
                      </p>
                    )}
                    {!searchQuery.trim() ? (
                      <div className="px-4 py-8 text-center">
                        <Search size={20} className="mx-auto mb-2 text-fm-text-muted" />
                        <p className="text-sm font-medium text-fm-text-secondary">Find anything in FlowMind</p>
                        <p className="mt-1 text-xs text-fm-text-muted">Start typing to see matching resources.</p>
                      </div>
                    ) : filteredResults.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-sm font-medium text-fm-text-secondary">
                          {searchError && searchResults.length === 0
                            ? 'No results could be loaded'
                            : 'No matching resources'}
                        </p>
                        <p className="mt-1 text-xs text-fm-text-muted">
                          {searchError && searchResults.length === 0
                            ? 'Close and reopen Search to retry.'
                            : 'Try another workflow, document, or execution name.'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {filteredResults.slice(0, 30).map((result) => {
                          const ResultIcon = result.kind === 'workflow'
                            ? WorkflowIcon
                            : result.kind === 'document'
                              ? BookOpen
                              : Clock3;
                          return (
                            <button
                              type="button"
                              key={`${result.kind}-${result.id}`}
                              onClick={() => { setActivePanel(null); navigate(result.to); }}
                              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-bg-elevated focus-visible:outline-brand-orange"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-orange-light text-brand-orange">
                                <ResultIcon size={16} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-fm-text-primary">{result.title}</span>
                                <span className="block truncate text-xs text-fm-text-muted">{result.description}</span>
                              </span>
                              <ArrowUpRight size={14} className="shrink-0 text-fm-text-muted" />
                            </button>
                          );
                        })}
                        {filteredResults.length > 30 && (
                          <p className="px-3 py-2 text-center text-xs text-fm-text-muted">
                            Showing the first 30 matches. Refine your search to narrow results.
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.section>
          )}

          {activePanel === 'notifications' && (
            <motion.section
              id="topbar-notifications-panel"
              role="dialog"
              aria-label="Notifications"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full z-50 mt-3 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-border-default px-4 py-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-fm-text-primary">Notifications</h2>
                  <p className="mt-0.5 text-[11px] text-fm-text-muted">Session activity only · not saved</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setNotifications((current) => current.map((item) => ({ ...item, read: true })))}
                    disabled={unreadCount === 0}
                    className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary disabled:cursor-not-allowed disabled:opacity-40"
                    title="Mark all as read"
                    aria-label="Mark all notifications as read"
                  >
                    <CheckCheck size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifications([])}
                    disabled={notifications.length === 0}
                    className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-status-error disabled:cursor-not-allowed disabled:opacity-40"
                    title="Clear notifications"
                    aria-label="Clear all notifications"
                  >
                    <Trash2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePanel(null);
                      panelTriggerRef.current?.focus();
                    }}
                    className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated"
                    aria-label="Close notifications"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="max-h-[min(55vh,380px)] overflow-y-auto p-2">
                {notifications.length === 0 ? (
                  <div className="px-4 py-9 text-center">
                    <Bell size={20} className="mx-auto mb-2 text-fm-text-muted" />
                    <p className="text-sm font-medium text-fm-text-secondary">You’re all caught up</p>
                    <p className="mt-1 text-xs text-fm-text-muted">Workflow runs from this session will appear here.</p>
                  </div>
                ) : notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start gap-2 rounded-xl p-3 ${notification.read ? '' : 'bg-brand-orange-light/50'}`}
                  >
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.read ? 'bg-border-default' : 'bg-brand-orange'}`} />
                    <button
                      type="button"
                      onClick={() => {
                        setNotifications((current) => current.map((item) =>
                          item.id === notification.id ? { ...item, read: true } : item,
                        ));
                        setActivePanel(null);
                        navigate('/executions');
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block text-sm font-medium text-fm-text-primary">{notification.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-fm-text-secondary">{notification.description}</span>
                      <span className="mt-1 block text-[10px] text-fm-text-muted">
                        {Number.isNaN(Date.parse(notification.createdAt))
                          ? 'Just now'
                          : new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(notification.createdAt))}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifications((current) => current.map((item) =>
                        item.id === notification.id ? { ...item, read: !item.read } : item,
                      ))}
                      className="rounded-lg p-1.5 text-fm-text-muted hover:bg-bg-card hover:text-fm-text-primary"
                      aria-label={notification.read ? 'Mark notification as unread' : 'Mark notification as read'}
                    >
                      {notification.read ? <Check size={14} /> : <CheckCheck size={14} />}
                    </button>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {activePanel === 'help' && (
            <motion.section
              id="topbar-help-panel"
              role="dialog"
              aria-label="FlowMind help"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full z-50 mt-3 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-elevated"
            >
              <div className="flex items-start justify-between border-b border-border-default px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-orange-light text-brand-orange">
                    <CircleHelp size={18} />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-fm-text-primary">How can we help?</h2>
                    <p className="mt-0.5 text-xs text-fm-text-muted">Quick guide to FlowMind AI</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActivePanel(null);
                    panelTriggerRef.current?.focus();
                  }}
                  className="rounded-lg p-1.5 text-fm-text-muted hover:bg-bg-elevated"
                  aria-label="Close help"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="border-b border-border-default px-4 py-3">
                <p className="text-xs leading-5 text-fm-text-secondary">
                  Build and run automations in Workflows, add reference files in Knowledge Hub, then ask questions in Playground or review run results in Execution History.
                </p>
              </div>
              <nav aria-label="Help navigation" className="grid grid-cols-2 gap-1.5 p-2">
                {helpLinks.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setActivePanel(null)}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-xs font-medium text-fm-text-secondary hover:bg-bg-elevated hover:text-fm-text-primary"
                  >
                    <Icon size={15} className="shrink-0 text-brand-orange" />
                    {label}
                  </Link>
                ))}
              </nav>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Divider */}
        <div className="hidden w-px h-7 bg-border-default mx-1.5 sm:block" />

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => {
              setActivePanel(null);
              setDropdownOpen(!dropdownOpen);
            }}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-bg-card transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-emerald to-brand-forest flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm">
              {initials}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-fm-text-primary leading-tight">{user?.name}</p>
              <p className="text-[11px] text-fm-text-muted leading-tight capitalize">{user?.role}</p>
            </div>
            <ChevronDown
              size={14}
              className={`text-fm-text-muted transition-transform duration-200 hidden md:block ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute right-0 mt-2 w-56 rounded-xl bg-bg-card border border-border-default shadow-elevated overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-border-default">
                  <p className="text-sm font-medium text-fm-text-primary">{user?.name}</p>
                  <p className="text-xs text-fm-text-muted truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => { setDropdownOpen(false); navigate('/profile'); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-fm-text-secondary hover:text-fm-text-primary hover:bg-bg-elevated transition-colors cursor-pointer"
                  >
                    <User size={16} />
                    Profile & Settings
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-status-error hover:bg-status-error/10 transition-colors cursor-pointer"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
