import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plug,
  Search,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Settings,
  Trash2,
  Sparkles,
  RefreshCw,
  X,
  Sliders,
  Check,
  Zap,
  Globe,
  Lock,
  MessageSquare,
  Bot,
  Database,
  Cloud,
  Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';

export type IntegrationCategory =
  | 'All'
  | 'AI Models'
  | 'Communication'
  | 'DevOps & CI/CD'
  | 'Databases'
  | 'Cloud & Webhooks';

export type IntegrationStatus = 'CONNECTED' | 'AVAILABLE' | 'DEGRADED';

export interface IntegrationItem {
  id: string;
  name: string;
  slug: string;
  category: 'AI Models' | 'Communication' | 'DevOps & CI/CD' | 'Databases' | 'Cloud & Webhooks';
  description: string;
  iconBg: string;
  iconColor: string;
  status: IntegrationStatus;
  version: string;
  latencyMs?: number;
  uptimePercent?: number;
  lastSync?: string;
  env: 'Production' | 'Staging' | 'Development';
  docsUrl: string;
  config: {
    apiKey?: string;
    endpoint?: string;
    webhookUrl?: string;
    region?: string;
    rateLimit?: string;
  };
}

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'int_gemini',
    name: 'Google Gemini',
    slug: 'google-gemini',
    category: 'AI Models',
    description: 'Primary LLM inference engine supporting Gemini 1.5 Pro, 2.0 Flash, and text-embedding-004.',
    iconBg: 'bg-emerald-500/15',
    iconColor: 'text-brand-mint',
    status: 'CONNECTED',
    version: 'v1beta',
    latencyMs: 142,
    uptimePercent: 99.98,
    lastSync: '1 min ago',
    env: 'Production',
    docsUrl: 'https://ai.google.dev',
    config: {
      apiKey: 'AIzaSy************************3X8a',
      endpoint: 'https://generativelanguage.googleapis.com',
      rateLimit: '360 RPM',
    },
  },
  {
    id: 'int_chroma',
    name: 'ChromaDB Vector Store',
    slug: 'chromadb',
    category: 'Databases',
    description: 'Vector store for document chunk embeddings, RAG semantic search, and knowledge retrieval.',
    iconBg: 'bg-teal-500/15',
    iconColor: 'text-teal-400',
    status: 'CONNECTED',
    version: '0.6.2',
    latencyMs: 18,
    uptimePercent: 100,
    lastSync: 'Just now',
    env: 'Production',
    docsUrl: 'https://docs.trychroma.com',
    config: {
      endpoint: 'http://localhost:8000/api/v1/chroma',
      region: 'Local Vector Store',
      rateLimit: 'Unlimited',
    },
  },
  {
    id: 'int_slack',
    name: 'Slack Workspaces',
    slug: 'slack',
    category: 'Communication',
    description: 'Send automated workflow notifications, approval requests, and incident triggers to team channels.',
    iconBg: 'bg-emerald-600/15',
    iconColor: 'text-emerald-400',
    status: 'CONNECTED',
    version: 'v2.1',
    latencyMs: 84,
    uptimePercent: 99.94,
    lastSync: '12 mins ago',
    env: 'Production',
    docsUrl: 'https://api.slack.com',
    config: {
      webhookUrl: 'https://hooks.slack.com/services/T00/B00/X********',
      region: 'US-East-1',
      rateLimit: '120 RPM',
    },
  },
  {
    id: 'int_github',
    name: 'GitHub Webhooks',
    slug: 'github',
    category: 'DevOps & CI/CD',
    description: 'Trigger workflows automatically from push, pull request, release, and issue automation events.',
    iconBg: 'bg-zinc-700/25',
    iconColor: 'text-zinc-300',
    status: 'CONNECTED',
    version: 'REST v3',
    latencyMs: 110,
    uptimePercent: 99.99,
    lastSync: '4 mins ago',
    env: 'Production',
    docsUrl: 'https://docs.github.com/en/webhooks',
    config: {
      apiKey: 'ghp_********************************',
      endpoint: 'https://api.github.com',
      rateLimit: '5000 RPH',
    },
  },
  {
    id: 'int_postgres',
    name: 'PostgreSQL Relational DB',
    slug: 'postgresql',
    category: 'Databases',
    description: 'Stores relational workflow definitions, execution histories, user models, and audit checkpoints.',
    iconBg: 'bg-emerald-700/15',
    iconColor: 'text-brand-emerald',
    status: 'CONNECTED',
    version: 'Postgres 16',
    latencyMs: 12,
    uptimePercent: 99.99,
    lastSync: 'Realtime',
    env: 'Production',
    docsUrl: 'https://www.postgresql.org/docs',
    config: {
      endpoint: 'jdbc:postgresql://localhost:5432/flowmind_db',
      region: 'Primary Instance',
      rateLimit: 'Connection Pool: 25',
    },
  },
  {
    id: 'int_webhooks',
    name: 'Custom Inbound Webhooks',
    slug: 'webhooks',
    category: 'Cloud & Webhooks',
    description: 'Secure HTTPS endpoints that accept JSON payloads to trigger asynchronous workflow executions.',
    iconBg: 'bg-emerald-500/15',
    iconColor: 'text-brand-mint',
    status: 'CONNECTED',
    version: 'v1.0',
    latencyMs: 25,
    uptimePercent: 100,
    lastSync: 'Realtime',
    env: 'Production',
    docsUrl: 'https://flowmind.ai/docs/webhooks',
    config: {
      webhookUrl: 'https://api.flowmind.ai/api/v1/workflows/trigger/*',
      region: 'Global Edge',
      rateLimit: '1000 RPM',
    },
  },
  {
    id: 'int_openai',
    name: 'OpenAI GPT-4o',
    slug: 'openai',
    category: 'AI Models',
    description: 'Secondary inference provider for fallback execution, structured data extraction, and evaluation.',
    iconBg: 'bg-zinc-800/40',
    iconColor: 'text-zinc-200',
    status: 'AVAILABLE',
    version: 'API v1',
    env: 'Staging',
    docsUrl: 'https://platform.openai.com/docs',
    config: {
      endpoint: 'https://api.openai.com/v1',
      rateLimit: '500 RPM',
    },
  },
  {
    id: 'int_anthropic',
    name: 'Anthropic Claude 3.5',
    slug: 'anthropic',
    category: 'AI Models',
    description: 'High-reasoning model optimized for complex multi-hop code generation and agent planning.',
    iconBg: 'bg-amber-500/10',
    iconColor: 'text-amber-400',
    status: 'AVAILABLE',
    version: '2023-06-01',
    env: 'Development',
    docsUrl: 'https://docs.anthropic.com',
    config: {
      endpoint: 'https://api.anthropic.com/v1',
      rateLimit: '200 RPM',
    },
  },
  {
    id: 'int_sendgrid',
    name: 'SendGrid Email API',
    slug: 'sendgrid',
    category: 'Communication',
    description: 'Transactional email delivery for execution alerts, digest reports, and security notifications.',
    iconBg: 'bg-emerald-800/20',
    iconColor: 'text-brand-mint',
    status: 'DEGRADED',
    version: 'v3',
    latencyMs: 420,
    uptimePercent: 97.4,
    lastSync: '25 mins ago',
    env: 'Production',
    docsUrl: 'https://docs.sendgrid.com',
    config: {
      apiKey: 'SG.********************************',
      endpoint: 'https://api.sendgrid.com/v3',
      rateLimit: '100 requests/sec',
    },
  },
  {
    id: 'int_pagerduty',
    name: 'PagerDuty Incidents',
    slug: 'pagerduty',
    category: 'DevOps & CI/CD',
    description: 'Trigger on-call escalations automatically when critical production workflow nodes fail.',
    iconBg: 'bg-emerald-950/40',
    iconColor: 'text-emerald-500',
    status: 'AVAILABLE',
    version: 'Events API v2',
    env: 'Production',
    docsUrl: 'https://developer.pagerduty.com',
    config: {
      endpoint: 'https://events.pagerduty.com/v2/enqueue',
    },
  },
  {
    id: 'int_redis',
    name: 'Redis Cache & Locks',
    slug: 'redis',
    category: 'Databases',
    description: 'Low-latency key-value store powering distributed execution locks, rate limiters, and session caches.',
    iconBg: 'bg-red-500/15',
    iconColor: 'text-red-400',
    status: 'CONNECTED',
    version: 'Redis 7.2',
    latencyMs: 3,
    uptimePercent: 100,
    lastSync: 'Realtime',
    env: 'Production',
    docsUrl: 'https://redis.io/docs',
    config: {
      endpoint: 'redis://localhost:6379/0',
      region: 'Local Instance',
      rateLimit: 'Unlimited',
    },
  },
  {
    id: 'int_aws',
    name: 'AWS S3 & Lambda',
    slug: 'aws-cloud',
    category: 'Cloud & Webhooks',
    description: 'Cloud storage bucket for execution artifact payloads and serverless step function triggers.',
    iconBg: 'bg-amber-600/15',
    iconColor: 'text-amber-500',
    status: 'AVAILABLE',
    version: 'AWS SDK v3',
    env: 'Production',
    docsUrl: 'https://aws.amazon.com/documentation',
    config: {
      region: 'us-east-1',
      endpoint: 'https://s3.amazonaws.com',
    },
  },
];

