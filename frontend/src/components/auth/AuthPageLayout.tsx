import type { ReactNode } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  FileInput,
  Layers,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';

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

function Brand() {
  return (
    <Link className="auth-brand" to="/" aria-label="FlowMind AI home">
      <span className="auth-brand-mark"><Workflow size={19} strokeWidth={2.2} /></span>
      <span className="auth-brand-name">FlowMind <b>AI</b></span>
    </Link>
  );
}

function RegisterFlowPreview() {
  return (
    <div className="auth-register-flow" aria-label="Workflow from request to AI-powered action">
      <div className="auth-register-flow-heading">
        <span><Layers size={14} /> Workflow canvas</span>
        <span className="auth-preview-label">CONNECTED FLOW</span>
      </div>
      <div className="auth-register-flow-track">
        <div className="auth-register-flow-node">
          <span className="auth-register-flow-icon is-blue"><FileInput size={15} /></span>
          <span><b>Start with a trigger</b><small>Bring a process into focus</small></span>
        </div>
        <span className="auth-register-flow-link" aria-hidden="true" />
        <div className="auth-register-flow-node is-raised">
          <span className="auth-register-flow-icon is-purple"><Bot size={15} /></span>
          <span><b>Add AI and knowledge</b><small>Ground tasks in your context</small></span>
        </div>
        <span className="auth-register-flow-link" aria-hidden="true" />
        <div className="auth-register-flow-node">
          <span className="auth-register-flow-icon is-cyan"><CheckCircle2 size={15} /></span>
          <span><b>Move work forward</b><small>Review every execution</small></span>
        </div>
      </div>
      <div className="auth-register-flow-footer">
        <span><i /> Workflow · Agent · Knowledge</span>
        <Database size={13} />
      </div>
    </div>
  );
}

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
  const isRegister = variant === 'register';

  return (
    <main className={`auth-page auth-page-${variant}`}>
      <div className="auth-scene" aria-hidden="true">
        <span className="auth-scene-orbit auth-scene-orbit-one" />
        <span className="auth-scene-orbit auth-scene-orbit-two" />
        <span className="auth-scene-node auth-scene-node-one"><Workflow size={16} /></span>
        <span className="auth-scene-node auth-scene-node-two"><Bot size={16} /></span>
        <span className="auth-scene-node auth-scene-node-three"><Database size={15} /></span>
      </div>

      <div className={`auth-shell auth-shell-${variant}`}>
        {isRegister ? (
          <aside className="auth-register-aside">
            <Brand />
            <div className="auth-register-intro">
              <p className="auth-eyebrow"><Sparkles size={14} /> {eyebrow}</p>
              <h1>{headline}</h1>
              <p className="auth-showcase-description">{description}</p>
            </div>
            <RegisterFlowPreview />
            <p className="auth-aside-note">A workspace for thoughtful automation.</p>
          </aside>
        ) : null}

        <section className={`auth-form-panel auth-form-panel-${variant}`}>
          {!isRegister && (
            <div className="auth-login-brand">
              <Brand />
              <span className="auth-login-brand-rule" />
              <span className="auth-login-brand-caption">{eyebrow}</span>
            </div>
          )}

          <div className="auth-form-wrap">
            {!isRegister && <h1 className="auth-visually-hidden">{headline}</h1>}
            <div className="auth-form-heading">
              <p className="auth-form-kicker">
                {isRegister ? 'YOUR WORKSPACE STARTS HERE' : 'WELCOME BACK'}
              </p>
              <h2>{formTitle}</h2>
              <p>{formSubtitle}</p>
            </div>

            {!isRegister && <p className="auth-login-context" title={description}>Your workspace, ready when you are.</p>}
            {children}

            <div className="auth-form-footer">{footer}</div>
          </div>

          <footer className="auth-page-footer">
            <span>© {copyrightYear} FlowMind AI</span>
            <Link to="/">Back to home <ArrowRight size={12} /></Link>
          </footer>
        </section>
      </div>
    </main>
  );
}
