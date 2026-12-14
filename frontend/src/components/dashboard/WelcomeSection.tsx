import { useAuthStore } from '@/store/authStore';
import { motion } from 'framer-motion';
import { Plus, Bot, Calendar, BrainCircuit } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function WelcomeSection() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="fm-dash-hero relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
    >
      <div className="relative z-10">
        <h1 className="text-2xl sm:text-3xl font-bold text-fm-text-primary tracking-tight">
          Welcome back, <span className="gradient-text">{firstName}</span>
        </h1>
        <p className="text-fm-text-secondary text-sm mt-1">
          Here's what's happening across your AI workspace today.
        </p>
        <div className="flex items-center gap-1.5 mt-2 text-base font-medium text-fm-text-secondary">
          <Calendar size={15} className="text-brand-emerald" />
          <span>{today}</span>
        </div>
      </div>

      <div className="fm-dash-hero-actions relative z-10 flex items-center gap-2.5">
        <button
          onClick={() => navigate('/workflows')}
          className="fm-dash-primary-button inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-all cursor-pointer"
        >
          <Plus size={16} />
          Create Workflow
        </button>
        <button
          onClick={() => navigate('/agents')}
          className="fm-dash-secondary-button inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bg-elevated border border-border-default text-fm-text-primary text-sm font-semibold hover:border-border-hover hover:bg-bg-hover transition-all cursor-pointer"
        >
          <Bot size={16} className="text-brand-mint" />
          New Agent
        </button>
      </div>
      <div className="fm-dash-hero-art" aria-hidden="true">
        <span className="fm-dash-orbit fm-dash-orbit-one" />
        <span className="fm-dash-orbit fm-dash-orbit-two" />
        <BrainCircuit className="fm-dash-brain" strokeWidth={1.2} />
      </div>
    </motion.div>
  );
}
