#!/usr/bin/env node
/**
 * Zion Apps Network — static page generator.
 *
 * Emits one consistent, interlinked app page per app in every available
 * language (EN, PT-BR, ES, FR, DE) into public/, plus the matching hub and
 * sitemap entries. public/ is the source of truth for GitHub Pages
 * (scripts/prepare-pages-out.sh copies it verbatim into the Pages artifact).
 *
 * Usage:
 *   node scripts/generate-apps-network-pages.mjs
 *
 * Idempotent: re-running rewrites the same files. No network access.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');

const LANGS = [
  { code: 'en', prefix: '', htmlLang: 'en', name: 'English' },
  { code: 'pt', prefix: 'pt/', htmlLang: 'pt-BR', name: 'Português (BR)' },
  { code: 'es', prefix: 'es/', htmlLang: 'es', name: 'Español' },
  { code: 'fr', prefix: 'fr/', htmlLang: 'fr', name: 'Français' },
  { code: 'de', prefix: 'de/', htmlLang: 'de', name: 'Deutsch' },
];

const GROUP_LABEL = {
  en: { money: 'Money & FinOps', ops: 'Operations & reliability', govern: 'Governance & bids', work: 'Work & briefs', ai: 'AI & automation', field: 'Field & support', hub: 'Hub & CRM' },
  pt: { money: 'Dinheiro & FinOps', ops: 'Operações & confiabilidade', govern: 'Governança & licitações', work: 'Trabalho & briefs', ai: 'IA & automação', field: 'Campo & suporte', hub: 'Hub & CRM' },
  es: { money: 'Dinero & FinOps', ops: 'Operaciones & fiabilidad', govern: 'Gobernanza & licitaciones', work: 'Trabajo & briefs', ai: 'IA & automatización', field: 'Campo & soporte', hub: 'Hub & CRM' },
  fr: { money: 'Argent & FinOps', ops: 'Opérations & fiabilité', govern: 'Gouvernance & appels d\'offres', work: 'Travail & briefs', ai: 'IA & automatisation', field: 'Terrain & support', hub: 'Hub & CRM' },
  de: { money: 'Geld & FinOps', ops: 'Betrieb & Zuverlässigkeit', govern: 'Governance & Ausschreibungen', work: 'Arbeit & Briefs', ai: 'KI & Automatisierung', field: 'Field & Support', hub: 'Hub & CRM' },
};

const T = {
  en: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Production-ready AI, FinOps, security, operations and field-service apps — every one interlinked with its siblings, so you never hit a dead end. Free to try, no credit card.",
    hubDescription: "Zion Apps Network: interlinked AI, FinOps, security, operations and field-service apps. Free to try, no credit card.",
    statApps: "published apps",
    statLinks: "internal interlinks",
    statCategories: "categories",
    statLanguages: "languages",
    whatItDoes: 'What it does',
    capabilities: 'Key capabilities',
    whenToUse: 'When to use it',
    related: 'Related apps in this network',
    relatedHint: 'Every app interlinks its siblings — no dead ends inside the network.',
    ctaTitle: 'Need this running in production?',
    ctaBody: 'Use the free online questionnaire to see up to four recommendations and request an email summary. If useful, define a pilot with measurable success criteria.',
    ctaPrimary: 'Start Free Discovery',
    ctaSecondary: 'View pricing',
    hubLink: 'Apps Network hub',
    allApps: 'All apps',
    langSwitch: 'Language',
    updated: 'Published',
    free: 'Free to use',
    noCard: 'No credit card',
    interlinked: 'Interlinked',
  },
  pt: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Apps de IA, FinOps, segurança, operações e campo — todos interligados aos seus pares, para que nunca haja um caminho sem saída. Gratuito para experimentar, sem cartão de crédito.",
    hubDescription: "Zion Apps Network: apps de IA, FinOps, segurança, operações e campo interligados. Gratuito, sem cartão de crédito.",
    statApps: "apps publicados",
    statLinks: "interligações internas",
    statCategories: "categorias",
    statLanguages: "idiomas",
    whatItDoes: 'O que faz',
    capabilities: 'Principais capacidades',
    whenToUse: 'Quando usar',
    related: 'Apps relacionados nesta rede',
    relatedHint: 'Cada app se interliga aos seus pares — sem caminhos sem saída na rede.',
    ctaTitle: 'Precisa disto em produção?',
    ctaBody: 'Responda ao questionário online gratuito para ver até quatro recomendações e solicitar um resumo por e-mail. Se fizer sentido, defina um piloto com critérios de sucesso mensuráveis.',
    ctaPrimary: 'Começar Discovery gratuita',
    ctaSecondary: 'Ver preços',
    hubLink: 'Hub da Apps Network',
    allApps: 'Todos os apps',
    langSwitch: 'Idioma',
    updated: 'Publicado',
    free: 'Gratuito para usar',
    noCard: 'Sem cartão de crédito',
    interlinked: 'Interligado',
  },
  es: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Apps de IA, FinOps, seguridad, operaciones y campo — todas interconectadas con sus hermanas, para que nunca haya un callejón sin salida. Gratis para probar, sin tarjeta de crédito.",
    hubDescription: "Zion Apps Network: apps de IA, FinOps, seguridad, operaciones y campo interconectadas. Gratis, sin tarjeta de crédito.",
    statApps: "apps publicadas",
    statLinks: "interconexiones internas",
    statCategories: "categorías",
    statLanguages: "idiomas",
    whatItDoes: 'Qué hace',
    capabilities: 'Capacidades clave',
    whenToUse: 'Cuándo usarlo',
    related: 'Apps relacionadas en esta red',
    relatedHint: 'Cada app se interconecta con sus hermanas — sin callejones sin salida en la red.',
    ctaTitle: '¿Necesita esto en producción?',
    ctaBody: 'Responda al cuestionario gratuito en línea para ver hasta cuatro recomendaciones y solicitar un resumen por correo. Si le resulta útil, defina un piloto con criterios de éxito medibles.',
    ctaPrimary: 'Empezar Discovery gratuito',
    ctaSecondary: 'Ver precios',
    hubLink: 'Hub de Apps Network',
    allApps: 'Todas las apps',
    langSwitch: 'Idioma',
    updated: 'Publicado',
    free: 'Gratis',
    noCard: 'Sin tarjeta de crédito',
    interlinked: 'Interconectado',
  },
  fr: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Apps IA, FinOps, sécurité, opérations et terrain — toutes interconnectées à leurs partenaires, pour qu'il n'y ait jamais d'impasse. Gratuit pour essayer, sans carte de crédit.",
    hubDescription: "Zion Apps Network : apps IA, FinOps, sécurité, opérations et terrain interconnectées. Gratuit, sans carte de crédit.",
    statApps: "apps publiées",
    statLinks: "interconnexions internes",
    statCategories: "catégories",
    statLanguages: "langues",
    whatItDoes: 'Ce qu\'il fait',
    capabilities: 'Capacités clés',
    whenToUse: 'Quand l\'utiliser',
    related: 'Apps liées dans ce réseau',
    relatedHint: 'Chaque app s\'interconnecte à ses partenaires — aucune impasse dans le réseau.',
    ctaTitle: 'Besoin de ceci en production ?',
    ctaBody: 'Répondez au questionnaire gratuit en ligne pour voir jusqu’à quatre recommandations et demander un résumé par e-mail. Si cela vous est utile, définissez un pilote avec des critères de réussite mesurables.',
    ctaPrimary: 'Démarrer le Discovery gratuit',
    ctaSecondary: 'Voir les tarifs',
    hubLink: 'Hub Apps Network',
    allApps: 'Toutes les apps',
    langSwitch: 'Langue',
    updated: 'Publié',
    free: 'Gratuit',
    noCard: 'Sans carte de crédit',
    interlinked: 'Interconnecté',
  },
  de: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Produktionsreife KI-, FinOps-, Sicherheits-, Betriebs- und Field-Apps — alle mit ihren Geschwistern vernetzt, damit es keine Sackgassen gibt. Kostenlos ausprobierbar, ohne Kreditkarte.",
    hubDescription: "Zion Apps Network: vernetzte KI-, FinOps-, Sicherheits-, Betriebs- und Field-Apps. Kostenlos, ohne Kreditkarte.",
    statApps: "veröffentlichte Apps",
    statLinks: "interne Verlinkungen",
    statCategories: "Kategorien",
    statLanguages: "Sprachen",
    whatItDoes: 'Was es tut',
    capabilities: 'Kernfunktionen',
    whenToUse: 'Wann es sinnvoll ist',
    related: 'Verbundene Apps in diesem Netz',
    relatedHint: 'Jede App verlinkt ihre Geschwister — keine Sackgassen im Netz.',
    ctaTitle: 'Brauchen Sie das in Produktion?',
    ctaBody: 'Beantworten Sie den kostenlosen Online-Fragebogen, um bis zu vier Empfehlungen zu sehen und eine Zusammenfassung per E-Mail anzufordern. Bei Bedarf können Sie ein Pilotprojekt mit messbaren Erfolgskriterien planen.',
    ctaPrimary: 'Kostenloses Discovery starten',
    ctaSecondary: 'Preise ansehen',
    hubLink: 'Apps Network Hub',
    allApps: 'Alle Apps',
    langSwitch: 'Sprache',
    updated: 'Veröffentlicht',
    free: 'Kostenlos nutzbar',
    noCard: 'Ohne Kreditkarte',
    interlinked: 'Vernetzt',
  },
};

export { LANGS, GROUP_LABEL, T, PUBLIC, ROOT };
