import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Construction } from 'lucide-react';

const routeNames: Record<string, string> = {
  '/agents': 'AI Agents',
  '/workflows': 'Workflow Studio',
  '/knowledge': 'Knowledge Hub',
  '/playground': 'AI Playground',
  '/integrations': 'Integrations',
  '/executions': 'Execution History',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

export default function ComingSoonPage() {
  const location = useLocation();
  const name = routeNames[location.pathname] ?? 'This Module';

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-sm"
      >
        <div className="w-16 h-16 rounded-2xl bg-bg-elevated border border-border-default flex items-center justify-center mx-auto mb-5">
          <Construction size={28} className="text-brand-emerald" />
        </div>
        <h2 className="text-xl font-bold text-fm-text-primary mb-2">{name}</h2>
        <p className="text-sm text-fm-text-muted leading-relaxed">
          This module is under active development and will be available in an upcoming phase.
        </p>
        <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-emerald/10 border border-brand-emerald/20">
          <span className="w-2 h-2 rounded-full bg-brand-emerald animate-pulse" />
          <span className="text-xs font-medium text-brand-mint">Coming Soon</span>
        </div>
      </motion.div>
    </div>
  );
}
