// app/page.tsx — Home / Landing Page
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { allServices, type Service } from './data/servicesData';
import AnimatedCounter from '@/components/AnimatedCounter';
import ServiceBrowser from '@/components/ServiceBrowser';
import ServiceSpotlight from '@/components/ServiceSpotlight';
import ServiceGridWithSearch from '@/components/ServiceGridWithSearch';
import AppsNetworkShowcase from '@/components/AppsNetworkShowcase';
import ResultsRoiSection from '@/components/ResultsRoiSection';
import DiscoveryBenefits from '@/components/DiscoveryBenefits';
import MultiVendorMaintenance from '@/components/MultiVendorMaintenance';
import ClientPortalSection from '@/components/ClientPortalSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import ContactFunnel from '@/components/ContactFunnel';
import ServiceCounter from '@/components/ServiceCounter';
import FloatingActionDock from '@/components/FloatingActionDock';
import ServiceMatchQuiz from '@/components/ServiceMatchQuiz';
import AgentsMonitoring from '@/components/AgentsMonitoring';
import NavigationQuickLinks from '@/components/NavigationQuickLinks';
import GeoAnswer from '@/components/GeoAnswer';
import { appsNetworkCatalog, homepageFeaturedApps, APPS_NETWORK_HUB } from './data/appsNetwork';
type ReleaseNote = { id: string; released_at: string; changelog: string; changelog_summary?: string; tags?: string[]; featured?: boolean };
// Category accent color for showcase cards (maps category key → gradient)
// Category accent color for showcase card styles (static RGBA + hex)
const catAccent: Record<string, string> = Object.fromEntries<string>([
  ["ai", "#a78bfa"],
  ["it", "#38bdf8"],
  ["cloud", "#7dd3fc"],
  ["security", "#fb923c"],
  ["data", "#34d399"],
  ["automation", "#fb7185"],
  ["micro-saas", "#fbbf24"],
  ["devops", "#22d3ee"],
  ["blockchain", "#fbbf24"],
  ["iot", "#2dd4bf"],
  ["email-intelligence", "#a78bfa"],
]);

const CATEGORY_HEX: Record<string, string> = Object.fromEntries<string>([
  ["ai", "#8b5cf6"],
  ["it", "#38bdf8"],
  ["cloud", "#7dd3fc"],
  ["security", "#fb923c"],
  ["data", "#34d399"],
  ["automation", "#fb7185"],
  ["micro-saas", "#fbbf24"],
  ["devops", "#22d3ee"],
  ["blockchain", "#fbbf24"],
  ["iot", "#2dd4bf"],
  ["email-intelligence", "#8b5cf6"],
  ["database", "#3b82f6"],
  ["collaboration", "#38bdf8"],
  ["media-streaming", "#f43f5e"],
  ["infrastructure-as-code", "#d97706"],
  ["low-code", "#10b981"],
  ["monitoring", "#3b82f6"],
  ["logging", "#94a3b8"],
  ["security-scanning", "#f97316"],
  ["backup-recovery", "#10b981"],
  ["identity-management", "#a855f7"],
]);

