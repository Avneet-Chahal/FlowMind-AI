import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Workflow, Bot, FileUp, MessageSquare } from 'lucide-react';

const actions = [
  {
    label: 'Create Workflow',
    description: 'Design automated AI pipelines',
    icon: Workflow,
    to: '/workflows',
    gradient: 'from-brand-emerald/15 to-brand-forest/10',
    iconColor: '#A78BFA',
  },
  {
    label: 'Create AI Agent',
    description: 'Configure intelligent assistants',
    icon: Bot,
    to: '/agents',
    gradient: 'from-brand-forest/15 to-brand-emerald/10',
    iconColor: '#60A5FA',
  },
  {
    label: 'Upload Document',
    description: 'Add to your knowledge base',
    icon: FileUp,
    to: '/knowledge',
    gradient: 'from-brand-mint/15 to-brand-emerald/10',
    iconColor: '#22D3EE',
  },
  {
    label: 'AI Playground',
    description: 'Chat with your agents',
    icon: MessageSquare,
    to: '/playground',
    gradient: 'from-brand-emerald/15 to-transparent',
    iconColor: '#C4B5FD',
  },
];

export default function QuickActions() {
  const navigate = useNavigate();

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
      className="fm-dash-panel fm-dash-quick-actions rounded-2xl p-5"
    >
      <h2 className="text-base font-semibold text-fm-text-primary mb-3">Quick Actions</h2>
      <div className="fm-dash-actions-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {actions.map((action, i) => (
          <motion.button
            key={action.label}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(action.to)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 + i * 0.06 }}
            className={`
              group text-left p-4 rounded-xl
              bg-gradient-to-br ${action.gradient}
              border border-border-default
              hover:border-border-hover
              transition-all duration-200
              cursor-pointer
            `}
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center mb-3"
              style={{ background: `${action.iconColor}20` }}
            >
              <action.icon size={18} style={{ color: action.iconColor }} />
            </div>
            <p className="text-sm font-semibold text-fm-text-primary group-hover:text-brand-mint transition-colors">
              {action.label}
            </p>
            <p className="text-xs text-fm-text-muted mt-0.5">{action.description}</p>
          </motion.button>
        ))}
      </div>
    </motion.section>
  );
}
