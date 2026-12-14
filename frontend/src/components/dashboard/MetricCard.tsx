import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Minus } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  accentColor: string;
  glowColor: string;
  index?: number;
}

export default function MetricCard({ label, value, icon: Icon, accentColor, glowColor, index = 0 }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
      className="fm-dash-panel fm-dash-metric-card relative group rounded-2xl bg-bg-card border border-border-default p-5 overflow-hidden transition-all duration-300 hover:border-border-hover"
    >
      {/* Ambient glow */}
      <div
        className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: glowColor }}
      />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: `${accentColor}15` }}
          >
            <Icon size={20} style={{ color: accentColor }} />
          </div>

          {/* Trend indicator — shows flat since no historical data yet */}
          <div className="flex items-center gap-1 text-xs text-fm-text-muted">
            <Minus size={14} />
            <span>—</span>
          </div>
        </div>

        <p className="text-3xl font-bold text-fm-text-primary tracking-tight">{value}</p>
        <p className="text-sm text-fm-text-muted mt-1">{label}</p>
      </div>
    </motion.div>
  );
}

