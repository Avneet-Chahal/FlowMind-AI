import { useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Database,
  GitBranch,
  Layers3,
  Menu,
  Network,
  Play,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import '@/styles/landing.css';

const navigation = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Technology', href: '#technology' },
];

const features: { icon: LucideIcon; title: string; description: string; tone: string }[] = [
  {
    icon: Workflow,
    title: 'AI-powered workflow automation',
    description: 'Build, organize, and run workflows that connect process steps into one manageable flow.',
    tone: 'violet',
  },
  {
    icon: Bot,
    title: 'Intelligent AI agents',
    description: 'Configure agents with instructions and tools to reason through tasks and support workflow steps.',
    tone: 'blue',
  },
  {
    icon: Database,
    title: 'Knowledge base and RAG',
    description: 'Index documents and retrieve relevant knowledge to ground AI-assisted responses.',
    tone: 'cyan',
  },
  {
    icon: GitBranch,
    title: 'Workflow execution history',
    description: 'Review recorded runs, inspect node results, and revisit execution details.',
    tone: 'blue',
  },
  {
    icon: Activity,
    title: 'Analytics and monitoring',
    description: 'Explore execution analytics and review persisted workflow failures in the workspace.',
    tone: 'cyan',
  },
  {
    icon: Layers3,
    title: 'AI playground',
    description: 'Ask questions against your knowledge base in a dedicated, retrieval-grounded workspace.',
    tone: 'violet',
  },
];

const steps: { number: string; icon: LucideIcon; title: string; description: string }[] = [
  {
    number: '01',
    icon: Workflow,
    title: 'Create your workflow',
    description: 'Design and organize the steps in a workflow using the visual workflow tools.',
  },
  {
    number: '02',
    icon: Bot,
    title: 'Connect AI intelligence',
    description: 'Bring configured AI agents and knowledge sources into the process where they are useful.',
  },
  {
    number: '03',
    icon: Activity,
    title: 'Execute and monitor',
    description: 'Run workflows, then review execution history, results, and recorded failures.',
  },
];

const technologies = [
  'React',
  'TypeScript',
  'Spring Boot',
  'FastAPI',
  'Python',
  'PostgreSQL',
  'LangChain',
  'LangGraph',
  'ChromaDB',
  'Gemini',
];

const copyrightYear = new Date().getFullYear();

function Brand() {
  return (
    <Link className="landing-brand" to="/" aria-label="FlowMind AI home">
      <span className="landing-brand-mark"><Workflow size={19} strokeWidth={2.2} /></span>
      <span>FlowMind <b>AI</b></span>
    </Link>
  );
}

