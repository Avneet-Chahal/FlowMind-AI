import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Bot,
  Workflow,
  Database,
  MessageSquare,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Plug,
  BarChart3,
  History,
  Activity,
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: '/agents', icon: Bot, label: 'AI Agents' },
  { to: '/workflows', icon: Workflow, label: 'Workflow Studio' },
  { to: '/knowledge', icon: Database, label: 'Knowledge Hub' },
  { to: '/playground', icon: MessageSquare, label: 'AI Playground' },
  { to: '/integrations', icon: Plug, label: 'Integrations' },
  { to: '/executions', icon: History, label: 'Execution History' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/monitoring', icon: Activity, label: 'System Monitoring' },
];

const bottomItems = [
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className="fm-sidebar h-screen sticky top-0 flex flex-col bg-bg-secondary border-r border-border-default z-30 select-none"
    >
      {/* Logo */}
      <div className="sidebar-brand flex items-center gap-3 px-5 h-16 border-b border-border-default flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-emerald via-brand-forest to-[#047857] flex items-center justify-center flex-shrink-0 shadow-[0_2px_10px_rgba(16,185,129,0.3)]">
          <Sparkles size={16} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
              className="sidebar-brand-text text-lg font-bold gradient-text whitespace-nowrap overflow-hidden"
            >
              FlowMind AI
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Main nav */}
      <nav className="sidebar-navigation flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to ||
            (item.to !== '/dashboard' && location.pathname.startsWith(item.to));

          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className="block group relative"
            >
              <div
                className={`
                  sidebar-nav-row relative flex items-center gap-3 px-3 py-2.5 rounded-xl
                  text-sm font-medium transition-all duration-200
                  ${isActive
                    ? 'text-brand-mint bg-bg-elevated/90 font-semibold'
                    : 'text-fm-text-muted hover:text-fm-text-secondary hover:bg-bg-card'
                  }
                `}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-gradient-to-b from-brand-mint to-brand-emerald"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}

                <item.icon size={20} className={`flex-shrink-0 ${isActive ? 'text-brand-emerald' : 'text-fm-text-muted group-hover:text-fm-text-secondary'}`} />

                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.2 }}
                      className="sidebar-nav-label whitespace-nowrap overflow-hidden"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {/* Tooltip when collapsed */}
              {collapsed && (
                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1.5 rounded-lg bg-bg-elevated border border-border-default text-xs text-fm-text-primary whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 z-50 shadow-lg">
                  {item.label}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="sidebar-bottom px-3 pb-3 space-y-1 border-t border-border-default pt-3">
        {bottomItems.map((item) => {
          const isActive = location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className="block group relative"
            >
              <div
                className={`
                  sidebar-bottom-row flex items-center gap-3 px-3 py-2.5 rounded-xl
                  text-sm font-medium transition-all duration-200
                  ${isActive
                    ? 'text-brand-mint bg-bg-elevated font-semibold'
                    : 'text-fm-text-muted hover:text-fm-text-secondary hover:bg-bg-card'
                  }
                `}
              >
                <item.icon size={20} className={`flex-shrink-0 ${isActive ? 'text-brand-emerald' : ''}`} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="whitespace-nowrap overflow-hidden"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              {collapsed && (
                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1.5 rounded-lg bg-bg-elevated border border-border-default text-xs text-fm-text-primary whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 z-50 shadow-lg">
                  {item.label}
                </div>
              )}
            </NavLink>
          );
        })}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="sidebar-collapse w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-fm-text-muted hover:text-fm-text-secondary hover:bg-bg-card transition-all duration-200 cursor-pointer"
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="whitespace-nowrap">
                Collapse
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
