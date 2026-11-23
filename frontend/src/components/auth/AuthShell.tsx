import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Bot, ShieldCheck, Cpu, CheckCircle2 } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden bg-bg-primary px-4 py-8 sm:px-6 lg:px-12">
      {/* Background ambient lighting and subtle grid */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Subtle radial emerald glows */}
        <div className="absolute -left-32 -top-32 h-[34rem] w-[34rem] rounded-full bg-brand-emerald/[0.07] blur-[120px]" />
        <div className="absolute -right-32 -bottom-32 h-[38rem] w-[38rem] rounded-full bg-brand-forest/[0.08] blur-[140px]" />
        <div className="absolute left-1/2 top-1/3 -translate-x-1/2 h-96 w-96 rounded-full bg-brand-mint/[0.03] blur-[150px]" />
        
        {/* Subtle dot matrix grid */}
        <div 
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `radial-gradient(rgba(110, 231, 183, 0.4) 1px, transparent 1px)`,
            backgroundSize: '28px 28px'
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[1140px] grid lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto">
        {/* Left column: Enterprise AI Visual Showcase (visible on lg+) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-4">
          <div>
            {/* Logo */}
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-emerald/30 bg-gradient-to-br from-brand-emerald/25 via-brand-forest/20 to-transparent text-brand-mint shadow-[0_4px_20px_rgba(16,185,129,0.25)]">
                <Sparkles size={20} strokeWidth={2} />
              </span>
              <div>
                <span className="text-xl font-bold tracking-tight text-fm-text-primary">
                  FlowMind <span className="text-brand-emerald">AI</span>
                </span>
                <span className="ml-2.5 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase rounded-full bg-brand-emerald/10 border border-brand-emerald/20 text-brand-mint">
                  Enterprise
                </span>
              </div>
            </div>

            <h2 className="mt-8 text-3xl xl:text-4xl font-extrabold tracking-tight text-fm-text-primary leading-tight">
              Orchestrate autonomous <span className="gradient-text">AI agent workflows</span> with precision.
            </h2>
            <p className="mt-4 text-base text-fm-text-secondary leading-relaxed max-w-lg">
              Enterprise-grade multi-agent collaboration, private vector-indexed knowledge retrieval, and reliable workflow execution.
            </p>
          </div>

          {/* Interactive visual card */}
          <div className="relative rounded-2xl border border-border-default bg-bg-card/75 backdrop-blur-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border-default">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-status-success animate-pulse" />
                <span className="text-xs font-semibold text-fm-text-primary">FlowEngine Cluster</span>
              </div>
              <span className="text-[11px] font-mono text-brand-mint bg-brand-emerald/10 px-2 py-0.5 rounded border border-brand-emerald/20">
                v2.4 Active
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-bg-elevated/70 border border-border-default/60">
                <div className="flex items-center gap-1.5 text-fm-text-muted mb-1">
                  <Bot size={14} className="text-brand-emerald" />
                  <span>Agent Mesh</span>
                </div>
                <p className="text-base font-bold text-fm-text-primary">Sub-second routing</p>
              </div>

              <div className="p-3 rounded-xl bg-bg-elevated/70 border border-border-default/60">
                <div className="flex items-center gap-1.5 text-fm-text-muted mb-1">
                  <ShieldCheck size={14} className="text-brand-mint" />
                  <span>Security</span>
                </div>
                <p className="text-base font-bold text-fm-text-primary">SOC2 & JWT Isolation</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 text-[11px] text-fm-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-brand-emerald" /> 99.99% Execution Reliability
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu size={13} className="text-brand-forest" /> Zero Token Leaks
              </span>
            </div>
          </div>

          {/* Footer quote */}
          <div className="flex items-center gap-3 text-xs text-fm-text-muted">
            <div className="flex -space-x-1.5">
              <div className="w-6 h-6 rounded-full bg-brand-emerald/30 border border-brand-emerald flex items-center justify-center text-[10px] text-brand-mint font-bold">A</div>
              <div className="w-6 h-6 rounded-full bg-brand-forest/40 border border-brand-forest flex items-center justify-center text-[10px] text-brand-mint font-bold">B</div>
              <div className="w-6 h-6 rounded-full bg-brand-mint/30 border border-brand-mint flex items-center justify-center text-[10px] text-brand-emerald font-bold">C</div>
            </div>
            <span>Trusted by forward-thinking engineering and automation teams</span>
          </div>
        </div>

        {/* Right column: Auth Form Container */}
        <div className="lg:col-span-6 w-full max-w-[460px] mx-auto">
          {/* Mobile logo (visible only < lg) */}
          <div className="flex lg:hidden items-center justify-center gap-2.5 mb-6">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-emerald/30 bg-gradient-to-br from-brand-emerald/25 to-transparent text-brand-mint">
              <Sparkles size={18} />
            </span>
            <span className="text-lg font-bold text-fm-text-primary">FlowMind AI</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-2xl border border-border-default bg-bg-card/90 px-6 py-8 shadow-2xl backdrop-blur-2xl sm:px-8 sm:py-9"
          >
            {/* Top subtle emerald border accent */}
            <div className="pointer-events-none absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand-emerald/70 to-transparent" />

            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-fm-text-primary sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-6 text-fm-text-secondary">
                {subtitle}
              </p>
            </div>

            {children}

            <div className="mt-7 border-t border-border-default pt-5 text-center text-sm text-fm-text-muted">
              {footer}
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