function WorkflowIllustration() {
  return (
    <div className="landing-workflow-visual" aria-label="Illustration of a workflow connecting a trigger, AI agent, and action">
      <div className="landing-visual-topbar">
        <span className="landing-visual-title"><Workflow size={15} /> Workflow canvas</span>
        <span className="landing-visual-tag">PRODUCT ILLUSTRATION</span>
      </div>

      <div className="landing-canvas">
        <svg className="landing-canvas-lines" viewBox="0 0 640 290" preserveAspectRatio="none" aria-hidden="true">
          <path d="M170 145H235C260 145 252 85 282 85H340" />
          <path d="M170 145H235C260 145 252 205 282 205H340" />
          <path d="M462 85H505C530 85 520 145 550 145H585" />
          <path d="M462 205H505C530 205 520 145 550 145" />
        </svg>

        <div className="landing-canvas-node landing-canvas-trigger">
          <span className="landing-node-icon"><Play size={16} fill="currentColor" /></span>
          <span className="landing-node-copy"><b>Trigger</b><small>Start a workflow</small></span>
          <span className="landing-node-port" />
        </div>
        <div className="landing-canvas-branch">
          <div className="landing-canvas-node landing-canvas-agent">
            <span className="landing-node-icon"><Bot size={17} /></span>
            <span className="landing-node-copy"><b>AI agent</b><small>Reason over context</small></span>
            <span className="landing-node-port" />
          </div>
          <div className="landing-canvas-node landing-canvas-knowledge">
            <span className="landing-node-icon"><Database size={16} /></span>
            <span className="landing-node-copy"><b>Knowledge</b><small>Retrieve relevant info</small></span>
            <span className="landing-node-port" />
          </div>
        </div>
        <div className="landing-canvas-node landing-canvas-action">
          <span className="landing-node-icon"><ArrowUpRight size={17} /></span>
          <span className="landing-node-copy"><b>Next action</b><small>Continue the process</small></span>
        </div>
      </div>

      <div className="landing-visual-caption">
        <span><i /> Connected workflow steps</span>
        <span>Designed around your process</span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <main className="landing-page" id="home">
      <header className="landing-header">
        <div className="landing-nav landing-container">
          <Brand />

          <nav className="landing-nav-links" aria-label="Main navigation">
            {navigation.map((item) => (
              <a key={item.href} href={item.href}>{item.label}</a>
            ))}
          </nav>

          <div className="landing-nav-actions">
            <Link className="landing-signin" to="/login">Sign in</Link>
            <Link className="landing-nav-cta" to="/register">
              Get started <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            className="landing-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        <nav
          id="landing-mobile-menu"
          className={`landing-mobile-menu ${mobileMenuOpen ? 'is-open' : ''}`}
          aria-label="Mobile navigation"
          aria-hidden={!mobileMenuOpen}
        >
          {navigation.map((item) => (
            <a key={item.href} href={item.href} onClick={closeMobileMenu}>{item.label}</a>
          ))}
          <Link to="/login" onClick={closeMobileMenu}>Sign in</Link>
          <Link className="landing-mobile-cta" to="/register" onClick={closeMobileMenu}>
            Get started <ArrowRight size={15} />
          </Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-orb landing-hero-orb-one" aria-hidden="true" />
        <div className="landing-hero-orb landing-hero-orb-two" aria-hidden="true" />
        <div className="landing-hero-inner landing-container">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span className="landing-eyebrow-dot" /> Enterprise workflow automation</p>
            <h1>Automate Workflows.<br /><span>Amplify Intelligence.</span></h1>
            <p className="landing-hero-description">
              Build intelligent workflows, orchestrate AI agents and automate complex processes with one unified platform.
            </p>
            <div className="landing-hero-actions">
              <Link className="landing-button landing-button-primary" to="/register">
                Get Started Free <ArrowRight size={17} />
              </Link>
              <a className="landing-button landing-button-secondary" href="#product">
                Explore Platform <ArrowDown size={16} />
              </a>
            </div>
            <div className="landing-capability-line">
              <span><Check size={14} /> Workflows</span>
              <span><Check size={14} /> AI agents</span>
              <span><Check size={14} /> Knowledge retrieval</span>
            </div>
          </div>

          <div className="landing-hero-art">
            <div className="landing-hero-art-glow" aria-hidden="true" />
            <WorkflowIllustration />
            <div className="landing-float-chip landing-float-chip-agent">
              <span><Bot size={15} /></span> AI agents
            </div>
            <div className="landing-float-chip landing-float-chip-flow">
              <span><Network size={15} /></span> Connected processes
            </div>
          </div>
        </div>
        <div className="landing-hero-bottom landing-container">
          <span>One workspace for intelligent automation</span>
          <span className="landing-scroll-hint">Explore the platform <ArrowDown size={14} /></span>
        </div>
      </section>

      <section className="landing-section landing-features" id="features">
        <div className="landing-container">
          <div className="landing-section-heading">
            <p className="landing-section-kicker">Built for connected work</p>
            <h2>Everything you need to bring<br /><span>automation and AI together.</span></h2>
            <p>From workflow design to grounded AI and execution insights, FlowMind brings the core pieces into one workspace.</p>
          </div>

          <div className="landing-feature-grid">
            {features.map(({ icon: Icon, title, description, tone }) => (
              <article className="landing-feature-card" key={title}>
                <span className={`landing-feature-icon tone-${tone}`}><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-process" id="how-it-works">
        <div className="landing-container">
          <div className="landing-section-heading landing-section-heading-centered">
            <p className="landing-section-kicker">A clear path from idea to execution</p>
            <h2>Workflows that move<br /><span>from plan to progress.</span></h2>
            <p>Bring process design, AI capabilities, and execution visibility into a connected flow.</p>
          </div>

          <div className="landing-steps">
            {steps.map(({ number, icon: Icon, title, description }, index) => (
              <article className="landing-step" key={number}>
                <div className="landing-step-top">
                  <span className="landing-step-number">{number}</span>
                  {index < steps.length - 1 && <span className="landing-step-connector" aria-hidden="true" />}
                </div>
                <span className="landing-step-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-product" id="product">
        <div className="landing-container">
          <div className="landing-product-heading">
            <div className="landing-section-heading">
              <p className="landing-section-kicker">One connected workspace</p>
              <h2>See the work.<br /><span>Understand the flow.</span></h2>
            </div>
            <p className="landing-product-intro">
              Dedicated areas help teams create workflows, configure agents, manage knowledge, and review execution activity.
            </p>
          </div>

          <div className="landing-product-grid">
            <article className="landing-product-card landing-product-card-dashboard">
              <div className="landing-product-window" aria-hidden="true">
                <div className="landing-window-bar"><i /><i /><i /><span>Workspace overview</span></div>
                <div className="landing-dashboard-preview">
                  <div className="landing-preview-sidebar"><b>FM</b><i /><i /><i /><i /></div>
                  <div className="landing-preview-main">
                    <span className="landing-preview-heading-line" />
                    <span className="landing-preview-subheading-line" />
                    <div className="landing-preview-panels">
                      <div><i /><span /></div>
                      <div><i /><span /></div>
                      <div><i /><span /></div>
                    </div>
                    <div className="landing-preview-activity"><i /><span /><span /></div>
                    <div className="landing-preview-activity"><i /><span /><span /></div>
                  </div>
                </div>
              </div>
              <div className="landing-product-card-copy">
                <span className="landing-product-label">Dashboard</span>
                <h3>A clear view of your workspace</h3>
                <p>Bring workflow activity and execution insights into one overview.</p>
              </div>
            </article>

            <article className="landing-product-card">
              <div className="landing-product-window landing-product-window-flow" aria-hidden="true">
                <div className="landing-window-bar"><i /><i /><i /><span>Workflow builder</span></div>
                <div className="landing-mini-flow">
                  <div><Play size={13} /><span>Trigger</span></div>
                  <span className="landing-mini-connector" />
                  <div><Bot size={14} /><span>AI agent</span></div>
                  <span className="landing-mini-connector" />
                  <div><ArrowUpRight size={14} /><span>Action</span></div>
                </div>
              </div>
              <div className="landing-product-card-copy">
                <span className="landing-product-label">Workflow management</span>
                <h3>Shape the steps in your process</h3>
                <p>Design, organize, and run workflow definitions in the platform.</p>
              </div>
            </article>

            <article className="landing-product-card">
              <div className="landing-product-window landing-product-window-agent" aria-hidden="true">
                <div className="landing-window-bar"><i /><i /><i /><span>AI agent</span></div>
                <div className="landing-agent-preview">
                  <span className="landing-agent-avatar"><Bot size={18} /></span>
                  <div className="landing-agent-lines"><b /><i /></div>
                  <div className="landing-agent-setting"><span>Instructions</span><i /></div>
                  <div className="landing-agent-setting"><span>Available tools</span><i /></div>
                  <div className="landing-agent-tool"><Database size={13} /> Knowledge retrieval</div>
                </div>
              </div>
              <div className="landing-product-card-copy">
                <span className="landing-product-label">AI agents</span>
                <h3>Configure intelligence for the task</h3>
                <p>Set agent instructions and available tools for AI-assisted work.</p>
              </div>
            </article>

            <article className="landing-product-card">
              <div className="landing-product-window landing-product-window-execution" aria-hidden="true">
                <div className="landing-window-bar"><i /><i /><i /><span>Execution details</span></div>
                <div className="landing-execution-preview">
                  <div><span className="landing-execution-icon"><Workflow size={14} /></span><span className="landing-execution-bar" /></div>
                  <div><span className="landing-execution-icon"><Bot size={14} /></span><span className="landing-execution-bar short" /></div>
                  <div><span className="landing-execution-icon"><Layers3 size={14} /></span><span className="landing-execution-bar" /></div>
                  <div className="landing-execution-detail"><span>Node results</span><span>Execution output</span></div>
                </div>
              </div>
              <div className="landing-product-card-copy">
                <span className="landing-product-label">Execution monitoring</span>
                <h3>Follow the run through its steps</h3>
                <p>Inspect recorded execution details, node results, and workflow failures.</p>
              </div>
            </article>
          </div>
          <p className="landing-product-disclaimer">Illustrative interface previews. Workspace data is not shown.</p>
        </div>
      </section>

      <section className="landing-section landing-technology" id="technology">
        <div className="landing-container landing-technology-inner">
          <div className="landing-section-heading">
            <p className="landing-section-kicker">Built with proven technologies</p>
            <h2>A modern stack for<br /><span>intelligent automation.</span></h2>
            <p>FlowMind brings together a typed web app, a workflow backend, and an AI service built on established tools.</p>
          </div>
          <div className="landing-tech-grid">
            {technologies.map((technology, index) => (
              <div className="landing-tech-item" key={technology}>
                <span className={`landing-tech-mark landing-tech-mark-${index % 4}`} aria-hidden="true">
                  {technology.slice(0, 1)}
                </span>
                <span>{technology}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-cta-section">
        <div className="landing-cta-glow" aria-hidden="true" />
        <div className="landing-container landing-cta-content">
          <span className="landing-cta-icon"><Workflow size={22} /></span>
          <p className="landing-section-kicker">Make room for better work</p>
          <h2>Ready to Transform<br /><span>Your Workflow?</span></h2>
          <p>Bring automation and AI intelligence together with FlowMind AI.</p>
          <Link className="landing-button landing-button-primary" to="/register">
            Get Started Now <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer-main">
            <div className="landing-footer-brand">
              <Brand />
              <p>Workflow automation and AI intelligence in one connected workspace.</p>
            </div>

            <div className="landing-footer-column">
              <span>Product</span>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
              <a href="#technology">Technology</a>
            </div>

            <div className="landing-footer-column">
              <span>Get started</span>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create an account</Link>
              <a href="#product">Explore platform</a>
            </div>
          </div>
          <div className="landing-footer-bottom">
            <span>© {copyrightYear} FlowMind AI. All rights reserved.</span>
            <span>Designed for thoughtful automation.</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
