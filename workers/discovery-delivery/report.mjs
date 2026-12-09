// Versioned, server-owned recommendations. No caller-provided email body or links.
export const QUESTIONS = Object.freeze({
  industry: ['field-service', 'healthcare', 'finance', 'energy', 'retail', 'other'],
  challenge: ['support', 'sla', 'costs', 'sales', 'data'],
  size: ['1-10', '11-100', '101-1000', '1000+'],
  speed: ['days', 'weeks', 'quarter'],
  aiuse: ['none', 'some', 'many'],
  outcome: ['save-time', 'cut-costs', 'grow-revenue', 'reduce-risk'],
  deploy: ['saas', 'cloud', 'onprem'],
});

export const RESOURCES = Object.freeze({
  'field-service': [['Field Visit Handoff Checklist', '/zion-app-network/field-visit-handoff-2026.html'], ['Field Service Automation Services', '/ai-field-service-automation/']],
  healthcare: [['AI Readiness Assessment Service', '/ai-readiness-assessment/']],
  finance: [['FinOps Consulting', '/finops-consulting/'], ['Illustrative AI ROI Calculator', '/roi-calculator/']],
  energy: [['Energy Optimization Services', '/ai-energy-optimization/'], ['Cloud Cost Optimization Overview', '/apps/cloud-cost-optimizer.html']],
  retail: [['AI Lead Generation Services', '/ai-lead-generation/']],
  other: [['Zion Tools and Guides Catalog', '/zion-app-network/'], ['Full Service Catalog', '/services/']],
  support: [['Customer Support Automation Services', '/ai-powered-customer-support/'], ['Observability and Incident Management Services', '/ai-observability-and-incident-management/']],
  sla: [['Observability and Incident Management Services', '/ai-observability-and-incident-management/'], ['Incident Response and Review Services', '/ai-incident-response/']],
  costs: [['FinOps Consulting', '/finops-consulting/'], ['Cloud Cost Optimization Overview', '/apps/cloud-cost-optimizer.html']],
  sales: [['AI Lead Generation Services', '/ai-lead-generation/'], ['Lead Scoring Planning Guide', '/lead-score-copilot/']],
  data: [['AI Readiness Assessment Service', '/ai-readiness-assessment/'], ['Manual AI Readiness Guide', '/ai-readiness-framework/']],
});

export const LOCALES = Object.freeze({
  pt: { kinds: ['Ferramenta', 'Guia ou catálogo', 'Serviço'], subject: 'Seu Discovery gratuito — Zion Tech Group', note: 'O Discovery é gratuito. Estes recursos são sugestões iniciais, não ativam integrações nem reservam técnicos. Responda a este e-mail para conversar com o Commercial sobre o próximo passo. Reuniões e serviços pagos são opcionais.' },
  en: { kinds: ['Tool', 'Guide or catalog', 'Service'], subject: 'Your free Discovery — Zion Tech Group', note: 'Discovery is free. These resources are starting points; they do not activate integrations or book technicians. Reply to this email to discuss the next step with Commercial. Meetings and paid services are optional.' },
  es: { kinds: ['Herramienta', 'Guía o catálogo', 'Servicio'], subject: 'Su Discovery gratuito — Zion Tech Group', note: 'El Discovery es gratuito. Estos recursos son sugerencias iniciales; no activan integraciones ni reservan técnicos. Responda a este correo para conversar con el equipo Comercial. Las reuniones y los servicios de pago son opcionales.' },
  fr: { kinds: ['Outil', 'Guide ou catalogue', 'Service'], subject: 'Votre Discovery gratuit — Zion Tech Group', note: 'Le Discovery est gratuit. Ces ressources sont des pistes initiales ; elles ne déclenchent aucune intégration ni réservation de technicien. Répondez à ce courriel pour échanger avec notre équipe Commercial. Les réunions et prestations payantes restent facultatives.' },
  de: { kinds: ['Werkzeug', 'Leitfaden oder Katalog', 'Dienstleistung'], subject: 'Ihr kostenloser Discovery — Zion Tech Group', note: 'Discovery ist kostenlos. Diese Ressourcen sind erste Anregungen; sie aktivieren keine Integration und buchen keine Techniker. Antworten Sie auf diese E-Mail, um den nächsten Schritt mit dem Vertrieb zu besprechen. Besprechungen und kostenpflichtige Leistungen sind optional.' },
});

export function recommendedResources(industry, challenge) {
  const ranked = [...RESOURCES[challenge], ...RESOURCES[industry]];
  const seen = new Set();
  const picks = ranked.filter((resource) => {
    if (seen.has(resource[1])) return false;
    seen.add(resource[1]);
    return true;
  });
  const catalog = RESOURCES.other[0];
  if (ranked.length >= 3 && picks.length < 3 && !seen.has(catalog[1])) picks.push(catalog);
  return picks.slice(0, 4);
}

export function recommendationKind(path, locale) {
  const kinds = LOCALES[locale].kinds;
  if (/^\/(?:pt\/|es\/|fr\/|de\/)?(?:roi-calc|roi-calculator|sla-calculator)\//.test(path)) return kinds[0];
  if (['/apps/', '/zion-app-network/', '/lead-score-copilot/', '/ai-readiness-framework/'].some((part) => path.includes(part))) return kinds[1];
  return kinds[2];
}

export function buildSummary(input) {
  const lines = recommendedResources(input.industry, input.challenge).map(([title, path]) =>
    '- [' + recommendationKind(path, input.locale) + '] ' + title + ': https://ziontechgroup.com' + path);
  return [
    'FREE AI DISCOVERY', 'Name: ' + input.name, 'Email: ' + input.email,
    'Industry: ' + input.industry, 'Challenge: ' + input.challenge, 'Size: ' + input.size,
    'Speed: ' + input.speed, 'AI usage: ' + input.aiuse, 'Outcome: ' + input.outcome,
    'Deploy: ' + input.deploy, '', 'Recommended resources:', ...lines,
  ].join('\n');
}
