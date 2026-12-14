import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut, User, ChevronDown, HelpCircle, ChevronRight, X, CircleHelp,
  Workflow as WorkflowIcon, Database, LayoutDashboard, MessageSquare, History,
  BarChart3, Plug,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

type ActivePanel = 'help' | null;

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
  const dropdownRef = useRef<HTMLDivElement>(null);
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

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const currentLabel = routeLabels[location.pathname] || 'FlowMind AI';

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
