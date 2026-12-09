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
    hubLede: "Compare cloud costs, document a hardware return or plan a support workflow. Each entry links to related resources. Use the free online Discovery questionnaire to describe a project that needs implementation support.",
    hubDescription: "Explore AI and IT tools, calculators, guides and services. Find related resources by task or describe your project through free online Discovery.",
    statApps: "catalog entries",
    statLinks: "internal interlinks",
    statCategories: "categories",
    statLanguages: "languages",
    whatItDoes: 'What it does',
    capabilities: 'Key capabilities',
    whenToUse: 'When to use it',
    related: 'Related apps in this network',
    relatedHint: 'Every app interlinks its siblings — no dead ends inside the network.',
    ctaTitle: 'Need this running in production?',
    ctaBody: 'Start with a free online Discovery to map a workflow, review your results, and choose apps to test. You can explore paid plans if you need implementation support.',
    ctaPrimary: 'Start Free Discovery',
    ctaSecondary: 'View pricing',
    hubLink: 'Apps Network hub',
    allApps: 'All apps',
    categoryApp: 'app',
    categoryApps: 'apps',
    langSwitch: 'Language',
    updated: 'Published',
    free: 'Free to use',
    noCard: 'No credit card',
    interlinked: 'Interlinked',
  },
  pt: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Compare custos de nuvem, documente a devolução de um equipamento ou planeje o atendimento. Cada entrada traz recursos relacionados. Se precisar de ajuda para implementar um projeto, descreva-o no Discovery online gratuito.",
    hubDescription: "Explore ferramentas de IA e TI, calculadoras, guias e serviços. Encontre recursos por tarefa ou descreva seu projeto no Discovery online gratuito.",
    statApps: "recursos no catálogo",
    statLinks: "interligações internas",
    statCategories: "categorias",
    statLanguages: "idiomas",
    whatItDoes: 'O que faz',
    capabilities: 'Principais capacidades',
    whenToUse: 'Quando usar',
    related: 'Apps relacionados nesta rede',
    relatedHint: 'Cada app se interliga aos seus pares — sem caminhos sem saída na rede.',
    ctaTitle: 'Precisa disto em produção?',
    ctaBody: 'Responda ao Discovery gratuito online para mapear um processo, receber recomendações e escolher quais aplicativos testar. Você pode solicitar apoio à implantação depois.',
    ctaPrimary: 'Iniciar o Discovery gratuito',
    ctaSecondary: 'Ver preços',
    hubLink: 'Hub da Apps Network',
    allApps: 'Todos os apps',
    categoryApp: 'app',
    categoryApps: 'apps',
    langSwitch: 'Idioma',
    updated: 'Publicado',
    free: 'Gratuito para usar',
    noCard: 'Sem cartão de crédito',
    interlinked: 'Interligado',
  },
  es: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Compara costes de nube, documenta la devolución de un equipo o planifica la atención al cliente. Cada entrada enlaza con recursos relacionados. Si necesitas ayuda para implementar un proyecto, descríbelo en el Discovery gratuito en línea.",
    hubDescription: "Explora herramientas de IA y TI, calculadoras, guías y servicios. Encuentra recursos por tarea o describe tu proyecto en el Discovery gratuito en línea.",
    statApps: "recursos del catálogo",
    statLinks: "interconexiones internas",
    statCategories: "categorías",
    statLanguages: "idiomas",
    whatItDoes: 'Qué hace',
    capabilities: 'Capacidades clave',
    whenToUse: 'Cuándo usarlo',
    related: 'Apps relacionadas en esta red',
    relatedHint: 'Cada app se interconecta con sus hermanas — sin callejones sin salida en la red.',
    ctaTitle: '¿Necesita esto en producción?',
    ctaBody: 'Complete el Discovery gratuito en línea para describir un proceso, revisar las recomendaciones y elegir qué aplicaciones probar. Puede solicitar ayuda para la implantación más adelante.',
    ctaPrimary: 'Empezar Discovery gratuito',
    ctaSecondary: 'Ver precios',
    hubLink: 'Hub de Apps Network',
    allApps: 'Todas las apps',
    categoryApp: 'aplicación',
    categoryApps: 'aplicaciones',
    langSwitch: 'Idioma',
    updated: 'Publicado',
    free: 'Gratis',
    noCard: 'Sin tarjeta de crédito',
    interlinked: 'Interconectado',
  },
  fr: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Comparez les coûts du cloud, documentez un retour de matériel ou organisez le traitement des demandes. Chaque fiche propose des ressources associées. Si votre projet nécessite un accompagnement, décrivez-le dans le questionnaire Discovery gratuit en ligne.",
    hubDescription: "Explorez des outils d’IA et d’informatique, des calculateurs, des guides et des services. Retrouvez des ressources par tâche ou décrivez votre projet dans le Discovery gratuit en ligne.",
    statApps: "ressources au catalogue",
    statLinks: "interconnexions internes",
    statCategories: "catégories",
    statLanguages: "langues",
    whatItDoes: 'Ce qu\'il fait',
    capabilities: 'Capacités clés',
    whenToUse: 'Quand l\'utiliser',
    related: 'Apps liées dans ce réseau',
    relatedHint: 'Chaque app s\'interconnecte à ses partenaires — aucune impasse dans le réseau.',
    ctaTitle: 'Besoin de ceci en production ?',
    ctaBody: 'Remplissez gratuitement le questionnaire Discovery en ligne pour décrire un processus, consulter les recommandations et choisir les applications à tester. Vous pourrez ensuite demander une aide à la mise en œuvre.',
    ctaPrimary: 'Démarrer le Discovery gratuit',
    ctaSecondary: 'Voir les tarifs',
    hubLink: 'Hub Apps Network',
    allApps: 'Toutes les apps',
    categoryApp: 'application',
    categoryApps: 'applications',
    langSwitch: 'Langue',
    updated: 'Publié',
    free: 'Gratuit',
    noCard: 'Sans carte de crédit',
    interlinked: 'Interconnecté',
  },
  de: {
    taglinePrefix: 'Zion Apps Network',
    hubLede: "Vergleichen Sie Cloud-Kosten, dokumentieren Sie eine Geräterückgabe oder planen Sie einen Supportablauf. Jeder Eintrag verweist auf passende Ressourcen. Wenn Sie Unterstützung bei der Umsetzung brauchen, beschreiben Sie Ihr Projekt im kostenlosen Online-Fragebogen.",
    hubDescription: "Entdecken Sie KI- und IT-Werkzeuge, Rechner, Leitfäden und Services. Finden Sie passende Ressourcen oder schildern Sie Ihr Projekt im kostenlosen Online-Fragebogen.",
    statApps: "Katalogeinträge",
    statLinks: "interne Verlinkungen",
    statCategories: "Kategorien",
    statLanguages: "Sprachen",
    whatItDoes: 'Was es tut',
    capabilities: 'Kernfunktionen',
    whenToUse: 'Wann es sinnvoll ist',
    related: 'Verbundene Apps in diesem Netz',
    relatedHint: 'Jede App verlinkt ihre Geschwister — keine Sackgassen im Netz.',
    ctaTitle: 'Brauchen Sie das in Produktion?',
    ctaBody: 'Beschreiben Sie im kostenlosen Online-Fragebogen einen Arbeitsablauf. Anhand der Empfehlungen können Sie passende Apps zum Testen auswählen und bei Bedarf Unterstützung für die Umsetzung anfragen.',
    ctaPrimary: 'Kostenloses Discovery starten',
    ctaSecondary: 'Preise ansehen',
    hubLink: 'Apps Network Hub',
    allApps: 'Alle Apps',
    categoryApp: 'App',
    categoryApps: 'Apps',
    langSwitch: 'Sprache',
    updated: 'Veröffentlicht',
    free: 'Kostenlos nutzbar',
    noCard: 'Ohne Kreditkarte',
    interlinked: 'Vernetzt',
  },
};

export { LANGS, GROUP_LABEL, T, PUBLIC, ROOT };
