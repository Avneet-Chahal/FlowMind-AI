import type { ReactNode } from 'react';
import { CheckCircle2, GitFork, Bot, Database, Sparkles } from 'lucide-react';

interface AuthLayoutProps {
  badge?: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  activePage: 'login' | 'register';
}

export default function AuthLayout({
  badge = 'Workflow Platform',
  title,
  subtitle,
  children,
  footer,
  activePage,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-[#F4F1E9] text-[#202633] flex flex-col justify-between">
      {/* Top Header / Nav */}
      <header className="w-full border-b border-[#E5E0D5] bg-[#F4F1E9]/80 backdrop-blur-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#202633] flex items-center justify-center text-white font-bold text-sm tracking-tight shadow-xs">
            FM
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold text-base tracking-tight text-[#202633]">FlowMind</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3159C9]">AI</span>
          </div>
        </div>

        <div className="text-xs text-[#566176] font-medium flex items-center gap-2">
          <span>Enterprise Workflow Orchestration</span>
        </div>
      </header>

      {/* Main Split-Screen Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex items-center justify-center">
        <div className="w-full grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          
          {/* Left Column: FlowMind AI Showcase & Visual Workflow */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between bg-white rounded-2xl border border-[#E5E0D5] p-8 xl:p-10 shadow-xs relative overflow-hidden">
            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FD] border border-[#3159C9]/20 text-[#3159C9] text-xs font-semibold tracking-wide uppercase">
                <Sparkles size={13} className="text-[#3159C9]" />
                <span>{badge}</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-[#202633] leading-tight">
                  {activePage === 'login'
                    ? 'Automate complex operations with verifiable AI agents.'
                    : 'Build durable multi-agent workflows in minutes.'}
                </h1>
                <p className="text-sm text-[#566176] leading-relaxed max-w-lg">
                  {activePage === 'login'
                    ? 'FlowMind coordinates Spring Boot state machines, Python FastAPI reasoning agents, and private vector indices into deterministic production pipelines.'
                    : 'Connect APIs, vector databases, and autonomous AI agents with typed data schemas, instant retries, and comprehensive auditability.'}
                </p>
              </div>

              {/* Sophisticated UI Workflow Visualization */}
              <div className="pt-2">
                <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F4] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E5E0D5]">
                    <span className="font-semibold text-[#202633] flex items-center gap-1.5">
                      <GitFork size={14} className="text-[#3159C9]" />
                      Active Pipeline: Document Ingestion & RAG
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#EEF2FD] text-[#3159C9]">
                      Deterministic
                    </span>
                  </div>

                  {/* Flow Nodes Sequence */}
                  <div className="space-y-2 font-mono text-xs">
                    {/* Node 1 */}
                    <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-[#E5E0D5]">
                      <div className="h-6 w-6 rounded bg-[#F4F1E9] border border-[#E5E0D5] flex items-center justify-center text-[#202633]">
                        <Database size={13} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#202633] font-sans text-xs">Source Document Ingest</span>
                          <span className="text-[10px] text-[#1E8E5A] font-semibold">200 OK</span>
                        </div>
                        <p className="text-[11px] text-[#8390A7] truncate font-sans">PDF parser · 14 chunks extracted</p>
                      </div>
                    </div>

                    {/* Connecting Pipe */}
                    <div className="pl-5 flex items-center text-[#8390A7] gap-2 py-0.5">
                      <div className="w-0.5 h-3 bg-[#D0C9BB]" />
                      <span className="text-[10px] font-sans text-[#566176]">text-embedding-004 · 768 dims</span>
                    </div>

                    {/* Node 2 */}
                    <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-[#3159C9]/40 shadow-xs">
                      <div className="h-6 w-6 rounded bg-[#EEF2FD] border border-[#3159C9]/20 flex items-center justify-center text-[#3159C9]">
                        <Bot size={13} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#202633] font-sans text-xs">Reasoning & Synthesis</span>
                          <span className="text-[10px] text-[#3159C9] font-semibold flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#3159C9] animate-pulse" />
                            Grounded
                          </span>
                        </div>
                        <p className="text-[11px] text-[#566176] truncate font-sans">Gemini 1.5 Pro · Top-k Chroma cosine query</p>
                      </div>
                    </div>

                    {/* Connecting Pipe */}
                    <div className="pl-5 flex items-center text-[#8390A7] gap-2 py-0.5">
                      <div className="w-0.5 h-3 bg-[#D0C9BB]" />
                      <span className="text-[10px] font-sans text-[#566176]">Validated JSON Schema response</span>
                    </div>

                    {/* Node 3 */}
                    <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-[#E5E0D5]">
                      <div className="h-6 w-6 rounded bg-[#FDF3ED] border border-[#F08B55]/30 flex items-center justify-center text-[#F08B55]">
                        <CheckCircle2 size={13} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#202633] font-sans text-xs">Action Dispatch & Audit</span>
                          <span className="text-[10px] text-[#F08B55] font-semibold">Ready</span>
                        </div>
                        <p className="text-[11px] text-[#8390A7] truncate font-sans">Persistent audit logs in PostgreSQL</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Capability Tags */}
            <div className="pt-6 border-t border-[#E5E0D5] flex flex-wrap items-center justify-between gap-3 text-xs text-[#566176]">
              <div className="flex items-center gap-1.5 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3159C9]" />
                <span>Spring Boot 3.4 Orchestration</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F08B55]" />
                <span>FastAPI Agent Gateway</span>
              </div>
            </div>
          </div>

          {/* Right Column: Authentication Form Card */}
          <div className="col-span-12 lg:col-span-6 flex flex-col justify-center">
            <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-[#E5E0D5] p-8 sm:p-10 shadow-xs space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold tracking-tight text-[#202633]">
                  {title}
                </h2>
                <p className="text-sm text-[#566176]">
                  {subtitle}
                </p>
              </div>

              {/* Form Content */}
              <div>{children}</div>

              {/* Footer Links */}
              <div className="pt-4 border-t border-[#E5E0D5] text-center text-xs text-[#566176]">
                {footer}
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Subtle Bottom Footer */}
      <footer className="w-full border-t border-[#E5E0D5] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8390A7]">
        <p>© {new Date().getFullYear()} FlowMind AI Inc. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <span className="hover:text-[#202633] transition-colors cursor-pointer">Security Overview</span>
          <span className="hover:text-[#202633] transition-colors cursor-pointer">API Reference</span>
          <span className="hover:text-[#202633] transition-colors cursor-pointer">System Status</span>
        </div>
      </footer>
    </div>
  );
}
