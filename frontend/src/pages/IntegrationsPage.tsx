import { useMemo, useState } from 'react';
import {
  Cloud,
  Database,
  ExternalLink,
  MessageSquare,
  Plug,
  Search,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import Button from '@/components/common/Button';
import '@/styles/integrations.css';

type IntegrationCategory =
  | 'All'
  | 'AI Models'
  | 'Communication'
  | 'DevOps & CI/CD'
  | 'Databases'
  | 'Cloud & Webhooks';

interface ProviderCatalogItem {
  id: string;
  name: string;
  category: Exclude<IntegrationCategory, 'All'>;
  docsUrl: string;
}

const PROVIDER_CATALOG: ProviderCatalogItem[] = [
  { id: 'gemini', name: 'Google Gemini', category: 'AI Models', docsUrl: 'https://ai.google.dev' },
  { id: 'chroma', name: 'ChromaDB', category: 'Databases', docsUrl: 'https://docs.trychroma.com' },
  { id: 'slack', name: 'Slack', category: 'Communication', docsUrl: 'https://api.slack.com' },
  { id: 'github', name: 'GitHub', category: 'DevOps & CI/CD', docsUrl: 'https://docs.github.com' },
  { id: 'postgresql', name: 'PostgreSQL', category: 'Databases', docsUrl: 'https://www.postgresql.org/docs' },
  { id: 'openai', name: 'OpenAI', category: 'AI Models', docsUrl: 'https://platform.openai.com/docs' },
  { id: 'anthropic', name: 'Anthropic', category: 'AI Models', docsUrl: 'https://docs.anthropic.com' },
  { id: 'sendgrid', name: 'SendGrid', category: 'Communication', docsUrl: 'https://docs.sendgrid.com' },
  { id: 'pagerduty', name: 'PagerDuty', category: 'DevOps & CI/CD', docsUrl: 'https://developer.pagerduty.com' },
  { id: 'redis', name: 'Redis', category: 'Databases', docsUrl: 'https://redis.io/docs' },
  { id: 'aws', name: 'AWS', category: 'Cloud & Webhooks', docsUrl: 'https://docs.aws.amazon.com' },
];

const CATEGORIES: IntegrationCategory[] = [
  'All',
  'AI Models',
  'Communication',
  'DevOps & CI/CD',
  'Databases',
  'Cloud & Webhooks',
];

function categoryIcon(category: ProviderCatalogItem['category']) {
  if (category === 'AI Models') return <Sparkles size={20} />;
  if (category === 'Databases') return <Database size={20} />;
  if (category === 'Communication') return <MessageSquare size={20} />;
  if (category === 'Cloud & Webhooks') return <Cloud size={20} />;
  return <Terminal size={20} />;
}

export default function IntegrationsPage() {
  const [selectedCategory, setSelectedCategory] = useState<IntegrationCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProviders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return PROVIDER_CATALOG.filter((provider) => {
      const matchesCategory =
        selectedCategory === 'All' || provider.category === selectedCategory;
      const matchesSearch =
        !query ||
        provider.name.toLowerCase().includes(query) ||
        provider.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="fm-integrations-page mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px] flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="fm-integrations-header flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="fm-integrations-mark flex h-8 w-8 items-center justify-center rounded-lg border border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint">
              <Plug size={17} />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-emerald">
              Provider directory
            </p>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-fm-text-primary sm:text-3xl">
            Integrations
          </h1>
          <p className="mt-1 text-xs text-fm-text-muted sm:text-sm">
            Explore the external services and technologies supported by FlowMind AI.
          </p>
        </div>
      </header>

      <div
        role="status"
        className="fm-integrations-notice rounded-xl border border-status-warning/30 bg-status-warning/10 p-4 text-sm text-status-warning"
      >
        This directory provides provider information and official documentation. Application-level
        connection management and provider-specific workflow actions are not currently available.
      </div>

      <section className="fm-integrations-toolbar flex flex-col gap-3 rounded-2xl border border-border-default bg-bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="fm-integrations-categories flex flex-wrap items-center gap-1.5 overflow-x-auto">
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

        <div className="fm-integrations-search relative min-w-[200px] flex-1 sm:w-64 sm:flex-initial">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-text-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search providers…"
            className="w-full rounded-xl border border-border-default bg-bg-input py-1.5 pl-9 pr-9 text-xs text-fm-text-primary placeholder:text-fm-text-muted outline-none focus:border-brand-emerald"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear provider search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fm-text-muted hover:text-fm-text-primary"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </section>

      {filteredProviders.length === 0 ? (
        <div className="fm-integrations-empty flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-default bg-bg-card/50 p-8 text-center">
          <h2 className="text-sm font-semibold text-fm-text-primary">No providers found</h2>
          <p className="mt-1 max-w-sm text-xs text-fm-text-muted">
            Try another search or category.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-4"
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="fm-integrations-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProviders.map((provider) => (
            <article
              key={provider.id}
              className="fm-integrations-card flex flex-col justify-between rounded-2xl border border-border-default bg-bg-card p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="fm-integrations-provider-icon flex h-11 w-11 items-center justify-center rounded-xl border border-border-default/80 bg-bg-elevated text-fm-text-muted">
                    {categoryIcon(provider.category)}
                  </span>
                  <span className="fm-integrations-availability rounded-full border border-border-default bg-bg-elevated px-2 py-0.5 text-[10px] font-medium text-fm-text-muted">
                    Not connected here
                  </span>
                </div>
                <h2 className="mt-3.5 text-sm font-bold text-fm-text-primary">{provider.name}</h2>
                <p className="mt-1 text-xs leading-relaxed text-fm-text-muted">
                  {provider.category} provider. Connection status is not available in this application.
                </p>
              </div>
              <div className="mt-5 border-t border-border-default/70 pt-3.5">
                <a
                  href={provider.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-brand-emerald hover:text-brand-mint"
                >
                  Provider documentation <ExternalLink size={12} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