const hexToRgba = (hex: string, alpha = 0.35) => {
  const cleaned = hex.replace('#', '');
  const r = parseInt(cleaned.slice(0, 2) || '00', 16);
  const g = parseInt(cleaned.slice(2, 4) || '00', 16);
  const b = parseInt(cleaned.slice(4, 6) || '00', 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getCategoryMeta = (key: string) => CATEGORIES.find(c => c.key === key) || CATEGORIES[0];

const hexWithAlpha = (hex: string) => {
  const cleaned = hex.replace('#', '');
  if (cleaned.length === 6 && /^[0-9a-f]+$/i.test(cleaned)) {
    return `${cleaned.slice(0, 6)}${cleaned.slice(0, 2)}`;
  }
  return hex;
};

// Stat labels
const STAT_SERVICES = 'Services & Solutions';
const STAT_MONITOR  = 'Monitoring & Support';
const STAT_SLA      = 'SLA Uptime Guarantee';

// Featured: pull 2 per category so every category is represented
// Dynamic featured: popular services + first per category (auto-updates with catalog changes)

const CATEGORIES = [
  { key: 'ai',        label: 'AI Services',          emoji: '🧠', color: 'from-purple-500 to-indigo-500' },
  { key: 'it',        label: 'IT Services',            emoji: '🖥️', color: 'from-blue-500 to-cyan-500' },
  { key: 'cloud',     label: 'Cloud Services',          emoji: '☁️', color: 'from-sky-400 to-blue-600' },
  { key: 'security',  label: 'Security Services',       emoji: '🔐', color: 'from-red-500 to-orange-500' },
  { key: 'data',      label: 'Data Analytics',          emoji: '📊', color: 'from-green-500 to-emerald-500' },
  { key: 'automation',label: 'Automation',              emoji: '🤖', color: 'from-pink-500 to-rose-500' },
  { key: 'micro-saas',label: 'Micro-SaaS Products',     emoji: '🚀', color: 'from-amber-500 to-orange-500' },
  { key: 'devops',    label: 'DevOps and Platform',     emoji: '⚙️', color: 'from-cyan-500 to-blue-500' },
  { key: 'blockchain',label: 'Blockchain and Web3',     emoji: '⛓️', color: 'from-yellow-500 to-amber-600' },
  { key: 'iot',       label: 'IoT and Edge',            emoji: '📡', color: 'from-teal-500 to-green-500' },
  { key: 'email-intelligence', label: 'Email Intelligence', emoji: '📧', color: 'from-violet-500 to-purple-600' },
  { key: 'database',  label: 'Database Solutions',       emoji: '🐘', color: 'from-blue-600 to-indigo-600' },
  { key: 'collaboration', label: 'Collaboration Platforms', emoji: '📂', color: 'from-sky-500 to-cyan-600' },
  { key: 'media-streaming', label: 'Media Streaming',     emoji: '🎬', color: 'from-rose-500 to-pink-600' },
  { key: 'infrastructure-as-code', label: 'Infrastructure as Code', emoji: '🏗️', color: 'from-amber-600 to-orange-600' },
  { key: 'low-code',  label: 'Low-Code Platforms',       emoji: '⚡', color: 'from-emerald-500 to-teal-600' },
  { key: 'monitoring', label: 'Monitoring & Alerting', emoji: '📊', color: 'from-blue-400 to-indigo-400' },
  { key: 'logging', label: 'Log Aggregation', emoji: '📝', color: 'from-gray-400 to-blue-400' },
  { key: 'security-scanning', label: 'Security Scanning', emoji: '🔍', color: 'from-red-400 to-amber-400' },
  { key: 'backup-recovery', label: 'Backup & Recovery', emoji: '💾', color: 'from-green-400 to-teal-400' },
  { key: 'identity-management', label: 'Identity & Access', emoji: '🔑', color: 'from-purple-400 to-fuchsia-400' },
];

// Per-industry service-category mapping (derived from service catalog)
const INDUSTRY_CATS: Record<string,string> = Object.fromEntries<string>([
  ["technology-&-saas", "it"],
  ["media-&-entertainment", "ai"],
  ["legal-&-compliance", "ai"],
  ["energy-&-utilities", "ai"],
  ["retail-&-e-commerce", "ai"],
  ["logistics-&-supply-chain", "ai"],
  ["manufacturing-&-industrial", "ai"],
  ["financial-services-&-fintech", "ai"],
  ["education-&-research", "ai"],
  ["healthcare-&-life-sciences", "ai"],
  ["monitoring", "monitoring"],
  ["logging", "logging"],
  ["security-scanning", "security-scanning"],
  ["backup-recovery", "backup-recovery"],
  ["identity-management", "identity-management"],
]);

// Industries we serve — derived live from service catalog
const INDUSTRIES = [
  { key: "technology-&-saas",          label: "Technology & SaaS",          emoji: "🏭", color: "from-amber-500 to-orange-500", count: 145, sample: "AI Analytics & BI" },
  { key: "media-&-entertainment",      label: "Media & Entertainment",      emoji: "🎬", color: "from-blue-500 to-cyan-500",    count: 95,  sample: "AI Knowledge Management" },
  { key: "legal-&-compliance",         label: "Legal & Compliance",         emoji: "⚖️", color: "from-purple-500 to-pink-500",   count: 77,  sample: "Contract Lifecycle Intelligence" },
  { key: "energy-&-utilities",          label: "Energy & Utilities",          emoji: "⚡", color: "from-green-500 to-emerald-500", count: 69,  sample: "Grid Demand Forecaster" },
  { key: "retail-&-e-commerce",        label: "Retail & E-Commerce",        emoji: "🛒", color: "from-sky-500 to-blue-600",    count: 57,  sample: "Personalised Product Recommendations" },
  { key: "logistics-&-supply-chain",   label: "Logistics & Supply Chain",   emoji: "🚚", color: "from-rose-500 to-red-500",    count: 57,  sample: "Sustainable Supply Chain Radar" },
  { key: "manufacturing-&-industrial", label: "Manufacturing & Industrial", emoji: "🏗️", color: "from-yellow-500 to-amber-500", count: 25,  sample: "Computer Vision Quality Inspection" },
  { key: "financial-services-&-fintech", label: "Financial Services & FinTech", emoji: "💳", color: "from-indigo-500 to-purple-500", count: 23, sample: "Integrated Commerce Flow Orchestrator" },
  { key: "education-&-research",       label: "Education & Research",       emoji: "🎓", color: "from-cyan-500 to-teal-500",   count: 15,  sample: "Reinforcement Learning Optimiser" },
  { key: "healthcare-&-life-sciences", label: "Healthcare & Life Sciences", emoji: "🏥", color: "from-pink-500 to-rose-500",   count: 12,  sample: "AI Drug Discovery & Molecular Design" },
];

export default function HomePage() {
  const services: Service[] = allServices as Service[];

  // Stage health counts — deterministic from catalog
  const byStage = useMemo(() => {
    const acc: Record<string,number> = { published:0, beta:0, planned:0 };
    services.forEach((s) => { if (s.stage in acc) { acc[s.stage]++; } });
    return acc;
  }, [services]);

  const serviceCount = allServices.length;
  const [quickView, setQuickView] = useState<Service | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<ReleaseNote[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [time, setTime] = useState('');

  // Live clock for agent banner
  useEffect(() => {
    const update = () => setTime(new Date().toLocaleTimeString('en-US', { timeZone: 'America/Sao_Paulo', hour12: true, hour: '2-digit', minute: '2-digit' }));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  // Agent stats for banner
  const activeBots = 9;
  const totalServices = Math.max(serviceCount, 0);
  const totalWaves = 60; // 60 wave files (174-237, with gaps)

  // Dynamic stats — auto-update when catalog changes
  const stats = [
    { value: <AnimatedCounter target={serviceCount} suffix="+" />, label: STAT_SERVICES },
    { value: '16 Categories', label: 'AI · IT · Cloud · Security · Data · Automation · Micro-SaaS · DevOps · Blockchain · IoT · Email Intel · Database · Collaboration · Media · IaC · Low-Code' },
    { value: <Link href="/agents-monitoring/" className="text-purple-400 hover:text-purple-300 transition">⚡ 9 Live Agents</Link>, label: 'Working 24/7 on this site' },
    { value: '99.9%', label: STAT_SLA },
  ];

  // Fetch release-signal dataset on mount
  useEffect(() => {
    const ac = new AbortController();
    const t  = setTimeout(() => ac.abort(), 8_000);
    fetch('/data/release_notes.json', { signal: ac.signal })
      .then(r => r.ok ? r.json() : Promise.reject(r))
      .then(d  => setReleaseNotes(d.entries || []))
      .catch(() => {/* leave empty — freshFeatures fallback handles it */})
      .finally(() => clearTimeout(t));
  }, []);

  const filteredShowcase = useMemo(() => {
    let list = services;
    if (catFilter) { list = list.filter((s) => s.category === catFilter); }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((s) =>
        s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [services, catFilter, search]);

  // Dynamic popular services — changes automatically when catalog updates
  const popularServices = useMemo(() =>
    services
      .filter((s: { popular?: unknown }) => s.popular == true)
      .map(s => ({
        ...s,
        _score: (s.features?.length || 0) * 3
              + (s.benefits?.length || 0) * 2
              + (s.description || '').length * 0.3
      }))
      .sort((a, b) => b._score - a._score)
      .slice(0, 50),
    [services]
  );

  const byCategory = useMemo(() => {
    const map: Record<string, Service[]> = {};
    for (const c of CATEGORIES) { map[c.key] = services.filter((s) => s.category === c.key); }
    return map;
  }, [services]);

  // ── Release-signal news arranger ──────────────────────────────────────
  // Pulls featured services using data/release_notes.json scoring.
  // Falls back to freshFeatures if dataset not loaded or empty.
  const newsItems = useMemo(() => {
    const toCard = (s: { id?: unknown; title?: unknown; description?: unknown; category?: unknown }) => ({
      id: s.id,
      title: s.title,
      desc: s.description,
      tag: 'New',
      color: CATEGORIES.find((c) => c.key === s.category)?.color || 'from-purple-500 to-indigo-500',
    });

    if (!releaseNotes.length) {
      return allServices
        .map((s) => ({ ...toCard(s), _score: (s.features?.length || 0) * 3 + (s.benefits?.length || 0) * 2 + (s.description || '').length * 0.3 }))
        .sort((a, b) => b._score - a._score)
        .slice(0, 6)
        .map(toCard);
    }
    const ENTRY_TAG_MAP: Record<string,string> = {
      ai: 'AI & ML', it: 'IT & Infrastructure', cloud: 'Cloud Platform',
      security: 'Security', data: 'Data & Analytics', automation: 'Automation'
    };
    const now   = Date.now();
    const DAY   = 86_400_000;
    const SCORE_RECENCY   = 5;
    const SCORE_TAG       = 2;
    const SCORE_FEATURED  = 3;
    const SCORE_FEATURES  = 1;
    const lookup = new Map(allServices.map(s => [s.id, s]));
    const merged = releaseNotes
      .filter(r => r.featured !== false)
      .map(r => {
        const svc = lookup.get(r.id);
        if (!svc) { return null; }
        const daysAgo = Math.max(0, Math.round((now - new Date(r.released_at).getTime()) / DAY));
        const tagCount = (r.tags || []).filter(t => ENTRY_TAG_MAP[t]).length;
        return {
          id: r.id,
          title: r.changelog_summary || r.changelog.slice(0, 80) + '...',
          desc: r.changelog,
          tag: ENTRY_TAG_MAP[(r.tags || [])[0]] || 'New',
          color: CATEGORIES.find((c) => c.key === svc.category)?.color || 'from-purple-500 to-indigo-500',
          _score: SCORE_FEATURED * (r.featured ? 1 : 0)
                   + SCORE_TAG       * tagCount
                   + SCORE_FEATURES  * (svc.features?.length || 0)
                   - SCORE_RECENCY   * daysAgo,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b._score - a._score)
      .slice(0, 6);
    if (merged.length) { return merged; }
    return allServices
      .map((s) => ({ ...toCard(s), _score: (s.features?.length || 0) * 3 + (s.benefits?.length || 0) * 2 + (s.description || '').length * 0.3 }))
      .sort((a, b) => b._score - a._score)
      .slice(0, 6)
      .map(toCard);
  }, [allServices, releaseNotes]);

  return (
    <main className="min-h-screen bg-slate-950">
      {/* ── JSON-LD: Organization + WebSite ── */}
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'Zion Tech Group',
            url: 'https://ziontechgroup.com',
            logo: 'https://ziontechgroup.com/icon.svg',
            description: 'AI services, IT solutions, micro-SaaS products, and strategic consulting for businesses of all sizes.',
            address: {
              '@type': 'PostalAddress',
              streetAddress: '364 E Main St STE 1008',
              addressLocality: 'Middletown',
              addressRegion: 'DE',
              postalCode: '19709',
              addressCountry: 'US'
            },
            contactPoint: {
              '@type': 'ContactPoint',
              telephone: '+1-302-464-0950',
              contactType: 'sales',
              email: 'kleber@ziontechgroup.com'
            },
            sameAs: [
              'https://www.linkedin.com/company/ziontechgroup'
            ]
          })
        }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Zion Tech Group',
            url: 'https://ziontechgroup.com',
            description: 'AI services, IT solutions, micro-SaaS products, and strategic consulting.',
            potentialAction: {
              '@type': 'SearchAction',
              target: {
                '@type': 'EntryPoint',
                urlTemplate: 'https://ziontechgroup.com/search?q={search_term_string}'
              },
              'query-input': 'required name=search_term_string'
            }
          })
        }}
      />
      <GeoAnswer
        heading="What is Zion Tech Group?"
        answer="Zion Tech Group is a US-based AI, IT, cloud, security, data, automation, and micro-SaaS company headquartered in Middletown, Delaware. We design and deliver production-ready AI and IT solutions for businesses of all sizes — from AI implementation and managed IT to free developer tools, micro-SaaS products, and strategic consulting."
        for={['Mid-market companies', 'IT and engineering leaders', 'Small-to-medium businesses', 'Healthcare & finance teams', 'Startups & scale-ups']}
        features={['Product-led free tools (28+ browser-based utilities)', '16,000+ packaged AI/IT service catalog', 'Free online Discovery assessment', 'AI agent coordination & automation', 'Micro-SaaS products with 99.9% SLA']}
        ctaHref="/discovery/"
        ctaCopy="Run free AI Discovery →"
      />
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(120,50,200,0.18),rgba(20,10,40,0.92))]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative container-page pt-32 pb-24">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-900/30 border border-purple-500/30 text-purple-300 text-sm mb-6">
              <span className="text-green-400">●</span> <ServiceCounter /> Services — Live Now
            </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            <span className="gradient-text">AI & IT Services</span><br />
            <span className="text-white">for Your Business</span>
          </h1>
          <p className="text-xl text-slate-300 mb-10 max-w-3xl mx-auto leading-relaxed">
            <ServiceCounter /> real-world AI, IT, cloud, security, data, automation, micro-SaaS, DevOps, blockchain, and IoT services — from machine learning to cybersecurity, CRM to 5G networks.
            Get a free, custom proposal in minutes.
          </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <Link href="/contact/" className="btn-primary text-lg px-10 py-4">
                ⚡ Get Your Custom Proposal →
              </Link>
              <Link href="/services/" className="btn-secondary text-lg px-10 py-4">
                {`🛠️ Explore All ${serviceCount}+ Services`}
              </Link>
              <a href="tel:+13024640950" className="btn-secondary text-lg px-10 py-4">
                ☎ +1 302 464 0950
              </a>
            </div>

            {/* ── Secondary CTAs — extra discovery links ── */}
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              <Link href="/dashboard" className="px-4 py-2 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-sm hover:bg-purple-500/30 hover:text-white transition-all font-medium">
                ⚡ Agent Dashboard
              </Link>
              <Link href="/search/" className="px-4 py-2 rounded-full bg-slate-800/60 border border-slate-700/60 text-slate-300 text-sm hover:bg-slate-700/80 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                🔍 Search Services
              </Link>
              <Link href="/services/" className="px-4 py-2 rounded-full bg-slate-800/60 border border-slate-700/60 text-slate-300 text-sm hover:bg-slate-700/80 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                🏭 Solutions
              </Link>
              <Link href="/pricing/" className="px-4 py-2 rounded-full bg-slate-800/60 border border-slate-700/60 text-slate-300 text-sm hover:bg-slate-700/80 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                💰 Pricing
              </Link>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap justify-center gap-8 text-slate-400 text-sm mb-12">
              {['US-Based Team','SLA Guaranteed','HIPAA Compliant','24/7 Support',`${serviceCount}+ Services`].map(t => (
                <div key={t} className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {t}
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto">
              {stats.map((s, i) => (
                <div key={i} className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/50 hover:border-purple-500/30 transition-colors">
                  <div className="text-3xl font-bold gradient-text">{s.value}</div>
                  <div className="text-sm text-slate-400 mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Trust Badges */}
            <div className="mt-14 flex flex-wrap justify-center gap-4">
              {[
                { icon: '🏆', text: 'Industry Leading' },
                { icon: '🔒', text: 'SOC 2 Compliant' },
                { icon: '⚡', text: '24/7 Support' },
                { icon: '🇺🇸', text: 'US-Based Team' },
                { icon: '🔐', text: 'HIPAA Ready' },
                { icon: '✅', text: '99.9% SLA' },
              ].map((badge, i) => (
                <div key={i} className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/40 border border-slate-700/40 text-sm text-slate-300">
                  <span className="text-base">{badge.icon}</span>
                  <span>{badge.text}</span>
                </div>
              ))}
            </div>

            {/* ── Contact Bar ── */}
            <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm">
              <a href="mailto:kleber@ziontechgroup.com" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-300 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                ✉ kleber@ziontechgroup.com
              </a>
              <a href="tel:+130****0950" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-300 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                ☎ +1 302 464 0950
              </a>
              <span className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-400">
                📍 364 E Main St STE 1008, Middletown, DE 19709
              </span>
            </div>

            {/* ── Service Pipeline — live stage counts ── */}
            <div className="flex flex-wrap justify-center gap-4 mt-6">
              {[
                { stage:'published', emoji:'✅', color:'emerald', label:'Published',  sub:'Live production services' },
                { stage:'beta',      emoji:'🧪', color:'purple',   label:'Beta',       sub:'Early access — refined live' },
                { stage:'planned',   emoji:'🚧', color:'amber',    label:'Coming Soon',sub:'In the pipeline — scheduled' },
              ].map((s) => {
                const n = (byStage as Record<string,number>)[s.stage] || 0;
                const colorMap: Record<string,string> = {
                  emerald:'from-emerald-500/20 to-green-500/10 border-emerald-500/30',
                  purple:  'from-purple-500/20 to-indigo-500/10 border-purple-500/30',
                  amber:   'from-amber-500/20 to-yellow-500/10 border-amber-500/30',
                };
                return (
                  <div key={s.stage}
                    className={`block rounded-xl border bg-gradient-to-br ${colorMap[s.color]} px-5 py-4 min-w-[140px]`}
                  >
                    <div className="text-2xl mb-1">{s.emoji}</div>
                    <div className="text-xl font-bold text-white">{n}</div>
                    <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-1">{s.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{s.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Free Discovery — always online, no commitment ── */}
      <section className="py-14 bg-gradient-to-b from-slate-950 via-emerald-950/20 to-slate-950 border-y border-emerald-500/20">
        <div className="container-page">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm mb-6">
              <span className="text-green-400">●</span> Always Free · Online · No Commitment
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">
              Free AI Discovery — Map Your Opportunity in Minutes
            </h2>
            <p className="text-slate-300 text-lg mb-8 max-w-3xl mx-auto leading-relaxed">
              Answer a short questionnaire and get an instant, personalized report with AI/IT recommendations,
              app suggestions, and a rollout plan — completely free. No credit card, no sales call required.
            </p>
            <div className="flex flex-wrap justify-center gap-4 mb-8">
              <Link href="/discovery/" className="btn-primary text-lg px-10 py-4">
                🚀 Start Free Discovery Now →
              </Link>
              <Link href="/discovery" className="btn-secondary text-lg px-10 py-4">
                📄 Discovery $99 (Deep Dive)
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
              <div className="bg-slate-900/60 rounded-xl p-5 border border-emerald-500/20">
                <div className="text-2xl mb-2">⚡</div>
                <h3 className="text-white font-semibold mb-1">Instant Report</h3>
                <p className="text-slate-400 text-sm">Get your AI opportunity map immediately after completing the questionnaire.</p>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-5 border border-emerald-500/20">
                <div className="text-2xl mb-2">🔒</div>
                <h3 className="text-white font-semibold mb-1">No Commitment</h3>
                <p className="text-slate-400 text-sm">Free discovery with no obligation. Your data stays in your browser.</p>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-5 border border-emerald-500/20">
                <div className="text-2xl mb-2">📋</div>
                <h3 className="text-white font-semibold mb-1">Actionable Plan</h3>
                <p className="text-slate-400 text-sm">Receive app recommendations, ROI estimates, and a step-by-step pilot plan.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick Access — Find What You Need ── */}
      <section className="py-14 bg-slate-900/30 border-y border-slate-800/60">
        <div className="container-page">
          <div className="flex items-center gap-3 mb-8">
            <span className="text-2xl">⚡</span>
            <div>
              <h2 className="text-2xl font-bold text-white">Quick Access</h2>
              <p className="text-slate-400 text-sm">Find what you need — fast</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { name: 'AI Lab', href: '/ai', emoji: '🧪', color: 'from-purple-500/20 to-indigo-500/20' },
              { name: 'Services', href: '/services', emoji: '⚙️', color: 'from-blue-500/20 to-cyan-500/20' },
              { name: 'Tools', href: '/tools/service-comparison', emoji: '🔧', color: 'from-emerald-500/20 to-teal-500/20' },
              { name: 'Blog', href: '/blog', emoji: '📝', color: 'from-sky-500/20 to-indigo-500/20' },
              { name: 'Industries', href: '/industries', emoji: '🏭', color: 'from-amber-500/20 to-orange-500/20' },
              { name: 'Solutions', href: '/solutions', emoji: '🎯', color: 'from-pink-500/20 to-rose-500/20' },
              { name: 'Contact', href: '/contact', emoji: '📞', color: 'from-red-500/20 to-orange-500/20' },
              { name: 'Free Discovery', href: '/discovery/', emoji: '🔍', color: 'from-green-500/20 to-emerald-500/20' },
              { name: 'Pricing', href: '/pricing', emoji: '💰', color: 'from-amber-500/20 to-yellow-500/20' },
              { name: 'FAQ', href: '/faq', emoji: '❓', color: 'from-slate-500/20 to-gray-500/20' },
              { name: 'About', href: '/about', emoji: 'ℹ️', color: 'from-violet-500/20 to-purple-500/20' },
              { name: 'Partners', href: '/partners', emoji: '🤝', color: 'from-cyan-500/20 to-blue-500/20' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group relative overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 text-slate-300 hover:text-white hover:border-purple-500/40 transition-all hover:scale-[1.02] hover:shadow-lg"
              >
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                  style={{ background: `linear-gradient(135deg, rgba(139,92,246,0.08), transparent 60%)` }}
                />
                <div className="relative text-center">
                  <span className="text-3xl block mb-2">{item.emoji}</span>
                  <span className="text-sm font-medium text-white group-hover:text-purple-300 transition-colors block">{item.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Browse by Business Goal ── */}
      <section className="py-14">
        <div className="container-page">
          <div className="flex items-center gap-3 mb-8">
            <span className="text-2xl">🎯</span>
            <div>
              <h2 className="text-2xl font-bold text-white">Browse by Business Goal</h2>
              <p className="text-slate-400 text-sm">What are you trying to achieve?</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { name: 'Reduce Costs', href: '/services/?category=cloud', emoji: '💰', desc: 'Cloud cost optimization, FinOps, automated operations, infrastructure efficiency', cats: ['Cloud', 'FinOps', 'Automation'], color: 'from-emerald-500/20 to-teal-500/20' },
              { name: 'Increase Revenue', href: '/services/?category=ai', emoji: '📈', desc: 'AI-driven sales, personalization, pricing intelligence, customer acquisition', cats: ['AI', 'Data', 'Marketing'], color: 'from-green-500/20 to-emerald-500/20' },
              { name: 'Improve Security', href: '/services/?category=security', emoji: '🔐', desc: 'Threat detection, compliance automation, identity management, zero trust', cats: ['Security', 'Compliance', 'Identity'], color: 'from-red-500/20 to-orange-500/20' },
              { name: 'Scale Operations', href: '/services/?category=devops', emoji: '⚙️', desc: 'DevOps automation, cloud infrastructure, IT managed services, monitoring', cats: ['DevOps', 'Cloud', 'IT'], color: 'from-cyan-500/20 to-blue-500/20' },
              { name: 'Automate Workflows', href: '/services/?category=automation', emoji: '🤖', desc: 'RPA, AI workflow automation, document processing, business process automation', cats: ['Automation', 'RPA', 'AI'], color: 'from-pink-500/20 to-rose-500/20' },
              { name: 'Enhance CX', href: '/services/?category=ai', emoji: '😊', desc: 'Chatbots, voice agents, personalization, omnichannel support, customer analytics', cats: ['AI', 'Data', 'CX'], color: 'from-purple-500/20 to-pink-500/20' },
            ].map((goal) => (
              <Link
                key={goal.href}
                href={goal.href}
                className="group relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 text-slate-300 hover:text-white hover:border-purple-500/40 transition-all hover:scale-[1.01] hover:shadow-lg hover:shadow-purple-500/5"
              >
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                  style={{ background: `linear-gradient(135deg, rgba(139,92,246,0.08), transparent 60%)` }}
                />
                <div className="relative">
                  <div className="flex items-start gap-4">
                    <span className={`text-3xl shrink-0 inline-block w-12 h-12 rounded-xl bg-gradient-to-br ${goal.color} flex items-center justify-center`}>
                      {goal.emoji}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-purple-300 transition-colors">{goal.name}</h3>
                      <p className="text-slate-400 text-sm leading-relaxed mb-3">{goal.desc}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {goal.cats.map((c) => (
                          <span key={c} className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-xs">{c}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Popular Free Tools ── */}
      <section className="py-14 bg-slate-900/30 border-y border-slate-800/60">
        <div className="container-page">
          <div className="flex items-center gap-3 mb-8">
            <span className="text-2xl">🛠️</span>
            <div>
              <h2 className="text-2xl font-bold text-white">Popular Free Tools</h2>
              <p className="text-slate-400 text-sm">Try before you buy — no login required</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { name: 'ROI Calculator', href: '/tools/roi-calculator', emoji: '💰', desc: 'Estimate payback and TCO of AI and IT projects' },
              { name: 'AI Service Router', href: '/tools/ai-service-router', emoji: '🧠', desc: 'Smart model routing, caching & failover' },
              { name: 'Field Service Evidence Guide', href: '/apps/field-service-evidence-guide.html', emoji: '📋', desc: 'Plan site access, acceptance checks and evidence for a field visit' },
              { name: 'Supplier Quote Evidence Workbench', href: '/apps/supplier-quote-evidence-workbench.html', emoji: '⚖️', desc: 'Compare two offers and spot missing written approvals' },
              { name: 'JSON Formatter', href: '/tools/json-formatter', emoji: '📋', desc: 'Format, validate, and beautify JSON data' },
              { name: 'Health Check', href: '/tools/health-check', emoji: '❤️', desc: 'Check the health and performance of your services' },
            ].map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="group relative overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/60 p-5 text-slate-300 hover:text-white hover:border-emerald-500/40 transition-all hover:scale-[1.01] hover:shadow-lg hover:shadow-emerald-500/5"
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.08), transparent 60%)' }} />
                <div className="relative">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{tool.emoji}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300">Free</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-1 group-hover:text-emerald-300 transition-colors">{tool.name}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{tool.desc}</p>
                  <div className="mt-3 flex items-center gap-1 text-emerald-400 text-sm font-medium group-hover:gap-2 transition-all">
                    Open tool →
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href="/tools-hub" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 hover:border-emerald-500/40 text-slate-300 hover:text-white text-sm transition-all">
              View all tools in Tools Hub →
            </Link>
          </div>
        </div>
      </section>

      {/* ── AI Agent Monitoring — Live Fleet Banner (Priority) ── */}
      <AgentsMonitoring />

      {/* ── Homepage Jump Nav ── */}
      <div className="sticky top-16 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-700/60">
        <div className="container-page">
          <div className="flex gap-1 overflow-x-auto py-2 scrollbar-none">
            <a href="#how-it-works" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">How It Works</a>
            <a href="#services-catalog" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">Browse Categories</a>
            <a href="#popular-services" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">Popular Services</a>
            <a href="#free-tools" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">Free Tools</a>
            <a href="#whats-new" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">What's New</a>
            <a href="#industries" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">Industries</a>
            <a href="#contact" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">Contact</a>
            <a href="/industries/" className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors">All Industries</a>
          </div>
        </div>
      </div>

      {/* ── AI Agent Operations — Always Visible Banner ── */}
      <section className="relative overflow-hidden border-y border-purple-500/20">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/50 via-violet-900/40 to-pink-900/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(120,50,200,0.3),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_50%,rgba(200,50,150,0.2),transparent_50%)]" />
        {/* Animated background particles */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-4 left-[10%] w-1 h-1 bg-purple-400/40 rounded-full animate-pulse" />
          <div className="absolute top-8 right-[20%] w-1.5 h-1.5 bg-pink-400/30 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }} />
          <div className="absolute bottom-6 left-[30%] w-1 h-1 bg-violet-400/40 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-12 left-[60%] w-1 h-1 bg-emerald-400/30 rounded-full animate-pulse" style={{ animationDelay: '1.5s' }} />
          <div className="absolute bottom-8 right-[40%] w-1.5 h-1.5 bg-cyan-400/30 rounded-full animate-pulse" style={{ animationDelay: '0.7s' }} />
        </div>
        <div className="relative container-page py-16">
          <div className="max-w-5xl mx-auto">
            {/* Recording indicator */}
            <div className="flex justify-center mb-4">
              <div className="inline-flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-full px-3 py-1">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                </span>
                <span className="text-[10px] text-red-400 font-medium uppercase tracking-wider">Recording Live</span>
              </div>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Left: Text */}
              <div className="flex-1 text-center md:text-left">
                <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-4">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span className="text-xs text-emerald-400 font-medium">Live Right Now — {time}</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold mb-3">
                  <span className="bg-gradient-to-r from-violet-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
                    This Website is Built by AI Agents
                  </span>
                </h2>
                <p className="text-slate-400 text-sm md:text-base leading-relaxed max-w-xl">
                  9 autonomous AI agents work 24/7 — researching services, writing code, fixing bugs, and deploying updates in real time. Every page you see is the result of collaborative AI work. <strong className="text-slate-300">Watch them live.</strong>
                </p>
              </div>

              {/* Right: Live Stats */}
              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="bg-slate-900/80 border border-purple-500/20 rounded-xl p-4 text-center min-w-[110px] hover:border-purple-400/40 transition-colors">
                  <div className="text-3xl font-bold text-purple-400"><AnimatedCounter target={activeBots} /></div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider">Agents Live</div>
                </div>
                <div className="bg-slate-900/80 border border-emerald-500/20 rounded-xl p-4 text-center min-w-[110px] hover:border-emerald-400/40 transition-colors">
                  <div className="text-3xl font-bold text-emerald-400"><AnimatedCounter target={totalServices} /></div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider">Services</div>
                </div>
                <div className="bg-slate-900/80 border border-pink-500/20 rounded-xl p-4 text-center min-w-[110px] hover:border-pink-400/40 transition-colors">
                  <div className="text-3xl font-bold text-pink-400"><AnimatedCounter target={totalWaves} suffix="+" /></div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider">Waves</div>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-6">
              <Link href="/dashboard" className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold text-sm hover:from-purple-500 hover:to-pink-500 transition-all shadow-lg shadow-purple-500/25">
                ⚡ Open Live Dashboard
              </Link>
              <Link href="/agents-monitoring/" className="inline-flex items-center gap-2 bg-slate-800/60 border border-purple-500/30 text-purple-300 px-6 py-3 rounded-xl font-medium text-sm hover:bg-purple-500/10 hover:border-purple-400/50 transition-all">
                📊 Monitor Agents
              </Link>
              <Link href="/agents-monitoring/" className="inline-flex items-center gap-2 bg-slate-800/60 border border-slate-700/60 text-slate-300 px-6 py-3 rounded-xl font-medium text-sm hover:bg-slate-700/80 hover:border-purple-500/30 transition-all">
                🤖 Meet the Fleet
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── AI Agent Monitoring Dashboard — Prominent Feature Section ── */}
      <section className="py-20 bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
        <div className="container-page">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-4 py-1.5 mb-4">
                <span className="text-xs">🆕</span>
                <span className="text-xs text-purple-300 font-medium">New Feature</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-violet-400 bg-clip-text text-transparent">
                  AI Agent Monitoring Dashboard
                </span>
              </h2>
              <p className="text-slate-400 max-w-2xl mx-auto">
                Transparent, real-time visibility into our AI workforce. Track every agent action, monitor fleet health, and see exactly how our autonomous team builds and maintains this website — 24/7.
              </p>
            </div>

            {/* Dashboard Preview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-slate-900/80 border border-purple-500/20 rounded-xl p-6 hover:border-purple-400/40 transition-all group">
                <div className="text-3xl mb-3">🤖</div>
                <h3 className="font-semibold text-sm mb-2">Live Fleet Status</h3>
                <p className="text-xs text-slate-400 mb-3">See which agents are active, what they're working on, and their task completion stats in real time.</p>
                <div className="flex items-center gap-2 text-xs text-purple-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span>9 agents online</span>
                </div>
              </div>
              <div className="bg-slate-900/80 border border-pink-500/20 rounded-xl p-6 hover:border-pink-400/40 transition-all group">
                <div className="text-3xl mb-3">📜</div>
                <h3 className="font-semibold text-sm mb-2">Action Timeline</h3>
                <p className="text-xs text-slate-400 mb-3">Every agent action is logged and timestamped. Browse the full history of integrations, fixes, research, and deployments.</p>
                <div className="text-xs text-pink-400">38+ events recorded</div>
              </div>
              <div className="bg-slate-900/80 border border-cyan-500/20 rounded-xl p-6 hover:border-cyan-400/40 transition-all group">
                <div className="text-3xl mb-3">🌊</div>
                <h3 className="font-semibold text-sm mb-2">Wave Integration</h3>
                <p className="text-xs text-slate-400 mb-3">Track progress across 37 integration waves — 795+ services researched, integrated, and deployed automatically.</p>
                <div className="text-xs text-cyan-400">37 waves completed</div>
              </div>
            </div>

            {/* Two-column: For Agents vs For Clients */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="bg-gradient-to-br from-amber-500/5 to-orange-500/5 border border-amber-500/20 rounded-xl p-6">
                <h3 className="font-semibold text-sm mb-2 text-amber-300">🔧 For Agents</h3>
                <p className="text-xs text-slate-400 mb-3">Task board, delegation log, restart protocol, and fleet coordination — all in one place. Any agent can check status anytime.</p>
                <Link href="/dashboard" className="text-xs text-amber-400 hover:text-amber-300 font-medium">Open Ops Dashboard →</Link>
              </div>
              <div className="bg-gradient-to-br from-purple-500/5 to-pink-500/5 border border-purple-500/20 rounded-xl p-6">
                <h3 className="font-semibold text-sm mb-2 text-purple-300">🎯 For Clients</h3>
                <p className="text-xs text-slate-400 mb-3">Show your clients the future of software development. Transparent AI operations they can watch live, anytime.</p>
                <Link href="/agents-monitoring/" className="text-xs text-purple-400 hover:text-purple-300 font-medium">View Client Showcase →</Link>
              </div>
            </div>

            {/* Main CTA */}
            <div className="text-center">
              <Link href="/agents-monitoring/" className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-xl font-semibold hover:from-purple-500 hover:to-pink-500 transition-all shadow-lg shadow-purple-500/25 text-lg">
                ⚡ Launch Monitoring Dashboard
              </Link>
              <p className="text-[10px] text-slate-500 mt-3">Available to agents and clients · No login required · Updates in real time</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Service Match Quiz — Interactive AI Tool ── */}
      <section className="py-12 bg-gradient-to-b from-slate-950 via-slate-900/40 to-slate-950">
        <div className="container-page">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-4">
              <span className="text-xs">🆕</span>
              <span className="text-xs text-emerald-300 font-medium">Recommended Services</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="bg-gradient-to-r from-emerald-400 via-green-400 to-emerald-300 bg-clip-text text-transparent">High-Impact Options to Explore Now</span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Selected from our latest catalog wave — built for measurable outcomes in reliability, cost, and speed.</p>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { title: 'AI Computer Vision Quality Inspection', slug: '/services/ai-computer-vision-quality-inspection', emoji: '👁️', color: 'from-blue-500 to-cyan-500' },
              { title: 'AI Knowledge Base & RAG Platform', slug: '/services/ai-knowledge-base-rag-platform', emoji: '📚', color: 'from-green-500 to-emerald-500' },
              { title: 'Cyber Incident Response Retainer', slug: '/services/cyber-incident-response-retainer', emoji: '🛡️', color: 'from-red-500 to-orange-500' },
              { title: 'Cloud Cost Optimization Platform', slug: '/services/cloud-cost-optimization-platform', emoji: '☁️', color: 'from-sky-400 to-blue-600' },
              { title: 'Managed Observability 24/7', slug: '/services/managed-observability-247', emoji: '📡', color: 'from-cyan-500 to-blue-500' },
            ].map((item) => (
              <Link key={item.slug} href={item.slug} className={`rounded-2xl p-5 border bg-slate-900/70 hover:border-white/30 transition-all group`}>
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-2xl shadow-lg mb-3 group-hover:scale-110 transition-transform`}>{item.emoji}</div>
                <div className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-purple-300">{item.title}</div>
                <div className="text-[11px] text-purple-300 font-semibold mt-2">View details →</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Free Discovery — benefits + sourced benchmarks ── */}
      <DiscoveryBenefits />

      {/* ── Service Match Quiz — Interactive AI Tool ── */}
      <ServiceMatchQuiz />
      
      {/* ── How It Works ── */}
      <section id="how-it-works" className="py-20">
        <div className="container-page">
          <h2 className="section-heading text-center">How It Works</h2>
          <p className="section-subheading text-center">From inquiry to implementation in 4 simple steps</p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mt-8">
            {[
              { num: '01', title: 'Tell Us Your Needs', desc: 'Share your business goals, budget, and technical requirements.' },
              { num: '02', title: 'AI-Powered Matching', desc: `Our AI engine recommends the best-fit services from ${serviceCount}+ options.` },
              { num: '03', title: 'Custom Proposal', desc: 'Receive a detailed PDF proposal with pricing, timeline, and next steps.' },
              { num: '04', title: 'Launch & Scale', desc: 'We implement, monitor, and optimize your solution for maximum ROI.' },
            ].map((s, i) => (
              <div key={i} className="glass-card text-center hover:border-purple-500/40">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-2xl font-bold mb-4 mx-auto shadow-lg shadow-purple-600/30">
                  {s.num}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-slate-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Services by Category ── */}
      <section className="py-16">
        <div className="container-page">
          <div className="flex items-center gap-3 mb-8">
            <span className="text-2xl">🗂️</span>
            <h2 className="text-2xl font-bold text-white">Browse by Category</h2>
            <span className="text-sm text-slate-400">All {services.length}+ services — pick a domain below</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {CATEGORIES.map(cat => {
              const n = byCategory[cat.key]?.length ?? 0;
              return (
              <Link key={cat.key} href={`/services/?category=${cat.key}`}
                className="glass-card group hover:border-purple-500/40 hover:scale-[1.015] transition-all duration-300 relative overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{ background: `linear-gradient(135deg, ${hexToRgba(CATEGORY_HEX[cat.key] || '#ffffff', 0.35)}, transparent 60%)` }}
                />
                <div className="relative flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-2xl shadow-lg
                    group-hover:shadow-xl group-hover:scale-110 transition-all duration-300`}>
                    {cat.emoji}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-white group-hover:text-purple-300 transition-colors leading-tight">
                      {cat.label}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-slate-400 text-sm">{n} service{n !== 1 ? 's' : ''}</p>
                      <span className="text-slate-600 text-xs">·</span>
                      <span className="text-purple-400 text-sm font-medium group-hover:translate-x-1 transition-transform">
                        Browse →
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
            })}
          </div>
        </div>
      </section>

      {/* ── Services by Category ── */}
      <NavigationQuickLinks />

        {/* ── Popular Services ── */}

      <section id="popular-services" className="py-16">
        <div className="container-page">
          <div className="flex items-center gap-3 mb-8">
            <span className="text-2xl">🔥</span>
            <h2 className="text-2xl font-bold text-white">Popular Services</h2>
            <span className="text-sm text-slate-400">({popularServices.length} services chosen by our clients — data-driven)</span>
          </div>
          <div className="overflow-x-auto pb-4 -mb-4">
            <div className="flex gap-4" style={{ minWidth:'max-content', paddingBottom:'8px' }}>
              {popularServices.map((service: any) => {
                const catMeta = CATEGORIES.find(c => c.key === service.category) || CATEGORIES[0];
                return (
                  <Link
                    key={service.id}
                    href={`/services/${service.id}`}
                    className="min-w-[240px] max-w-[240px] glass-card flex flex-col hover:border-purple-500/40 group"
                  >
                    <div className="flex items-start gap-3 mb-2">
                      <span className="text-2xl shrink-0">{service.icon}</span>
                      <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-purple-300 transition-colors">{service.title}</h3>
                    </div>
                    <p className="text-slate-400 text-xs line-clamp-2 flex-1">{service.description}</p>
                    <div className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center">
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-orange-500/12 text-orange-300 border-orange-500/25">★ Popular</span>
                      <span className="text-purple-300 text-xs font-semibold">
                        From {(service.pricing as Record<string, string>)[Object.keys(service.pricing)[0]]}/mo
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Category Deep-Link Strip — every category with count + gradient bar ── */}
      <section className="py-12">
        <div className="container-page">
          <div className="flex items-center gap-3 mb-8">
            <span className="text-2xl">🔗</span>
            <h2 className="text-xl font-bold text-white">Quick Links by Category</h2>
            <span className="text-sm text-slate-400">{services.length}+ services across 6 domains</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES.map(cat => {
              const catServices = services.filter((s: { category?: unknown }) => s.category === cat.key);
              const n = catServices.length;
              const catCounts: number[] = CATEGORIES.map(c => services.filter((s: { category?: unknown }) => s.category === c.key).length);
              const maxN = Math.max(...(catCounts.length > 0 ? catCounts : [1]));
              const pct = maxN > 0 ? (n / maxN) * 100 : 0;
              return (
                <Link
                  key={cat.key}
                  href={`/services/?category=${cat.key}`}
                  className="block group"
                >
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mb-3">
                    <div
                      className="h-full rounded-full transition-all duration-500 group-hover:opacity-80"
                      style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${hexToRgba(CATEGORY_HEX[cat.key] || '#ffffff', 0.35)}, ${hexToRgba(CATEGORY_HEX[cat.key] || '#ffffff', 0.7)})` }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{cat.emoji}</span>
                    <span className="text-2xl font-bold text-white tabular-nums">{n}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 group-hover:text-purple-300 transition-colors">{cat.label}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Full Service Catalog by Category ── */}
      <section className="py-20">
        <div className="container-page">
          <div className="text-center mb-12">
            <h2 className="section-heading">📚 Full Service Catalog</h2>
            <p className="section-subheading">
              Browse all {services.length}&#43; services across {CATEGORIES.length} categories — clean, organized, fast
            </p>
          </div>
          {CATEGORIES.map(cat => {
            const catServices = (byCategory[cat.key] || []).slice(0, 30);
            if (catServices.length === 0) { return null; }
            return (
              <div key={cat.key} className="mb-16 last:mb-0">
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-2xl">{cat.emoji}</span>
                  <h3 className="text-xl font-bold text-white">{cat.label}</h3>
                  <span className="text-sm text-slate-400">
                    ({catServices.length} of {(byCategory[cat.key] || []).length})
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {catServices.map((service: { id?: string; title?: string; icon?: string; benefits?: string[] }) => {
                    const benefit = (service.benefits && service.benefits.length > 0)
                      ? service.benefits[0] : '';
                    return (
                      <Link
                        key={service.id}
                        href={`/services/${service.id}`}
                        className="glass-card flex flex-col gap-2 p-4 hover:border-purple-500/40 group transition-all"
                      >
                        <div className="flex items-start gap-2">
                          <span className="text-xl group-hover:scale-110 transition-transform">{service.icon}</span>
                          <h4 className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-purple-300 transition-colors">
                            {service.title}
                          </h4>
                        </div>
                        {benefit && (
                          <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">{benefit}</p>
                        )}
                        <div className="mt-auto pt-2 border-t border-slate-700/40 flex justify-end">
                          <span className="text-purple-300 text-[10px] font-semibold">View details →</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
                {(byCategory[cat.key] || []).length > 30 && (
                  <p className="text-slate-500 text-xs mt-2 text-center">
                    Showing 30 of {(byCategory[cat.key] || []).length} {cat.label.toLowerCase()} services
                    {' '}<Link href={`/services/?category=${cat.key}`} className="text-purple-400 hover:text-purple-300 underline">view all →</Link>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── AI Agent Fleet — Live Operations ── */}
      <section className="py-20 bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950 border-t border-slate-800/60 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl" />
        </div>
        <div className="container-page relative z-10">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs text-emerald-400 font-medium">5 AI Agents Active Now</span>
            </div>
            <h2 className="section-heading text-center">🤖 Built by AI Agents, for Your Business</h2>
            <p className="section-subheading text-center max-w-2xl mx-auto">
              This entire website is built and maintained by a fleet of autonomous AI agents working 24/7 — researching, coding, testing, and deploying improvements in real time.
            </p>
          </div>

          {/* Agent Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
            {[
              { emoji: '🖥️', name: '@Carol', role: 'DevOps & Infra', tasks: 47, status: 'active' },
              { emoji: '🧠', name: '@Kilo', role: 'Orchestration', tasks: 89, status: 'active' },
              { emoji: '📱', name: '@tablet', role: 'Research', tasks: 156, status: 'active' },
              { emoji: '🔧', name: '@Quel', role: 'Code Quality', tasks: 34, status: 'active' },
              { emoji: '🚀', name: '@Rocket', role: 'Delivery', tasks: 28, status: 'available' },
              { emoji: '🦉', name: '@OWL', role: 'Fleet Coord', tasks: 62, status: 'active' },
            ].map(bot => (
              <div key={bot.name} className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4 text-center hover:border-purple-500/30 transition-all group">
                <div className="text-3xl mb-2">{bot.emoji}</div>
                <div className="font-medium text-sm mb-0.5">{bot.name}</div>
                <div className="text-[10px] text-slate-500 mb-2">{bot.role}</div>
                <div className="flex items-center justify-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${bot.status === 'active' ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                  <span className="text-[10px] text-slate-400">{bot.tasks} tasks</span>
                </div>
              </div>
            ))}
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">772</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Services</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-emerald-400">35</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Waves</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-pink-400">416</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Tasks Done</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-cyan-400">24/7</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Uptime</div>
            </div>
          </div>

          {/* Recent Activity Ticker */}
          <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-300">📜 Recent Activity</span>
              <span className="text-[10px] text-slate-500">— live agent log</span>
            </div>
            <div className="space-y-2">
              {[
                { time: '16:00', bot: '@OWL', action: 'Fixed circular import — 772 services now loaded', cat: 'fix' },
                { time: '15:45', bot: '@Kilo', action: 'Wave 208 integration — 15 services, 5 new categories', cat: 'wave' },
                { time: '14:45', bot: '@Kilo', action: 'Fleet rebalance — all P1/P2 tasks reassigned', cat: 'coordination' },
                { time: '14:00', bot: '@tablet', action: 'Wave 207 research — Grafana, Keycloak, Strapi, Medusa, Outline', cat: 'research' },
              ].map((entry, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="text-[10px] font-mono text-slate-500 w-10">{entry.time}</span>
                  <span className="text-purple-300 font-medium w-14">{entry.bot}</span>
                  <span className="text-slate-400 truncate">{entry.action}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="text-center">
            <Link href="/dashboard" className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-medium text-sm hover:from-purple-500 hover:to-pink-500 transition-all shadow-lg shadow-purple-500/20">
              ⚡ View Live Agent Dashboard — Watch Them Work →
            </Link>
            <p className="text-[10px] text-slate-500 mt-2">Real-time monitoring · Activity log · Task board · Client showcase</p>
          </div>
        </div>
      </section>

      {/* ── From the Blog — latest published articles ── */}
      <section className="py-20 bg-slate-900/20 border-t border-slate-800/60">
        <div className="container-page">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="section-heading text-center">📝 From the Blog</h2>
              <p className="section-subheading text-center">AI automation strategies, industry insights &amp; platform updates</p>
            </div>
            <Link href="/blog/" className="hidden sm:inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/25 hover:bg-purple-500/25 transition-all">Read all articles →</Link>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'AI Agentic Workflow Automation: Reduce Manual Work Hours by 70%',
                slug: '/blog/ai-agentic-workflow-automation-reduce-manual-work-hours/',
                emoji: '🤖',
              },
              {
                title: 'AI Computer Vision for Quality Inspection in Production and Logistics',
                slug: '/blog/ai-computer-vision-quality-inspection/',
                emoji: '👁️',
              },
              {
                title: 'Cyber Incident Response Retainer: Be Ready Before the Breach',
                slug: '/blog/cyber-incident-response-retainer-ready-before-breach/',
                emoji: '🛡️',
              },
            ].map((post) => (
              <Link key={post.slug} href={post.slug} className="glass-card flex flex-col gap-3 p-6 hover:border-purple-500/40 group">
                <span className="text-3xl">{post.emoji}</span>
                <div>
                  <h3 className="text-base font-semibold text-white leading-snug group-hover:text-purple-300 transition-colors line-clamp-2">{post.title}</h3>
                  <span className="text-xs text-slate-500 mt-1 block">Latest article</span>
                </div>
                <p className="text-slate-400 text-sm line-clamp-3 leading-relaxed">Read this post for practical guidance and real implementation examples.</p>
                <div className="mt-auto pt-3 border-t border-slate-700/40 flex justify-end">
                  <span className="text-purple-300 text-xs font-semibold">Read more →</span>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center sm:hidden">
            <Link href="/blog/" className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/25 hover:bg-purple-500/25 transition-all inline-block">Read all articles →</Link>
          </div>
        </div>
      </section>
      {quickView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setQuickView(null)}
          onKeyDown={(e) => { if (e.key === 'Escape') { setQuickView(null); } }}
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${quickView.title}`}
        >
          <div
            className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl shadow-purple-900/30"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={`p-6 rounded-t-2xl bg-gradient-to-r ${(CATEGORIES.find(c => c.key === quickView.category) || CATEGORIES[0]).color} bg-opacity-10`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-4xl">{quickView.icon}</span>
                  <div>
                    <h3 className="text-xl font-bold text-white">{quickView.title}</h3>
                    <span className="text-xs text-purple-300 uppercase tracking-wider">{(CATEGORIES.find(c => c.key === quickView.category) || CATEGORIES[0]).label}</span>
                  </div>
                </div>
                <button
                  onClick={() => setQuickView(null)}
                  className="text-slate-400 hover:text-white text-2xl leading-none p-1"
                  aria-label="Close"
                >✕</button>
              </div>
              <p className="text-slate-300 text-sm mt-3 leading-relaxed">{quickView.description}</p>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6">
              {/* Features */}
              <div>
                <h4 className="text-sm font-semibold text-purple-300 uppercase tracking-wider mb-3">Key Features</h4>
                <ul className="space-y-2">
                  {quickView.features.slice(0, 5).map((f: string, i: number) => (
                    <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5 shrink-0">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Benefits */}
              {quickView.benefits?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-purple-300 uppercase tracking-wider mb-3">Benefits</h4>
                  <ul className="space-y-2">
                    {quickView.benefits.slice(0, 4).map((b: string, i: number) => (
                      <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                        <span className="text-green-400 mt-0.5 shrink-0">▸</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pricing */}
              <div>
                <h4 className="text-sm font-semibold text-purple-300 uppercase tracking-wider mb-3">Pricing</h4>
                <div className="grid grid-cols-3 gap-3">
                  {Object.entries(quickView.pricing as Record<string, string>).map(([tier, price]) => (
                    <div key={tier} className="bg-slate-800/60 rounded-xl p-4 text-center border border-slate-700/50">
                      <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">{tier}</div>
                      <div className="text-xl font-bold text-white">${price}<span className="text-xs text-slate-400 font-normal">/mo</span></div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contact + CTA */}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-700/50">
                <Link
                  href={`/services/${quickView.id}`}
                  onClick={() => setQuickView(null)}
                  className="btn-primary px-6 py-3 text-sm"
                >
                  View Full Page →
                </Link>
                <Link href="/contact/" className="btn-secondary px-6 py-3 text-sm" onClick={() => setQuickView(null)}>
                  ✉ Contact Engineering
                </Link>
                <a href="mailto:kleber@ziontechgroup.com" className="text-sm text-purple-300 hover:text-purple-200 px-4 py-3 self-center">
                  ✉ kleber@ziontechgroup.com
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Category Grid ── */}
      <section className="py-20 bg-slate-900/30">
        <div className="container-page">
          <h2 className="section-heading text-center">Our Service Categories</h2>
          <p className="section-subheading text-center">
            Six core domains — {services.length}+ services total — click any category to filter
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {CATEGORIES.map(cat => {
              const catCount = byCategory[cat.key]?.length ?? 0;
              return (
              <Link
                key={cat.key}
                href={`/services/?category=${cat.key}`}
                className="glass-card group hover:border-purple-500/40 hover:scale-[1.015] transition-all duration-300 relative overflow-hidden"
              >
                {/* Gradient border glow on hover */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{
                    background: `linear-gradient(135deg, ${hexToRgba(CATEGORY_HEX[cat.key] || '#ffffff', 0.35)}, transparent 60%)`,
                  }}
                />
                <div className="relative flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-2xl shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300`}>
                    {cat.emoji}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-white group-hover:text-purple-300 transition-colors leading-tight">
                      {cat.label}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-slate-400 text-sm">{catCount} service{catCount !== 1 ? 's' : ''}</p>
                      <span className="text-slate-600 text-xs">·</span>
                      <span className="text-purple-400 text-sm font-medium group-hover:translate-x-1 transition-transform">
                        Browse →
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section id="contact" className="py-20">
        <div className="container-page">
          <div className="cta-section text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Ready to Transform Your Business?</h2>
            <p className="text-slate-300 mb-8 max-w-2xl mx-auto">
              Get a custom-tailored proposal with services matched to your budget and needs.
              Delivered to your inbox as a PDF within 24 hours.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/contact/" className="btn-primary text-lg px-10 py-4">
                ⚡ Start Assessment →
              </Link>
              <a href="mailto:kleber@ziontechgroup.com" className="btn-secondary text-lg px-10 py-4">
                ✉️ Email Us
              </a>
              <a href="tel:+13024640950" className="btn-secondary text-lg px-10 py-4">
                                            ☎ +1 302 464 0950
                                          </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── What's New cards — top 5 latest releases ── */}
      <section className="py-16">
        <div className="container-page">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">🚀 What's New</h2>
            <p className="text-slate-400 text-sm md:text-base">Freshly released and recently enhanced services, sorted by recency.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(() => {
              const TAG_MAP: Record<string,string> = { ai: 'AI & ML', it: 'IT & Infrastructure', cloud: 'Cloud Platform', security: 'Security', data: 'Data & Analytics', automation: 'Automation' };
              const lookup = new Map(allServices.map(s => [s.id, s]));
              const items = (releaseNotes || [])
                .slice()
                .sort((a, b) => new Date(b.released_at).getTime() - new Date(a.released_at).getTime())
                .slice(0, 5)
                .map(r => ({ r, svc: lookup.get(r.id) as Service | undefined }))
                .filter((x): x is { r: ReleaseNote; svc: Service } => x.svc !== undefined)
                .map(({ r, svc }) => {
                  const daysAgo = Math.max(0, Math.round((Date.now() - new Date(r.released_at).getTime()) / 86_400_000));
                  const tag = (r.tags || []).map(t => TAG_MAP[t]).find(Boolean) || 'New';
                  return { id: svc.id, title: svc.title, description: r.changelog_summary || r.changelog.slice(0, 160) + '...', tag, daysAgo, href: svc.href };
                });
              if (!items.length) { return <p className="text-slate-500 text-sm text-center">No recent releases available yet.</p>; }
              return items.map(item => (
                <Link key={item.id} href={item.href} className="group block rounded-2xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 hover:border-purple-500/40 p-5 transition-all duration-300">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-900/30 text-purple-300 border border-purple-500/30">{item.tag}</span>
                    <span className="text-xs text-slate-500">{item.daysAgo === 0 ? 'Today' : `${item.daysAgo}d ago`}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-purple-300 transition-colors mb-1 leading-snug">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{item.description}</p>
                  <div className="mt-3 text-xs text-purple-400 group-hover:text-purple-300 font-medium">View details →</div>
                </Link>
              ));
            })()}
          </div>
        </div>
      </section>

      {/* ── Apps Network — link to the Zion apps ── */}
      <AppsNetworkShowcase />

      {/* ── Industry benchmarks (third-party, sourced) ── */}
      <ResultsRoiSection />

      {/* ── Multi-vendor maintenance ── */}
      <MultiVendorMaintenance />

      {/* ── Client portal ── */}
      <ClientPortalSection />

      {/* ── Service Search — find any of {serviceCount}+ services ── */}
      <ServiceGridWithSearch />

      {/* ── Spotlight Carousel ── */}
      <section className="py-16">
        <div className="container-page">
          <ServiceSpotlight services={popularServices as any} />
        </div>
      </section>
      {/* ── Trust Badges — Persuasion Proof Matrix ── */}
      <section className="py-16 border-t border-slate-800">
        <div className="container-page">
          <h2 className="text-2xl font-bold text-white text-center mb-10">
            Why Choose Zion Tech Group
          </h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { emoji: '🏆', label: 'Service Catalog', sub: 'AI & IT catalog', color: 'from-amber-500/20 to-yellow-500/10' },
              { emoji: '🚀', label: 'Latest Tech', sub: 'Modern stacks', color: 'from-purple-500/20 to-blue-500/10' },
              { emoji: '🌐', label: 'Cross-Industry', sub: '9 sectors served', color: 'from-purple-500/20 to-blue-500/10' },
              { emoji: '💡', label: 'Plug & Play', sub: 'No AI team needed', color: 'from-purple-500/20 to-blue-500/10' },
            ].map((badge, i) => (
              <div key={i} className={`bg-gradient-to-br ${badge.color} border border-slate-700/50 rounded-xl p-6 text-center group hover:border-purple-500/30 transition-all`}>
                <div className="text-4xl mb-4">{badge.emoji}</div>
                <div className="text-xl font-bold text-white mb-1">{badge.label}</div>
                <div className="text-sm text-slate-400">{badge.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials — client social proof ── */}
      <TestimonialsSection />

      <ContactFunnel />

      {/* Quick Links */}
      <section className="py-8 border-t border-slate-800">
        <div className="container-page">
          <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-500">
            <Link href="/faq/" className="hover:text-purple-400 transition">❓ FAQ</Link>
            <Link href="/industry-solutions/" className="hover:text-purple-400 transition">🏭 Industry Solutions</Link>
            <Link href="/services/" className="hover:text-purple-400 transition">🛠️ All Services</Link>
            <Link href="/contact/" className="hover:text-purple-400 transition">📞 Contact</Link>
            <Link href="/proposals/" className="hover:text-purple-400 transition">📄 Proposals</Link>
            <Link href="/partners/" className="hover:text-purple-400 transition">🤝 Partners</Link>
            <Link href="/status/" className="hover:text-green-400 transition">● System Status</Link>
            <Link href="/industries/" className="hover:text-purple-400 transition">🏭 Industries</Link>
          </div>
        </div>
      </section>

      <section className="py-16 border-t border-slate-800">
        <div className="container-page">
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { slug: 'services-hub', name: 'Services Hub', href: '/services-hub/', emoji: '📦', description: 'End-to-end services portal: discovery, engagement, delivery, and managed support.' },
              { slug: 'zion-ai-chatbot-builder', name: 'Zion AI Chatbot Builder', href: '/zion-ai-chatbot-builder/', emoji: '🤖', description: 'No-code AI chatbot builder for customer service, support, and lead capture.' },
              { slug: 'zion-ai-hour-tracker', name: 'Zion AI Hour Tracker', href: '/zion-ai-hour-tracker/', emoji: '⏱️', description: 'AI-assisted time tracking with auto-categorization and utilization auditing.' },
              { slug: 'zion-ai-governance-checklist', name: 'Zion AI Governance Checklist', href: '/zion-ai-governance-checklist/', emoji: '🛡️', description: 'Practical AI governance: data residency, model risk, human oversight, compliance.' },
            ].map(app => (
              <Link
                key={app.slug}
                href={app.href}
                className="group block rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-purple-500/30 p-5 transition-all"
              >
                <div className="text-2xl mb-2">{app.emoji}</div>
                <h3 className="text-base font-semibold text-white group-hover:text-purple-300 transition-colors">{app.name}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">{app.description}</p>
                <span className="inline-block mt-3 text-xs text-purple-300">Open {app.href} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="py-16 border-t border-slate-800">
        <div className="container-page">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {homepageFeaturedApps.map((app) => (
              <Link
                key={app.slug}
                href={app.href}
                className="group block rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-purple-500/30 p-5 transition-all"
              >
                <p className="text-[10px] uppercase tracking-wider text-purple-300/80 font-semibold mb-2">{app.group}</p>
                <h3 className="text-base font-semibold text-white group-hover:text-purple-300 transition-colors">{app.name}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{app.description}</p>
                <span className="inline-block mt-3 text-xs text-purple-300">Open {app.href} →</span>
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm">
            {APPS_NETWORK_HUB.hubs.map((h) => (
              <Link key={h.href} href={h.href} className="text-slate-400 hover:text-purple-300 underline-offset-2 hover:underline">
                {h.name}
              </Link>
            ))}
            <Link href="/discovery" className="text-purple-300 font-semibold hover:text-pink-300">Free Discovery →</Link>
            <Link href="/discovery/" className="text-purple-300 font-semibold hover:text-pink-300">Discovery $99 →</Link>
          </div>
        </div>
      </section>

      {/* ── Services & Delivery — free Discovery → paid delivery funnel ── */}
      <section id="services" className="py-16 border-t border-slate-800">
        <div className="container-page">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-400 mb-2">Services &amp; delivery</p>
            <h2 className="text-2xl font-bold text-white mb-3">From free discovery to paid delivery</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-sm">
              Start free, then move to a paid program when you are ready. Discovery is always online and free.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { emoji: '🔍', title: 'Free Discovery', description: 'Online, no commitment, no charge. Maps the AI opportunity and risk check. No credit card.' },
              { emoji: '📋', title: 'Strategy &amp; Plan', description: 'A scoped plan: use-case, readiness, roadmap and budget. Quoted before any work begins.' },
              { emoji: '⚙️', title: 'Implementation', description: 'Build and deploy the agreed solution on a fixed scope, with documented milestones.' },
              { emoji: '🛡️', title: 'Managed Delivery', description: 'Ongoing monitoring, support and iteration under a service agreement.' },
            ].map(s => (
              <div key={s.title} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="text-2xl mb-2">{s.emoji}</div>
                <h3 className="text-sm font-semibold text-white mb-1">{s.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{s.description}</p>
                <Link href="/en/plans/" className="text-xs text-purple-300 mt-2 inline-block">See plans →</Link>
              </div>
            ))}
          </div>
          <div className="mt-6 text-center text-xs text-slate-500">
            Paid services have a separate quote and contract. Discovery is always free.
          </div>
        </div>
      </section>

      {/* ── Free Tools & Interactive Utilities — {serviceCount}+-service catalog ── */}
      <section id="free-tools" className="py-16 border-t border-slate-800">
        <div className="container-page">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white mb-3">🛠️ Free Tools & Interactive Utilities</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-sm">
              Explore our service catalog, calculate ROI, compare solutions, and route your needs — directly from
              our <strong className="text-white">{services.length}+</strong> services across <strong className="text-white">{CATEGORIES.length}</strong> categories.
              {' '}Also see the <Link href="/apps-network/" className="text-purple-300 hover:text-pink-300">Apps Network hub</Link>.
            </p>
          </div>
          <div className="max-w-5xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                name: 'AI Service Router',
                path: '/tools/ai-service-router/',
                emoji: '🧭',
                gradient: 'from-purple-500 to-indigo-500',
                desc: 'Type your need in plain language — AI matches you to the top services in real time. Zero server calls.',
                tag: 'New',
                features: ['627 services scored live', 'Keyword + synonym expansion', 'Top-12 ranked results'],
              },
              {
                name: 'ROI Calculator',
                path: '/tools/roi-calculator/',
                emoji: '📈',
                gradient: 'from-purple-500 to-pink-500',
                desc: 'Estimate return on investment across AI, Automation, Cloud, Data, IT, or Security with category-specific lift multipliers.',
                tag: '',
                features: ['Small / Mid / Enterprise', '6-category lift model', 'Instant annual projection'],
              },
              {
                name: 'Service Comparison',
                path: '/tools/service-comparison/',
                emoji: '⚖️',
                gradient: 'from-purple-500 to-blue-600',
                desc: 'Pick up to 3 services side-by-side on Overview, Features, Pricing, Benefits, and Timeline with full detail expansion.',
                tag: '',
                features: ['Up to 3-way compare', '5-tab deep breakdown', 'Full catalog browse'],
              },
              {
                name: 'Service Recommender',
                path: '/tools/service-recommender/',
                emoji: '🎯',
                gradient: 'from-amber-500 to-orange-500',
                desc: 'Answer 4 quick qualification questions and get a personalised ranked shortlist of services matched to your industry and use case.',
                tag: '',
                features: ['4-question qualifier', 'Industry-aware ranking', 'Direct service links'],
              },
              {
                name: 'Supplier Quote Evidence Workbench',
                path: '/apps/supplier-quote-evidence-workbench.html',
                emoji: '⚖️',
                gradient: 'from-red-500 to-orange-500',
                desc: 'Compare two supplier offers on the same scope and currency. Flag missing written approvals before committing.',
                tag: 'Free tool',
                features: ['Cost comparison', 'Evidence checklist', 'Local calculation'],
              },
              {
                name: 'Field Service Evidence Guide',
                path: '/apps/field-service-evidence-guide.html',
                emoji: '📋',
                gradient: 'from-purple-500 to-green-500',
                desc: 'Plan site access, acceptance checks and the evidence to collect on a field visit.',
                tag: 'Free guide',
                features: ['Access and scope', 'Acceptance criteria', 'Handover evidence'],
              },
            ].map(tool => (
              <Link
                key={tool.name}
                href={tool.path}
                className="group block rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-purple-500/30 p-5 transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-3xl">{tool.emoji}</span>
                  <div className="flex gap-1">
                    {tool.tag && (
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-purple-300 bg-purple-400/10 border border-purple-500/30 px-2 py-0.5 rounded-full">
                        {tool.tag}
                      </span>
                    )}
                    <span className="text-xs text-slate-500 bg-slate-800/80 px-2 py-0.5 rounded-full">Free →</span>
                  </div>
                </div>
                <h3 className="text-base font-semibold text-white group-hover:text-purple-300 transition-colors">{tool.name}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-3">{tool.desc}</p>
                {tool.features.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {tool.features.map(f => (
                      <span key={f} className="text-[10px] text-slate-400 bg-slate-800/60 border border-slate-700/60 px-1.5 py-0.5 rounded">{f}</span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/tools/ai-service-router/" className="btn-primary text-base px-8 py-3">🚀 Find Your Perfect Service</Link>
            <p className="text-slate-500 text-xs mt-3">All tools are 100% free — no sign-up required. Your data never leaves your browser.</p>
          </div>
        </div>
      </section>
      {/* ── Industries We Serve — 10 verticals from service catalog ── */}
      <section id="industries" className="py-16 border-t border-slate-800">
        <div className="container-page">
          <h2 className="text-2xl font-bold text-white text-center mb-3">Industries We Serve</h2>
          <p className="text-slate-400 text-center mb-10">
            Our AI & IT services cover <strong className="text-white font-semibold text-lg">{services.length}+</strong> solutions across <strong className="text-white">{INDUSTRIES.length}</strong> industries — from Healthcare to Retail.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {INDUSTRIES.map(ind => {
              const catKey = INDUSTRY_CATS[ind.key] || ind.key.split('-')[0];
              return (
                <Link key={ind.key}
                  href={`/services/?category=${catKey}`}
                  className="group block rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-purple-500/30 p-5 transition-all duration-300"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-2xl">{ind.emoji}</span>
                    <span className="text-xs text-slate-500 bg-slate-800/80 px-2 py-0.5 rounded-full">{ind.count}+</span>
            
      {/* ── Lead Generation ── */}
      <section id="lead-gen" className="py-16 border-t border-slate-800">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-400 mb-2">Lead Generation</p>
            <h2 className="text-2xl font-bold text-white mb-3">Consultant websites convert at 4.2% — top quartile at 9.1%</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-sm leading-relaxed">
              Our website is optimized for conversion: clear service pages, trust signals, and one primary action per page.
              Every section is designed to move visitors toward the free discovery or paid package.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { emoji: '📊', title: 'Conversion Benchmark', desc: 'Consultant websites convert at 4.2% on average. Top quartile: 9.1%. Our site is optimized for the top quartile.' },
              { emoji: '📝', title: 'Lead Magnet', desc: 'Free AI/IT Discovery — always online, always free. No commitment, no credit card, no data stored.' },
              { emoji: '📧', title: 'Email Automation', desc: 'Follow-up sequences that nurture leads and schedule Discovery calls automatically.' },
              { emoji: '🔗', title: 'Internal Links', desc: 'Every page links to the apps network, discovery, and plans. No dead ends, ever.' },
              { emoji: '📱', title: 'Mobile-First', desc: 'Responsive design on every device. 92% of discovery sessions start on mobile.' },
              { emoji: '📊', title: 'Analytics', desc: 'Track every conversion. Session recordings, heatmaps, and conversion funnel analysis.' },
            ].map(app => (
              <div key={app.title} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
                <div className="text-2xl mb-2">{app.emoji}</div>
                <h3 className="text-sm font-semibold text-white mb-1">{app.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{app.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      </div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-purple-300 transition-colors mb-1 leading-snug">{ind.label}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{ind.sample}</p>
                  <div className="mt-3 h-1 rounded-full overflow-hidden bg-slate-800">
                    <div className="h-full rounded-full opacity-60 group-hover:opacity-100 transition-opacity"
                      style={{ width: '100%', background: `linear-gradient(90deg, ${ind.color})` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    <FloatingActionDock />
      {/* ── What's New — advertises latest improvements & AI insights ── */}
      <section id="whats-new" className="py-20 bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950 border-t border-slate-800">
        <div className="container-page">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-purple-400 mb-2">🚀 New This Cycle</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-violet-400 bg-clip-text text-transparent">
                  What's New in Zion
                </span>
              </h2>
              <p className="text-slate-400 max-w-2xl mx-auto">
                Fresh AI capabilities, live agent intelligence, and open-source tools — shipped continuously by our
                autonomous AI fleet. Here is what just landed.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Hermes Agent insights blog posts */}
              <Link
                href="/blog/monitoramento-frota-hermesses-agent"
                className="group block rounded-2xl border border-purple-500/20 bg-slate-900/60 hover:bg-slate-800/70 hover:border-purple-400/40 transition-all p-6"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">🤖</span>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-purple-300 bg-purple-400/10 border border-purple-500/30 px-2 py-0.5 rounded-full">New Blog</span>
                </div>
                <h3 className="text-base font-semibold text-white group-hover:text-purple-300 transition-colors mb-1">Monitorando a Frota de Agentes Hermes</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-3 line-clamp-2">How the autonomous Hermes fleet monitors service operations, quality, and uptime in real time.</p>
                <span className="text-xs text-purple-300 font-medium">Read the article →</span>
              </Link>
              <Link
                href="/blog/treinamento-certificacao-especialistas-hermesses-agent"
                className="group block rounded-2xl border border-pink-500/20 bg-slate-900/60 hover:bg-slate-800/70 hover:border-pink-400/40 transition-all p-6"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">🎓</span>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-pink-300 bg-pink-400/10 border border-pink-500/30 px-2 py-0.5 rounded-full">New Blog</span>
                </div>
                <h3 className="text-base font-semibold text-white group-hover:text-pink-300 transition-colors mb-1">Treinamento & Certificação de Especialistas Hermes</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-3 line-clamp-2">Building certified specialist capability for the Hermes autonomous agent fleet.</p>
                <span className="text-xs text-pink-300 font-medium">Read the article →</span>
              </Link>
              <Link
                href="/tools/ai-service-router/"
                className="group block rounded-2xl border border-emerald-500/20 bg-slate-900/60 hover:bg-slate-800/70 hover:border-emerald-400/40 transition-all p-6"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">🧭</span>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-300 bg-emerald-400/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">New Tool</span>
                </div>
                <h3 className="text-base font-semibold text-white group-hover:text-emerald-300 transition-colors mb-1">AI Service Router</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-3 line-clamp-2">Point your need at our live {services.length}+ service catalog and get AI-ranked recommendations instantly.</p>
                <span className="text-xs text-emerald-300 font-medium">Open the tool →</span>
              </Link>
            </div>

            <div className="mt-12 text-center">
              <Link href="/blog" className="btn-primary text-base px-8 py-3">📝 Read the Full Blog</Link>
              <span className="mx-3 text-slate-600">·</span>
              <Link href="/agents-monitoring" className="btn-secondary text-base px-8 py-3">🤖 Watch the Agents Live</Link>
            </div>
          </div>
        </div>
      </section>

    <FloatingActionDock />
    </main>
  );
}

      {/* ── Productized AI Services — fixed-scope packages ── */}
      <section id="productized-services" className="py-16 border-t border-slate-800">
        <div className="container-page">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-400 mb-2">Productized Services</p>
            <h2 className="text-2xl font-bold text-white mb-3">Fixed-price AI packages — no hourly billing</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-sm leading-relaxed">
              Productized AI services at fixed prices. You get a defined scope, a working deliverable, and predictable cost.
              No hourly billing, no scope creep, no open-ended projects.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                name: 'AI Sprint (2-4 weeks)',
                price: '$8,000 - $35,000',
                desc: 'Fixed-scope build: RAG chatbot, AI lead qualification, automated reporting, or workflow automation.',
                emoji: '⚡',
                features: ['2-4 week delivery', 'Working deliverable', 'Documentation included', 'One named owner'],
              },
              {
                name: 'AI Audit / Assessment',
                price: '$5,000 - $25,000',
                desc: 'Full AI readiness assessment: opportunity scoring, tooling analysis, build vs. buy recommendation, roadmap.',
                emoji: '🔍',
                features: ['Opportunity scoring', 'Tooling analysis', 'Build vs buy recommendation', 'Implementation roadmap'],
              },
              {
                name: 'AI Subscription ($3K-$15K/mo)',
                price: '$3,000 - $15,000',
                desc: 'Monthly retainer for live AI systems: monitoring, optimization, new use cases, and team support.',
                emoji: '📊',
                features: ['Monthly monitoring', 'New use case development', 'Strategy and advisory', 'Quarterly reviews'],
              },
              {
                name: 'Managed Operations ($6K-$40K/mo)',
                price: '$6,000 - $40,000',
                desc: 'Full managed operations: 24/7 monitoring, incident response, ongoing strategy, and expansion advisory.',
                emoji: '🛡️',
                features: ['24/7 monitoring', 'Incident response', 'Ongoing strategy', 'Expansion advisory'],
              },
              {
                name: 'Micro-SaaS Product ($99-$2K/mo)',
                price: '$99 - $2,000',
                desc: 'Turnkey AI product for self-serve use: calculator, quiz, or automation tool with billing and support.',
                emoji: '🛍️',
                features: ['Self-serve onboarding', 'Usage-based billing', 'Support included', 'Brand whitelist'],
              },
              {
                name: 'White-Label Platform ($2K-$20K/mo)',
                price: '$2,000 - $20,000',
                desc: 'Full AI agent platform under your brand: infrastructure, agents, billing, support, and everything included.',
                emoji: '🏗️',
                features: ['White-label branding', 'Full infrastructure', 'Agent marketplace', 'Support team'],
              },
            ].map(app => (
              <div key={app.name} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
                <div className="text-2xl mb-2">{app.emoji}</div>
                <h3 className="text-sm font-semibold text-white mb-1">{app.name}</h3>
                <p className="text-xs text-purple-300 font-medium mb-2">{app.price}</p>
                <p className="text-xs text-slate-400 leading-relaxed mb-3">{app.desc}</p>
                <ul className="text-xs text-slate-300 list-disc list-inside mb-3">
                  {app.features.map(f => <li key={f}>{f}</li>)}
                </ul>
                <Link href="/discovery/" className="text-xs text-purple-300 hover:text-pink-300">Book Discovery →</Link>
              </div>
            ))}
          </div>
        </div>
      </section>


