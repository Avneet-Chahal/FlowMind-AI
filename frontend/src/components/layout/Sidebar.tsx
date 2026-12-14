import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Bot, Workflow, Database, MessageSquare, Settings,
  ChevronLeft, ChevronRight, Plug, BarChart3, History, Activity, Layers, UserRound,
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/workflows', icon: Workflow, label: 'Workflows' },
  { to: '/agents', icon: Bot, label: 'AI Agents' },
  { to: '/knowledge', icon: Database, label: 'Knowledge Hub' },
  { to: '/playground', icon: MessageSquare, label: 'AI Playground' },
  { to: '/executions', icon: History, label: 'Execution History' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/monitoring', icon: Activity, label: 'Monitoring' },
  { to: '/integrations', icon: Plug, label: 'Integrations' },
];
const bottomItems = [
  { to: '/profile', icon: UserRound, label: 'My Profile' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  return (
    <motion.aside animate={{ width: collapsed ? 76 : 248 }} transition={{ duration: .22, ease: [0.4, 0, 0.2, 1] }} className="fm-sidebar h-screen sticky top-0 flex flex-col z-30 select-none shrink-0">
      <div className="sidebar-brand flex items-center gap-3 px-5 h-[68px] border-b shrink-0">
        <div className="w-9 h-9 rounded-xl bg-[#F47B35] flex items-center justify-center text-white shadow-[0_5px_16px_rgba(244,123,53,.25)] shrink-0"><Layers size={19} strokeWidth={2.5}/></div>
        <AnimatePresence>{!collapsed && <motion.div initial={{opacity:0,width:0}} animate={{opacity:1,width:'auto'}} exit={{opacity:0,width:0}} className="sidebar-brand-text overflow-hidden whitespace-nowrap"><div className="text-[17px] font-extrabold tracking-tight">FlowMind <span className="text-[#F47B35]">AI</span></div><div className="text-[9px] uppercase tracking-[.19em] text-[#8491A5] mt-0.5">Workflow platform</div></motion.div>}</AnimatePresence>
      </div>
      <div className="px-5 pt-6 pb-2">{!collapsed && <p className="text-[9px] uppercase tracking-[.18em] font-bold text-[#69778D]">Workspace</p>}</div>
      <nav className="sidebar-navigation flex-1 px-3 pb-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map(({to,icon:Icon,label}) => {
          const active = location.pathname === to || (to !== '/dashboard' && location.pathname.startsWith(to));
          return <NavLink key={to} to={to} title={label} className="block group"><div className={`sidebar-nav-row relative flex items-center gap-3 px-3 py-[11px] text-[13px] font-medium transition-all ${active?'fm-active':''}`}>{active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r-full bg-[#F47B35]"/>}<Icon size={18} strokeWidth={active?2.3:1.9} className="shrink-0"/><AnimatePresence>{!collapsed && <motion.span initial={{opacity:0,width:0}} animate={{opacity:1,width:'auto'}} exit={{opacity:0,width:0}} className="sidebar-nav-label whitespace-nowrap overflow-hidden">{label}</motion.span>}</AnimatePresence></div></NavLink>;
        })}
      </nav>
      <div className="sidebar-bottom px-3 pb-4 pt-3 border-t border-[#263247] space-y-1">
        {!collapsed && <p className="px-3 pb-2 text-[9px] uppercase tracking-[.18em] font-bold text-[#69778D]">Account</p>}
        {bottomItems.map(({to,icon:Icon,label}) => {
          const active = location.pathname.startsWith(to);
          return <NavLink key={to} to={to} title={label} className="block"><div className={`sidebar-bottom-row flex items-center gap-3 px-3 py-[11px] text-[13px] font-medium ${active?'fm-active':''}`}><Icon size={18} className="shrink-0"/>{!collapsed && <span>{label}</span>}</div></NavLink>;
        })}
        <button onClick={()=>setCollapsed(!collapsed)} className="sidebar-collapse w-full flex items-center gap-3 px-3 py-[11px] rounded-[10px] text-[13px] font-medium transition-colors">{collapsed?<ChevronRight size={18}/>:<ChevronLeft size={18}/>}{!collapsed && <span>Collapse sidebar</span>}</button>
      </div>
    </motion.aside>
  );
}
