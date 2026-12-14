import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  accentColor: string;
  index?: number;
}

export default function MetricCard({ label, value, icon: Icon, accentColor, index = 0 }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.04 + index * 0.04 }}
      className="fm-dash-panel fm-dash-metric-card group rounded-2xl bg-bg-card border border-border-default p-5 transition-all duration-200 hover:border-border-hover"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-fm-text-secondary">{label}</p>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${accentColor}16` }}
        >
          <Icon size={19} style={{ color: accentColor }} aria-hidden="true" />
        </div>
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-fm-text-primary">{value}</p>
    </motion.div>
  );
}

