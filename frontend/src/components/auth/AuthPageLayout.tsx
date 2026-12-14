import type { ReactNode } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  FileInput,
  Layers,
  Sparkles,
  Workflow,
} from 'lucide-react';

interface AuthPageLayoutProps {
  variant: 'login' | 'register';
  eyebrow: string;
  headline: ReactNode;
  description: string;
  formTitle: string;
  formSubtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const copyrightYear = new Date().getFullYear();

export default function AuthPageLayout({
  variant,
  eyebrow,
  headline,
  description,
  formTitle,
  formSubtitle,
  children,
  footer,
}: AuthPageLayoutProps) {
  return (
    <main className={`auth-page auth-page-${variant}`}>
      <div className="auth-shell">
        <section className="auth-showcase" aria-label="FlowMind AI platform">
          <div className="auth-showcase-glow auth-showcase-glow-one" aria-hidden="true" />
          <div className="auth-showcase-glow auth-showcase-glow-two" aria-hidden="true" />

          <div className="auth-brand">
            <span className="auth-brand-mark"><Workflow size={21} strokeWidth={2.2} /></span>
            <span className="auth-brand-name">FlowMind <b>AI</b></span>
          </div>

          <div className="auth-showcase-content">
            <p className="auth-eyebrow"><Sparkles size={14} /> {eyebrow}</p>
            <h1>{headline}</h1>
            <p className="auth-showcase-description">{description}</p>

            <div className="auth-flow-preview" aria-hidden="true">
              <div className="auth-preview-heading">
                <span className="auth-preview-title">
                  <Layers size={15} />
                  Workflow canvas
                </span>
                <span className="auth-preview-label">DESIGN PREVIEW</span>
              </div>

              <div className="auth-flow-track">
                <div className="auth-flow-step">
                  <span className="auth-step-icon auth-step-source"><FileInput size={17} /></span>
                  <span className="auth-step-copy">
                    <b>New request</b>
                    <small>Bring work together</small>
                  </span>
                </div>
                <span className="auth-flow-connector" aria-hidden="true"><ArrowRight size={14} /></span>
                <div className="auth-flow-step auth-flow-step-active">
                  <span className="auth-step-icon auth-step-agent"><Bot size={17} /></span>
                  <span className="auth-step-copy">
                    <b>AI agent</b>
                    <small>Understand &amp; route</small>
                  </span>
                </div>
                <span className="auth-flow-connector" aria-hidden="true"><ArrowRight size={14} /></span>
                <div className="auth-flow-step">
                  <span className="auth-step-icon auth-step-result"><Check size={17} /></span>
                  <span className="auth-step-copy">
                    <b>Next action</b>
                    <small>Ready for your team</small>
                  </span>
                </div>
              </div>

              <div className="auth-preview-footer">
                <span><i className="auth-preview-dot" /> Connected steps</span>
                <span>One clear flow, end to end</span>
              </div>
            </div>
          </div>

          <footer className="auth-showcase-footer">
            <span>© {copyrightYear} FlowMind AI</span>
            <span className="auth-footer-note">Thoughtful automation for modern teams</span>
          </footer>
        </section>

        <section className="auth-form-panel">
          <div className="auth-mobile-brand">
            <span className="auth-brand-mark"><Workflow size={19} strokeWidth={2.2} /></span>
            <span className="auth-brand-name">FlowMind <b>AI</b></span>
          </div>

          <div className="auth-form-wrap">
            <div className="auth-form-heading">
              <p className="auth-form-kicker">{variant === 'login' ? 'YOUR WORKSPACE AWAITS' : 'A BETTER WAY TO WORK'}</p>
              <h2>{formTitle}</h2>
              <p>{formSubtitle}</p>
            </div>

            {children}

            <div className="auth-form-footer">{footer}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