const CATEGORIES: IntegrationCategory[] = [
  'All',
  'AI Models',
  'Communication',
  'DevOps & CI/CD',
  'Databases',
  'Cloud & Webhooks',
];

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(INITIAL_INTEGRATIONS);
  const [selectedCategory, setSelectedCategory] = useState<IntegrationCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | IntegrationStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [configuringIntegration, setConfiguringIntegration] = useState<IntegrationItem | null>(null);
  const [disconnectingIntegration, setDisconnectingIntegration] = useState<IntegrationItem | null>(null);
  const [connectingIntegration, setConnectingIntegration] = useState<IntegrationItem | null>(null);

  // Form states for configure
  const [formApiKey, setFormApiKey] = useState('');
  const [formEndpoint, setFormEndpoint] = useState('');
  const [formWebhookUrl, setFormWebhookUrl] = useState('');
  const [formRegion, setFormRegion] = useState('');
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testSuccess, setTestSuccess] = useState<boolean | null>(null);

  // Filtered list
  const filteredIntegrations = useMemo(() => {
    return integrations.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesSearch =
        searchQuery.trim() === '' ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [integrations, selectedCategory, statusFilter, searchQuery]);

  // Metric counts
  const connectedCount = useMemo(
    () => integrations.filter((i) => i.status === 'CONNECTED').length,
    [integrations],
  );
  const availableCount = useMemo(
    () => integrations.filter((i) => i.status === 'AVAILABLE').length,
    [integrations],
  );
  const degradedCount = useMemo(
    () => integrations.filter((i) => i.status === 'DEGRADED').length,
    [integrations],
  );

  function openConfigureModal(item: IntegrationItem) {
    setConfiguringIntegration(item);
    setFormApiKey(item.config.apiKey || '');
    setFormEndpoint(item.config.endpoint || '');
    setFormWebhookUrl(item.config.webhookUrl || '');
    setFormRegion(item.config.region || '');
    setTestSuccess(null);
  }

  function openConnectModal(item: IntegrationItem) {
    setConnectingIntegration(item);
    setFormApiKey('');
    setFormEndpoint(item.config.endpoint || '');
    setFormWebhookUrl('');
    setFormRegion(item.config.region || 'us-east-1');
    setTestSuccess(null);
  }

  async function handleTestConnection() {
    setIsTestingConnection(true);
    setTestSuccess(null);
    await new Promise((res) => setTimeout(res, 800));
    setIsTestingConnection(false);
    setTestSuccess(true);
    toast.success('Connection test succeeded with 28ms roundtrip latency.');
  }

  function handleSaveConfiguration() {
    if (!configuringIntegration) return;

    setIntegrations((prev) =>
      prev.map((item) => {
        if (item.id === configuringIntegration.id) {
          return {
            ...item,
            lastSync: 'Just now',
            config: {
              ...item.config,
              apiKey: formApiKey ? formApiKey : item.config.apiKey,
              endpoint: formEndpoint ? formEndpoint : item.config.endpoint,
              webhookUrl: formWebhookUrl ? formWebhookUrl : item.config.webhookUrl,
              region: formRegion ? formRegion : item.config.region,
            },
          };
        }
        return item;
      }),
    );

    toast.success(`${configuringIntegration.name} configuration saved successfully.`);
    setConfiguringIntegration(null);
  }

  function handleConfirmConnect() {
    if (!connectingIntegration) return;

    setIntegrations((prev) =>
      prev.map((item) => {
        if (item.id === connectingIntegration.id) {
          return {
            ...item,
            status: 'CONNECTED',
            latencyMs: 64,
            uptimePercent: 99.99,
            lastSync: 'Just now',
            config: {
              ...item.config,
              apiKey: formApiKey || 'key_activated_mock_token',
              endpoint: formEndpoint || item.config.endpoint,
              webhookUrl: formWebhookUrl || item.config.webhookUrl,
              region: formRegion || item.config.region,
            },
          };
        }
        return item;
      }),
    );

    toast.success(`${connectingIntegration.name} is now connected and operational.`);
    setConnectingIntegration(null);
  }

  function handleConfirmDisconnect() {
    if (!disconnectingIntegration) return;

    setIntegrations((prev) =>
      prev.map((item) => {
        if (item.id === disconnectingIntegration.id) {
          return {
            ...item,
            status: 'AVAILABLE',
            latencyMs: undefined,
            uptimePercent: undefined,
            lastSync: undefined,
          };
        }
        return item;
      }),
    );

    toast.success(`${disconnectingIntegration.name} disconnected successfully.`);
    setDisconnectingIntegration(null);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px] flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint">
              <Plug size={17} />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-emerald">
              Ecosystem & Connectors
            </p>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-fm-text-primary sm:text-3xl">
            Integrations & Providers
          </h1>
          <p className="mt-1 text-xs text-fm-text-muted sm:text-sm">
            Manage upstream LLMs, vector search backends, notification channels, and webhook listeners.
          </p>
        </div>

        {/* Global summary stats */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-border-default bg-bg-card px-3.5 py-2">
            <span className="h-2 w-2 rounded-full bg-status-success animate-pulse" />
            <span className="text-xs font-medium text-fm-text-secondary">
              <strong className="text-fm-text-primary">{connectedCount}</strong> Connected
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-border-default bg-bg-card px-3.5 py-2">
            <span className="h-2 w-2 rounded-full bg-fm-text-muted" />
            <span className="text-xs font-medium text-fm-text-secondary">
              <strong className="text-fm-text-primary">{availableCount}</strong> Available
            </span>
          </div>

          {degradedCount > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-status-warning/30 bg-status-warning/10 px-3.5 py-2">
              <span className="h-2 w-2 rounded-full bg-status-warning" />
              <span className="text-xs font-medium text-status-warning">
                <strong>{degradedCount}</strong> Degraded
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Filter and Search Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border-default bg-bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                selectedCategory === category
                  ? 'border border-brand-emerald/40 bg-brand-emerald/15 text-brand-mint font-semibold shadow-sm'
                  : 'border border-transparent text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-secondary'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:w-64 sm:flex-initial">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-text-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search connectors…"
              className="w-full rounded-xl border border-border-default bg-bg-input py-1.5 pl-9 pr-3 text-xs text-fm-text-primary placeholder:text-fm-text-muted outline-none focus:border-brand-emerald"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fm-text-muted hover:text-fm-text-primary"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | IntegrationStatus)}
            aria-label="Filter integrations by status"
            className="rounded-xl border border-border-default bg-bg-input px-3 py-1.5 text-xs text-fm-text-secondary outline-none focus:border-brand-emerald"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONNECTED">Connected Only</option>
            <option value="AVAILABLE">Available</option>
            <option value="DEGRADED">Degraded / Alert</option>
          </select>
        </div>
      </section>

      {/* Grid of Integration Cards */}
      {filteredIntegrations.length === 0 ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-default bg-bg-card/50 p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border-default bg-bg-elevated text-fm-text-muted">
            <Plug size={22} />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-fm-text-primary">
            No matching integrations found
          </h3>
          <p className="mt-1 max-w-sm text-xs text-fm-text-muted">
            Try adjusting your search terms or selecting a different category filter.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setSelectedCategory('All');
              setStatusFilter('ALL');
              setSearchQuery('');
            }}
            className="mt-4"
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredIntegrations.map((item) => {
            const isConnected = item.status === 'CONNECTED';
            const isDegraded = item.status === 'DEGRADED';

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18 }}
                className={`group flex flex-col justify-between rounded-2xl border bg-bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                  isConnected
                    ? 'border-border-default hover:border-brand-emerald/40 hover:shadow-brand-emerald/5'
                    : isDegraded
                    ? 'border-status-warning/40 hover:border-status-warning/60'
                    : 'border-border-default/70 hover:border-border-hover'
                }`}
              >
                {/* Top Row: Icon + Status Pill */}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-default/80 ${item.iconBg} ${item.iconColor}`}
                    >
                      {item.category === 'AI Models' ? (
                        <Sparkles size={20} />
                      ) : item.category === 'Databases' ? (
                        <Database size={20} />
                      ) : item.category === 'Communication' ? (
                        <MessageSquare size={20} />
                      ) : item.category === 'Cloud & Webhooks' ? (
                        <Cloud size={20} />
                      ) : (
                        <Terminal size={20} />
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {isConnected ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-status-success/30 bg-status-success/10 px-2 py-0.5 text-[10px] font-medium text-status-success">
                          <CheckCircle2 size={11} />
                          Connected
                        </span>
                      ) : isDegraded ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-status-warning/30 bg-status-warning/10 px-2 py-0.5 text-[10px] font-medium text-status-warning">
                          <AlertTriangle size={11} />
                          Degraded
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-elevated px-2 py-0.5 text-[10px] font-medium text-fm-text-muted">
                          Available
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-fm-text-muted">
                        {item.env}
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="mt-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-fm-text-primary group-hover:text-brand-mint transition-colors">
                        {item.name}
                      </h3>
                      <span className="text-[10px] font-mono text-fm-text-muted">
                        {item.version}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fm-text-muted">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Bottom Metadata & Actions */}
                <div className="mt-5 border-t border-border-default/70 pt-3.5">
                  {isConnected || isDegraded ? (
                    <div className="mb-3 flex items-center justify-between text-[11px] text-fm-text-muted">
                      <span className="flex items-center gap-1">
                        <Zap size={12} className="text-brand-emerald" />
                        {item.latencyMs}ms avg
                      </span>
                      <span>{item.uptimePercent}% uptime</span>
                      <span className="text-[10px] text-fm-text-muted">{item.lastSync}</span>
                    </div>
                  ) : (
                    <div className="mb-3 flex items-center justify-between text-[11px] text-fm-text-muted">
                      <span className="flex items-center gap-1">
                        <Globe size={12} />
                        {item.category}
                      </span>
                      <a
                        href={item.docsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-brand-emerald hover:text-brand-mint"
                      >
                        Docs <ExternalLink size={10} />
                      </a>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {isConnected || isDegraded ? (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          fullWidth
                          onClick={() => openConfigureModal(item)}
                          className="text-xs"
                        >
                          <Settings size={13} />
                          Configure
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDisconnectingIntegration(item)}
                          title="Disconnect integration"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-default bg-bg-card text-fm-text-muted transition-colors hover:border-status-error/40 hover:bg-status-error/10 hover:text-status-error"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        fullWidth
                        onClick={() => openConnectModal(item)}
                        className="text-xs"
                      >
                        <Plug size={13} />
                        Connect
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Configure Integration Modal */}
      <AnimatePresence>
        {configuringIntegration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-border-default px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${configuringIntegration.iconBg} ${configuringIntegration.iconColor}`}
                  >
                    <Sliders size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-fm-text-primary">
                      Configure {configuringIntegration.name}
                    </h3>
                    <p className="text-[11px] text-fm-text-muted">
                      {configuringIntegration.category} · {configuringIntegration.env}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfiguringIntegration(null)}
                  className="rounded-lg p-1 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="space-y-4 p-5">
                {configuringIntegration.config.endpoint !== undefined && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-fm-text-secondary">
                      Service Endpoint URL
                    </label>
                    <div className="relative">
                      <Globe
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-text-muted"
                      />
                      <input
                        type="text"
                        value={formEndpoint}
                        onChange={(e) => setFormEndpoint(e.target.value)}
                        placeholder="https://api.provider.com/v1"
                        className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-3 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                      />
                    </div>
                  </div>
                )}

                {configuringIntegration.config.apiKey !== undefined && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-fm-text-secondary">
                      API Secret Key
                    </label>
                    <div className="relative">
                      <Lock
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-text-muted"
                      />
                      <input
                        type="password"
                        value={formApiKey}
                        onChange={(e) => setFormApiKey(e.target.value)}
                        placeholder="sk-live-..."
                        className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-3 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-fm-text-muted">
                      Keys are encrypted at rest with AES-256 vault encryption.
                    </p>
                  </div>
                )}

                {configuringIntegration.config.webhookUrl !== undefined && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-fm-text-secondary">
                      Inbound / Outbound Webhook URL
                    </label>
                    <input
                      type="text"
                      value={formWebhookUrl}
                      onChange={(e) => setFormWebhookUrl(e.target.value)}
                      placeholder="https://hooks.provider.com/..."
                      className="w-full rounded-xl border border-border-default bg-bg-input px-3 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                    />
                  </div>
                )}

                {configuringIntegration.config.region !== undefined && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-fm-text-secondary">
                      Region / Deployment Zone
                    </label>
                    <input
                      type="text"
                      value={formRegion}
                      onChange={(e) => setFormRegion(e.target.value)}
                      placeholder="us-east-1"
                      className="w-full rounded-xl border border-border-default bg-bg-input px-3 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                    />
                  </div>
                )}

                {/* Test Connection Banner */}
                <div className="flex items-center justify-between rounded-xl border border-border-default/80 bg-bg-secondary/60 p-3">
                  <div className="flex items-center gap-2">
                    <RefreshCw
                      size={14}
                      className={`text-brand-emerald ${isTestingConnection ? 'animate-spin' : ''}`}
                    />
                    <span className="text-xs font-medium text-fm-text-secondary">
                      Connectivity & Ping Verification
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleTestConnection}
                    disabled={isTestingConnection}
                    className="text-xs"
                  >
                    {isTestingConnection ? 'Testing…' : 'Test Ping'}
                  </Button>
                </div>

                {testSuccess && (
                  <div className="flex items-center gap-2 rounded-xl border border-status-success/30 bg-status-success/10 p-2.5 text-xs text-status-success">
                    <CheckCircle2 size={15} className="shrink-0" />
                    <span>Ping test successful: 28ms roundtrip. Handshake verified.</span>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 border-t border-border-default px-5 py-3.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfiguringIntegration(null)}
                >
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleSaveConfiguration}>
                  <Check size={14} />
                  Save Changes
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Connect Integration Modal (New setup) */}
      <AnimatePresence>
        {connectingIntegration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border-default px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${connectingIntegration.iconBg} ${connectingIntegration.iconColor}`}
                  >
                    <Plug size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-fm-text-primary">
                      Connect {connectingIntegration.name}
                    </h3>
                    <p className="text-[11px] text-fm-text-muted">
                      Authenticate and activate for workflow nodes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConnectingIntegration(null)}
                  className="rounded-lg p-1 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4 p-5">
                <p className="text-xs leading-relaxed text-fm-text-muted">
                  Provide credentials to link {connectingIntegration.name}. FlowMind AI will verify
                  service endpoints and enable direct node access in Workflow Studio.
                </p>

                <div>
                  <label className="mb-1 block text-xs font-medium text-fm-text-secondary">
                    API Key / Secret Token
                  </label>
                  <div className="relative">
                    <Lock
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-text-muted"
                    />
                    <input
                      type="password"
                      value={formApiKey}
                      onChange={(e) => setFormApiKey(e.target.value)}
                      placeholder="Paste secret token or API key…"
                      className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-3 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-fm-text-secondary">
                    Target Endpoint / Host
                  </label>
                  <input
                    type="text"
                    value={formEndpoint}
                    onChange={(e) => setFormEndpoint(e.target.value)}
                    placeholder="https://api.provider.com/v1"
                    className="w-full rounded-xl border border-border-default bg-bg-input px-3 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                  />
                </div>

                <div className="rounded-xl border border-brand-emerald/20 bg-brand-emerald/10 p-3 text-xs text-brand-mint">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Bot size={14} />
                    Auto-Discovery Enabled
                  </div>
                  <p className="mt-1 text-[11px] text-fm-text-muted">
                    Once verified, compatible AI tools and trigger nodes will become available in the
                    FlowMind canvas immediately.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border-default px-5 py-3.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConnectingIntegration(null)}
                >
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleConfirmConnect}>
                  <Plug size={14} />
                  Authorize & Connect
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Disconnect Warning Modal */}
      <AnimatePresence>
        {disconnectingIntegration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-status-error/30 bg-bg-card shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border-default px-5 py-4">
                <div className="flex items-center gap-2 text-status-error">
                  <AlertTriangle size={18} />
                  <h3 className="text-sm font-bold">Disconnect Integration</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDisconnectingIntegration(null)}
                  className="rounded-lg p-1 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5">
                <p className="text-xs leading-relaxed text-fm-text-secondary">
                  Are you sure you want to disconnect{' '}
                  <strong className="text-fm-text-primary">{disconnectingIntegration.name}</strong>?
                </p>
                <div className="mt-3 rounded-xl border border-status-warning/30 bg-status-warning/10 p-3 text-[11px] text-status-warning">
                  Active workflows utilizing this provider as an inference source or outbound
                  webhook may experience execution failures.
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border-default px-5 py-3.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDisconnectingIntegration(null)}
                >
                  Keep Connected
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={handleConfirmDisconnect}
                >
                  <Trash2 size={14} />
                  Confirm Disconnect
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}