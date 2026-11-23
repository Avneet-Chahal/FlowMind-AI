import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, User, ChevronDown, Search, Bell, HelpCircle, ChevronRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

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
  const [searchOpen, setSearchOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (searchOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [searchOpen]);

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
    <header className="h-16 border-b border-border-default bg-bg-primary/85 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-3 sm:px-6">
      {/* Left — Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-fm-text-muted">FlowMind</span>
        <ChevronRight size={14} className="text-fm-text-muted" />
        <span className="text-fm-text-primary font-medium">{currentLabel}</span>
      </div>

      {/* Right — Actions */}
      <div className="flex items-center gap-1.5">
        {/* Search */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 220, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="hidden overflow-hidden sm:block"
            >
              <input
                ref={searchRef}
                type="text"
                placeholder="Search resources…"
                onBlur={() => setSearchOpen(false)}
                className="w-full px-3 py-1.5 rounded-lg bg-bg-input border border-border-default text-sm text-fm-text-primary placeholder-fm-text-muted outline-none focus:border-brand-emerald"
              />
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => setSearchOpen(!searchOpen)}
          className="hidden p-2 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-card transition-colors cursor-pointer sm:inline-flex"
          title="Search"
        >
          <Search size={18} />
        </button>

        {/* Notifications */}
        <button
          className="hidden p-2 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-card transition-colors cursor-pointer relative sm:inline-flex"
          title="Notifications"
        >
          <Bell size={18} />
        </button>

        {/* Help */}
        <button
          className="hidden p-2 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-card transition-colors cursor-pointer sm:inline-flex"
          title="Help"
        >
          <HelpCircle size={18} />
        </button>

        {/* Divider */}
        <div className="hidden w-px h-7 bg-border-default mx-1.5 sm:block" />

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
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
                    onClick={() => { setDropdownOpen(false); navigate('/settings'); }}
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
