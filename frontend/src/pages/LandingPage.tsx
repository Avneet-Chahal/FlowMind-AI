import { useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  CirclePlay,
  Clock3,
  Code2,
  Database,
  GitBranch,
  Layers3,
  Menu,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import '@/styles/landing.css';

const navigation = [
  { label: 'Platform', href: '#platform' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'How it works', href: '#journey' },
  { label: 'Technology', href: '#technology' },
];

const workflowNodes: {
  id: string;
  title: string;
  detail: string;
  icon: LucideIcon;
  tone: string;
}[] = [
  { id: 'trigger', title: 'New request', detail: 'Customer intake', icon: CirclePlay, tone: 'blue' },
  { id: 'agent', title: 'AI agent', detail: 'Understand intent', icon: Bot, tone: 'purple' },
  { id: 'knowledge', title: 'Knowledge', detail: 'Ground the answer', icon: Database, tone: 'cyan' },
  { id: 'review', title: 'Human review', detail: 'Approve response', icon: ShieldCheck, tone: 'blue' },
];

const capabilities: { icon: LucideIcon; title: string; detail: string; number: string }[] = [
  {
    icon: Workflow,
    title: 'Design the whole process',
    detail: 'Map triggers, decisions, and handoffs in a visual canvas your team can follow.',
    number: '01',
  },
  {
    icon: Bot,
    title: 'Give AI the right context',
    detail: 'Bring agents and connected knowledge into the exact moments they add value.',
    number: '02',
  },
  {
    icon: Activity,
    title: 'Know what happened',
    detail: 'Follow every run and inspect each step, result, and decision along the way.',
    number: '03',
  },
];

const stack = ['React', 'TypeScript', 'Spring Boot', 'FastAPI', 'Python', 'PostgreSQL', 'LangChain', 'LangGraph', 'ChromaDB', 'Gemini'];
const copyrightYear = new Date().getFullYear();

function Brand() {
  return (
    <Link className="landing-brand" to="/" aria-label="FlowMind AI home">
      <span className="landing-brand-mark"><Workflow size={19} strokeWidth={2.2} /></span>
      <span>FlowMind <b>AI</b></span>
    </Link>
  );
}

function WorkflowCanvas() {
  const [selectedNode, setSelectedNode] = useState('agent');
  const selected = workflowNodes.find((node) => node.id === selectedNode) ?? workflowNodes[1];
  const SelectedIcon = selected.icon;

  return (
    <div className="landing-canvas-stage">
      <div className="landing-stage-orbit landing-stage-orbit-one" />
      <div className="landing-stage-orbit landing-stage-orbit-two" />
      <div className="landing-canvas-glow" />
      <div className="landing-canvas-window">
        <div className="landing-app-bar">
          <div className="landing-app-brand"><span><Workflow size={14} /></span> flowmind <i>/</i> workflows</div>
          <div className="landing-app-search"><Search size={12} /> Search workspace <kbd>⌘ K</kbd></div>
          <div className="landing-app-avatar">A</div>
        </div>
        <div className="landing-app-main">
          <aside className="landing-app-sidebar" aria-label="Product preview navigation">
            <span className="app-side-active"><Activity size={15} /></span>
            <span><Workflow size={15} /></span>
            <span><Bot size={15} /></span>
            <span><Database size={15} /></span>
            <span><GitBranch size={15} /></span>
            <span className="app-side-bottom"><ShieldCheck size={15} /></span>
          </aside>
          <div className="landing-app-content">
            <div className="landing-app-heading">
              <div><small>WORKFLOW BUILDER <i>·</i> CUSTOMER OPERATIONS</small><strong>Customer request triage</strong></div>
              <span className="landing-save-state"><i /> All changes saved</span>
            </div>
            <div className="landing-flow-surface">
              <div className="landing-surface-label"><span>CANVAS <i>·</i> ACTIVE FLOW</span><span>100% <ChevronDown size={11} /></span></div>
              <svg className="landing-flow-wires" viewBox="0 0 760 310" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="wire-gradient" x1="0" x2="1">
                    <stop stopColor="#2779F6" />
                    <stop offset=".52" stopColor="#805EFF" />
                    <stop offset="1" stopColor="#16C7D9" />
                  </linearGradient>
                </defs>
                <path className="wire-base" d="M92 155 C160 155 160 155 222 155 S340 155 405 155 S535 155 592 155 S663 155 710 155" />
                <path className="wire-active" d="M92 155 C160 155 160 155 222 155 S340 155 405 155 S535 155 592 155 S663 155 710 155" />
                <circle r="4" fill="#9A8AFF"><animateMotion dur="4.3s" repeatCount="indefinite" path="M92 155 C160 155 160 155 222 155 S340 155 405 155 S535 155 592 155 S663 155 710 155" /></circle>
              </svg>
              <div className="landing-node-row">
                {workflowNodes.map(({ id, title, detail, icon: Icon, tone }) => (
                  <button
                    className={`landing-flow-node tone-${tone} ${selectedNode === id ? 'is-selected' : ''}`}
                    type="button"
                    key={id}
                    onClick={() => setSelectedNode(id)}
                    aria-pressed={selectedNode === id}
                  >
                    <span className="landing-node-icon"><Icon size={17} /></span>
                    <b>{title}</b><small>{detail}</small>
                    <i className="landing-node-port" />
                  </button>
                ))}
              </div>
              <div className="landing-canvas-minimap"><i /><i /><i /><i /><span>−</span><b>+</b></div>
              <div className="landing-selected-step">
                <span className={`selected-step-icon tone-${selected.tone}`}><SelectedIcon size={14} /></span>
                <span><small>SELECTED STEP</small><b>{selected.title}</b></span>
                <ArrowUpRight size={14} />
              </div>
            </div>
            <div className="landing-run-strip">
              <span><i /> READY TO RUN</span><span><Clock3 size={12} /> Last run 2 min ago</span>
              <button type="button"><CirclePlay size={13} /> Run workflow</button>
            </div>
          </div>
          <div className="landing-run-toast"><span><Check size={12} /></span><div><b>Workflow completed</b><small>All 4 steps successful</small></div><i>now</i></div>
        </div>
      </div>
      <div className="landing-float-card landing-float-ai">
        <span><Sparkles size={14} /></span><div><b>AI reasoning</b><small>Context found · 3 sources</small></div><i className="landing-pulse-dot" />
      </div>
      <div className="landing-float-card landing-float-metric">
        <span className="landing-metric-icon"><BarChart3 size={15} /></span><div><small>THIS WEEK</small><b>248 <em>runs</em></b></div><i>↗ 18%</i>
      </div>
      <div className="landing-stage-coordinate">FLOW / 001<br />AUTOMATION SYSTEM</div>
    </div>
  );
}

function ProductPreview() {
  return (
    <div className="landing-product-preview">
      <div className="landing-preview-topbar">
        <span><span className="preview-mark"><Workflow size={13} /></span> Customer request triage</span>
        <span className="preview-autosave"><i /> Saved just now</span>
        <button type="button"><CirclePlay size={13} /> Test workflow</button>
      </div>
      <div className="landing-preview-body">
        <aside className="landing-preview-inspector">
          <div className="preview-inspector-title"><span><Bot size={14} /></span><div><b>Understand request</b><small>AI agent · Gemini</small></div><ChevronDown size={13} /></div>
          <label>INSTRUCTIONS</label>
          <p>Read the incoming message. Identify the customer's intent and prepare a concise, helpful response.</p>
          <label>CONNECTED KNOWLEDGE</label>
          <span className="preview-knowledge"><Database size={12} /> Support knowledge base <Check size={11} /></span>
          <label>OUTPUT</label>
          <span className="preview-output">{'{'} intent, response, confidence {'}'}</span>
        </aside>
        <div className="landing-preview-canvas">
          <span className="preview-canvas-note">WORKFLOW CANVAS <i>·</i> 4 STEPS</span>
          <div className="preview-flow">
            <div className="preview-flow-node preview-trigger"><span><CirclePlay size={16} /></span><b>New request</b><small>Form submission</small></div>
            <i className="preview-link"><em /></i>
            <div className="preview-flow-node preview-agent"><span><Bot size={16} /></span><b>Understand request</b><small>AI agent</small></div>
            <i className="preview-link"><em /></i>
            <div className="preview-flow-node preview-knowledge-node"><span><Database size={16} /></span><b>Find an answer</b><small>Knowledge search</small></div>
            <i className="preview-link"><em /></i>
            <div className="preview-flow-node preview-review"><span><ShieldCheck size={16} /></span><b>Review & send</b><small>Human approval</small></div>
          </div>
          <div className="preview-canvas-controls"><span>⌖</span><span>−</span><b>100%</b><span>+</span></div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <main className="landing-page" id="home">
      <header className="landing-header">
        <div className="landing-nav landing-container">
          <Brand />
          <nav className="landing-nav-links" aria-label="Main navigation">
            {navigation.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
          </nav>
          <div className="landing-nav-actions">
            <Link className="landing-signin" to="/login">Sign in</Link>
            <Link className="landing-nav-cta" to="/register">Get started <ArrowRight size={14} /></Link>
          </div>
          <button
            type="button"
            className="landing-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >{mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
        <nav id="landing-mobile-menu" className={`landing-mobile-menu ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Mobile navigation" aria-hidden={!mobileMenuOpen}>
          {navigation.map((item) => <a key={item.href} href={item.href} onClick={closeMenu}>{item.label}</a>)}
          <Link to="/login" onClick={closeMenu}>Sign in</Link>
          <Link className="landing-mobile-cta" to="/register" onClick={closeMenu}>Get started <ArrowRight size={15} /></Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-grid" aria-hidden="true" />
        <div className="landing-container landing-hero-layout">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span /> THE INTELLIGENT WORKSPACE</p>
            <h1>Make work<br />move <span>forward.</span></h1>
            <p className="landing-hero-description">Bring workflows, AI agents, and trusted knowledge together. Then watch the busywork turn into momentum.</p>
            <div className="landing-hero-actions">
              <Link className="landing-button landing-button-primary" to="/register">Build your first flow <ArrowRight size={16} /></Link>
              <a className="landing-button landing-button-quiet" href="#platform"><ArrowDownRight size={15} /> Explore the platform</a>
            </div>
            <div className="landing-trust-line"><span><i><Check size={10} /></i> Visual workflows</span><span><i><Check size={10} /></i> Context-aware AI</span><span><i><Check size={10} /></i> Traceable runs</span></div>
            <div className="landing-hero-note"><span>01</span><i /> DESIGN <b>·</b> CONNECT <b>·</b> RUN</div>
          </div>
          <div className="landing-hero-visual"><WorkflowCanvas /></div>
        </div>
        <div className="landing-hero-bottom"><span>WORKFLOWS <i /> AGENTS <i /> KNOWLEDGE <i /> EXECUTION</span><a href="#platform">SCROLL TO EXPLORE <ArrowDownRight size={13} /></a></div>
      </section>

      <section className="landing-signal-band" aria-label="FlowMind platform capabilities">
        <div className="landing-container landing-signal-inner">
          <span className="signal-label">ONE SYSTEM.<br /><b>EVERY STEP.</b></span>
          <span><Workflow size={17} /> Workflow canvas</span><i />
          <span><Bot size={17} /> AI agents</span><i />
          <span><Database size={17} /> Knowledge</span><i />
          <span><Activity size={17} /> Execution history</span>
        </div>
      </section>

      <section className="landing-platform-section" id="platform">
        <div className="landing-container">
          <div className="landing-section-heading">
            <div><p className="landing-section-kicker">01 <i /> BUILT FOR THE REAL WORK</p><h2>One clear view<br />of <span>work in motion.</span></h2></div>
            <p>Build a process your team can see, shape, and follow—without losing sight of the work behind it.</p>
          </div>
          <ProductPreview />
          <div className="landing-product-caption"><span><Layers3 size={14} /> A workflow canvas with context built in</span><span>FLOWMIND WORKSPACE <ArrowUpRight size={13} /></span></div>
        </div>
      </section>

      <section className="landing-capabilities-section" id="capabilities">
        <div className="landing-container landing-capabilities-layout">
          <div className="landing-capabilities-intro">
            <p className="landing-section-kicker">02 <i /> A CONNECTED WAY TO WORK</p>
            <h2>Less switching.<br /><span>More meaning.</span></h2>
            <p>Replace disconnected tools and manual handoffs with an intelligent system that stays understandable as it scales.</p>
            <div className="landing-orbit-art" aria-hidden="true"><div className="orbit orbit-outer" /><div className="orbit orbit-inner" /><span className="orbit-core"><Network size={24} /></span><i className="orbit-agent"><Bot size={15} /></i><i className="orbit-data"><Database size={15} /></i><i className="orbit-run"><Activity size={15} /></i></div>
          </div>
          <div className="landing-capability-list">
            {capabilities.map(({ icon: Icon, title, detail, number }) => (
              <article className="landing-capability" key={number}>
                <span className="capability-number">{number}</span><span className="capability-icon"><Icon size={19} /></span>
                <div><h3>{title}</h3><p>{detail}</p></div><ArrowUpRight className="capability-arrow" size={18} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-journey-section" id="journey">
        <div className="landing-container">
          <div className="landing-journey-head">
            <div><p className="landing-section-kicker">03 <i /> FROM IDEA TO OUTCOME</p><h2>A better route<br /><span>through the work.</span></h2></div>
            <p>Start with a process. Add intelligence where it matters. See the outcome with every step in view.</p>
          </div>
          <div className="landing-journey-track">
            <div className="journey-rail"><i /></div>
            <article><span className="journey-index">01 / DEFINE</span><i className="journey-icon"><Workflow size={19} /></i><h3>Map the work</h3><p>Lay out the trigger, decisions, and outcomes your team already understands.</p></article>
            <article><span className="journey-index">02 / AUGMENT</span><i className="journey-icon"><Sparkles size={19} /></i><h3>Add intelligence</h3><p>Place agents and trusted knowledge where they make a real difference.</p></article>
            <article><span className="journey-index">03 / IMPROVE</span><i className="journey-icon"><BarChart3 size={19} /></i><h3>Run with clarity</h3><p>Execute the flow, inspect each step, and keep making it better.</p></article>
          </div>
        </div>
      </section>

      <section className="landing-technology-section" id="technology">
        <div className="landing-container landing-technology-layout">
          <div><p className="landing-section-kicker">04 <i /> MODERN BY DESIGN</p><h2>Strong foundations.<br /><span>Connected thinking.</span></h2><p>Purpose-built components connect your workflow, AI, and data stack—without adding another silo.</p></div>
          <div className="landing-stack-panel">
            <div className="stack-panel-head"><span><Code2 size={17} /> THE FLOWMIND STACK</span><span>WEB <i /> WORKFLOW <i /> AI <i /> DATA</span></div>
            <div className="landing-stack-grid">{stack.map((name, index) => <span className={`stack-item stack-tone-${index % 4}`} key={name}><i>{name.slice(0, 1)}</i>{name}</span>)}</div>
            <div className="stack-panel-foot"><span>Built for interoperability</span><span><Network size={14} /> Each layer, working together</span></div>
          </div>
        </div>
      </section>

      <section className="landing-cta-section">
        <div className="landing-cta-light" aria-hidden="true" />
        <div className="landing-container landing-cta-layout">
          <div><p className="landing-section-kicker"><span className="cta-live-dot" /> START WITH ONE WORKFLOW</p><h2>Give good work<br /><span>a better way forward.</span></h2><p>Bring your processes, AI agents, and knowledge into one connected workspace.</p><Link className="landing-button landing-button-primary" to="/register">Create your workspace <ArrowRight size={16} /></Link></div>
          <div className="landing-cta-mark" aria-hidden="true"><div className="cta-ring cta-ring-one" /><div className="cta-ring cta-ring-two" /><div className="cta-core"><Workflow size={34} /></div><span>DESIGN <i /> CONNECT <i /> MOVE</span></div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer-main">
            <div className="landing-footer-brand"><Brand /><p>Workflow automation and AI intelligence, in one connected workspace.</p></div>
            <div className="landing-footer-column"><span>Explore</span><a href="#platform">Platform</a><a href="#capabilities">Capabilities</a><a href="#journey">How it works</a></div>
            <div className="landing-footer-column"><span>Get started</span><Link to="/login">Sign in</Link><Link to="/register">Create an account</Link><a href="#technology">Technology</a></div>
          </div>
          <div className="landing-footer-bottom"><span>© {copyrightYear} FlowMind AI. All rights reserved.</span><span>DESIGN <i>·</i> CONNECT <i>·</i> MOVE FORWARD</span></div>
        </div>
      </footer>
    </main>
  );
}
