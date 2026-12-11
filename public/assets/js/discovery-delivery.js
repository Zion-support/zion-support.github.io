'use strict';
// Shared EN/PT/ES/FR/DE Discovery application. No credentials; no paid gate.
const APPMAP = new Map([
  ['Customer support / ticket triage', [['AI Ticket Triage','/ai-ticket-triage/'],['AI Powered Customer Support','/ai-powered-customer-support/']]],
  ['Manual data entry / document processing', [['AI Process Mining','/ai-process-mining/'],['AI Data Warehouse','/ai-data-warehouse/']]],
  ['Reporting & analytics', [['ROI Calculator','/roi-calc/'],['Discovery Report Workbench','/apps/discovery-report-workbench.html']]],
  ['IT operations / incident response', [['Incident Postmortem Writer','/incident-postmortem-writer/'],['Patch Window Planner','/patch-window-planner/'],['Operations & Reliability AI','/apps/operations-reliability-ai-2026.html']]],
  ['Sales & proposal generation', [['Proposal Builder AI','/proposal-builder-ai/'],['Sales Call Analyzer','/sales-call-analyzer/']]],
  ['Finance ops / cost control (FinOps)', [['ROI Calculator','/roi-calc/'],['Automation Pilot Planner','/automation-pilot-planner/']]],
  ['Scheduling / dispatch', [['AI Smart Hands Scheduler','/ai-smart-hands-scheduler/'],['AI Field Service Automation','/ai-field-service-automation/'],['SLA Calculator','/sla-calculator/']]],
  ['Supply chain / logistics', [['Route Optimization AI','/route-optimization-ai/'],['Supplier Risk Radar','/supplier-risk-radar/'],['Demand Sensing Forecaster','/demand-sensing-forecaster/']]],
  ['Compliance & audit evidence', [['AI Compliance Auditor','/ai-compliance-auditor/'],['AI Governance Checklist','/ai-governance-checklist/']]],
  ['Other', [['AI Readiness Assessment','/ai-readiness-assessment/'],['Apps Network','/apps/'],['Network Map','/apps/network.html']]]
]);
const HOURS_UNDER_TWENTY = 15;
const HOURS_TWENTY_TO_EIGHTY = 50;
const HOURS_EIGHTY_TO_TWO_HUNDRED = 140;
const HOURS_TWO_HUNDRED_PLUS = 260;
const HOURVAL = new Map([
 ['Under 20', HOURS_UNDER_TWENTY],
 ['20–80', HOURS_TWENTY_TO_EIGHTY],
 ['80–200', HOURS_EIGHTY_TO_TWO_HUNDRED],
 ['200+', HOURS_TWO_HUNDRED_PLUS],
]);
const SHORT_ANSWER_LIMIT = 120;
const COMPANY_LIMIT = 200;
const HOURS_BAND_LIMIT = 30;
const SYSTEMS_LIMIT = 500;
const GOAL_LIMIT = 1500;
const TIMELINE_LIMIT = 40;
const EMAIL_LIMIT = 254;
const IMMEDIATE_TIMELINE_POINTS = 30;
const QUARTER_TIMELINE_POINTS = 20;
const ILLUSTRATIVE_HOURLY_RATE = 45;
const ILLUSTRATIVE_AUTOMATABLE_SHARE = 0.4;
const DELIVERY_TIMEOUT_MS = 15000;
const DOWNLOAD_CLEANUP_MS = 1000;
const RECOMMENDATION_KINDS={
 en:['Interactive planning tool','Interactive calculator','Documentation / concept','Service page'],
 pt:['Ferramenta de planejamento interativa','Calculadora interativa','Documentação / conceito','Página de serviço'],
 es:['Herramienta de planificación interactiva','Calculadora interactiva','Documentación / concepto','Página de servicio'],
 fr:['Outil de planification interactif','Calculateur interactif','Documentation / concept','Page de service'],
 de:['Interaktives Planungstool','Interaktiver Rechner','Dokumentation / Konzept','Dienstleistungsseite']
};
function recommendationKind(path){
 const language=(document.documentElement?.lang||'en').slice(0,2);
 const kinds=RECOMMENDATION_KINDS[language]||RECOMMENDATION_KINDS.en;
 if(['/automation-pilot-planner/','/apps/discovery-report-workbench.html'].includes(path)) { return kinds[0]; }
 if(['/sla-calculator/','/roi-calc/','/finops-estimator/'].includes(path)) { return kinds[1]; }
 if(path==='/apps/'||path==='/apps/network.html'||path.includes('checklist')||path.includes('assessment')) { return kinds[2]; }
 return kinds[3];
}
const COPY={
 en:{invalid:'Please enter your name, one valid email address, a process and an hours band.',ready:'Report ready. Submitting the same result for email delivery to you and Commercial...',duplicate:'This report was already accepted in this page session. No duplicate was submitted.',accepted:'Accepted by the email service for delivery to you and Commercial. Inbox delivery is not yet confirmed. Check your inbox and spam folder.',failed:'Email acceptance was not confirmed. Copy or download your report or use the manual email fallback. No automatic retry was made.',timeout:'Email confirmation timed out. The request may already have been accepted; check your inbox before submitting again.',offline:'Email confirmation is unavailable. Your report remains available below.',copy:'Copy report',copied:'Copied',copyFail:'Select the report above or download .txt',fallback:'Open email with my report (manual fallback)',summary:'Illustrative monthly capacity value',assumptions:'Assumptions: selected hours band represented by {hours} hours/month; 40% potentially automatable; US$45/hour. Not measured savings, a quote or approval to implement.',next:'Confirm the process owner, baseline and data permissions. Select one low-risk pilot with human review and a stop rule.',free:'Discovery is free. No purchase, meeting or paid engagement is created by this report.',title:'FREE DISCOVERY RESULT',fields:['Name','Email','Company','Industry','Process','Hours/month band','Systems','90-day goal','Timeline','Indicative readiness score'],heuristic:'Self-assessment heuristic, not a technical audit.',apps:'Recommended apps'},
 pt:{invalid:'Informe seu nome, um único e-mail válido, um processo e uma faixa de horas.',ready:'Relatório pronto. Enviando o mesmo resultado para você e Commercial...',duplicate:'Este relatório já foi aceito nesta sessão. Nenhuma duplicata foi enviada.',accepted:'Aceito pelo serviço de e-mail para envio a você e Commercial. A entrega na caixa de entrada ainda não está confirmada. Verifique também o spam.',failed:'A aceitação do e-mail não foi confirmada. Copie ou baixe seu relatório ou use o envio manual. Não houve nova tentativa automática.',timeout:'A confirmação expirou. A solicitação pode já ter sido aceita; verifique sua caixa antes de enviar novamente.',offline:'A confirmação do e-mail está indisponível. Seu relatório continua disponível abaixo.',copy:'Copiar relatório',copied:'Copiado',copyFail:'Selecione o relatório acima ou baixe .txt',fallback:'Abrir e-mail com meu relatório (envio manual)',summary:'Valor ilustrativo da capacidade mensal',assumptions:'Hipóteses: a faixa escolhida representa {hours} horas/mês; 40% potencialmente automatizáveis; US$45/hora. Não são economias medidas, uma cotação ou aprovação de implementação.',next:'Confirme o responsável, a baseline e as permissões de dados. Escolha um piloto de baixo risco, com revisão humana e regra de parada.',free:'O Discovery é gratuito. Este relatório não cria compra, reunião nem contratação paga.',title:'RESULTADO DO DISCOVERY GRATUITO',fields:['Nome','E-mail','Empresa','Setor','Processo','Faixa de horas/mês','Sistemas','Meta em 90 dias','Prazo','Score indicativo de prontidão'],heuristic:'Autoavaliação heurística, não uma auditoria técnica.',apps:'Apps recomendados'},
 es:{invalid:'Indique su nombre, un solo correo válido, un proceso y un rango de horas.',ready:'Informe listo. Enviando el mismo resultado a usted y al equipo comercial...',duplicate:'Este informe ya fue aceptado en esta sesión. No se envió un duplicado.',accepted:'Aceptado por el servicio de correo para usted y el equipo comercial. La entrega en la bandeja todavía no está confirmada. Revise también el spam.',failed:'No se confirmó la aceptación del correo. Copie o descargue el informe o use el envío manual. No hubo reintento automático.',timeout:'La confirmación expiró. La solicitud puede haber sido aceptada; revise su correo antes de volver a enviarla.',offline:'La confirmación del correo no está disponible. Su informe sigue disponible abajo.',copy:'Copiar informe',copied:'Copiado',copyFail:'Seleccione el informe o descargue .txt',fallback:'Abrir correo con mi informe (envío manual)',summary:'Valor ilustrativo de capacidad mensual',assumptions:'Supuestos: el rango elegido representa {hours} horas/mes; 40% potencialmente automatizable; US$45/hora. No son ahorros medidos, una cotización ni aprobación para implementar.',next:'Confirme el responsable, la línea base y los permisos de datos. Elija un piloto de bajo riesgo con revisión humana y una regla de parada.',free:'Discovery es gratuito. Este informe no crea compras, reuniones ni servicios de pago.',title:'RESULTADO DEL DISCOVERY GRATUITO',fields:['Nombre','Correo','Empresa','Sector','Proceso','Rango de horas/mes','Sistemas','Objetivo a 90 días','Plazo','Puntuación indicativa de preparación'],heuristic:'Autoevaluación heurística, no una auditoría técnica.',apps:'Apps recomendadas'},
 fr:{invalid:'Indiquez votre nom, une seule adresse valide, un processus et une plage horaire.',ready:'Rapport prêt. Envoi du même résultat à vous et à notre équipe commerciale...',duplicate:'Ce rapport a déjà été accepté pendant cette session. Aucun doublon envoyé.',accepted:'Accepté par le service de messagerie pour vous et notre équipe commerciale. La réception dans la boîte mail n’est pas encore confirmée. Vérifiez aussi les indésirables.',failed:'L’acceptation du courriel n’est pas confirmée. Copiez ou téléchargez le rapport ou utilisez l’envoi manuel. Aucun nouvel essai automatique.',timeout:'La confirmation a expiré. La demande a peut-être été acceptée ; vérifiez votre boîte avant de renvoyer.',offline:'La confirmation du courriel est indisponible. Votre rapport reste disponible ci-dessous.',copy:'Copier le rapport',copied:'Copié',copyFail:'Sélectionnez le rapport ou téléchargez .txt',fallback:'Ouvrir un courriel avec mon rapport (envoi manuel)',summary:'Valeur illustrative de capacité mensuelle',assumptions:'Hypothèses : la plage choisie représente {hours} heures/mois ; 40 % potentiellement automatisables ; 45 USD/heure. Ce ne sont ni des économies mesurées, ni un devis, ni une autorisation de déploiement.',next:'Confirmez le responsable, la référence initiale et les droits d’accès aux données. Choisissez un pilote à faible risque avec contrôle humain et règle d’arrêt.',free:'Discovery est gratuit. Ce rapport ne crée aucun achat, rendez-vous ou engagement payant.',title:'RÉSULTAT DU DISCOVERY GRATUIT',fields:['Nom','Courriel','Entreprise','Secteur','Processus','Plage d’heures/mois','Systèmes','Objectif à 90 jours','Échéance','Score indicatif de préparation'],heuristic:'Autoévaluation heuristique, pas un audit technique.',apps:'Applications recommandées'},
 de:{invalid:'Geben Sie Ihren Namen, eine gültige E-Mail-Adresse, einen Prozess und einen Stundenbereich an.',ready:'Bericht fertig. Derselbe Bericht wird an Sie und unser Vertriebsteam übermittelt...',duplicate:'Dieser Bericht wurde in dieser Sitzung bereits angenommen. Kein Duplikat wurde gesendet.',accepted:'Vom E-Mail-Dienst für Sie und unser Vertriebsteam angenommen. Der Eingang im Postfach ist noch nicht bestätigt. Prüfen Sie auch den Spam-Ordner.',failed:'Die Annahme der E-Mail wurde nicht bestätigt. Kopieren oder laden Sie den Bericht herunter oder senden Sie ihn manuell. Kein automatischer Wiederholungsversuch.',timeout:'Die Bestätigung hat zu lange gedauert. Die Anfrage könnte bereits angenommen worden sein; prüfen Sie Ihr Postfach vor erneutem Senden.',offline:'Die E-Mail-Bestätigung ist nicht verfügbar. Ihr Bericht bleibt unten verfügbar.',copy:'Bericht kopieren',copied:'Kopiert',copyFail:'Bericht auswählen oder .txt herunterladen',fallback:'E-Mail mit meinem Bericht öffnen (manuell)',summary:'Beispielhafter monatlicher Kapazitätswert',assumptions:'Annahmen: Der gewählte Bereich steht für {hours} Stunden/Monat; 40 % möglicherweise automatisierbar; 45 USD/Stunde. Keine gemessene Einsparung, kein Angebot und keine Freigabe zur Umsetzung.',next:'Bestätigen Sie Verantwortliche, Ausgangswerte und Datenberechtigungen. Wählen Sie einen risikoarmen Pilot mit menschlicher Prüfung und Abbruchregel.',free:'Discovery ist kostenlos. Dieser Bericht erstellt keinen Kauf, Termin oder kostenpflichtigen Auftrag.',title:'ERGEBNIS DES KOSTENLOSEN DISCOVERY',fields:['Name','E-Mail','Unternehmen','Branche','Prozess','Stundenbereich/Monat','Systeme','90-Tage-Ziel','Zeitraum','Indikativer Bereitschaftswert'],heuristic:'Heuristische Selbsteinschätzung, kein technisches Audit.',apps:'Empfohlene Apps'}
};
const locale=(document.documentElement?.lang||'en').slice(0,2);
const t=COPY[locale]||COPY.en;
let discoveryPending=false;
const acceptedReports=new Set();
const uncertainReports=new Set();
const uncertainDeliveryCopy={
 en:'Previous delivery is unconfirmed. To prevent duplicates, this report will not be resubmitted on this page. Check your inbox or contact Commercial before trying again.',
 pt:'A entrega anterior não foi confirmada. Para evitar duplicatas, este relatório não será reenviado nesta página. Verifique sua caixa ou contate Commercial antes de tentar novamente.',
 es:'La entrega anterior no está confirmada. Para evitar duplicados, este informe no se reenviará en esta página. Revise su correo o contacte al equipo comercial antes de volver a intentarlo.',
 fr:'La livraison précédente n’est pas confirmée. Pour éviter les doublons, ce rapport ne sera pas renvoyé sur cette page. Vérifiez votre boîte mail ou contactez notre équipe commerciale avant de réessayer.',
 de:'Die vorherige Zustellung ist unbestätigt. Um Duplikate zu vermeiden, wird dieser Bericht auf dieser Seite nicht erneut gesendet. Prüfen Sie Ihr Postfach oder kontaktieren Sie unser Vertriebsteam.'
};
function cleanAnswer(value,limit){return String(value||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit);}
function publicPageUrl(value,originOnly=false){try{const u=new URL(value);return /^https?:$/.test(u.protocol)?u.origin+(originOnly?'':u.pathname):'';}catch{return '';}}
function readAnswers(raw) {
 return {
  name: cleanAnswer(raw.name, SHORT_ANSWER_LIMIT),
  email: String(raw.email || '').trim(),
  company: cleanAnswer(raw.company, COMPANY_LIMIT),
  industry: cleanAnswer(raw.industry, SHORT_ANSWER_LIMIT),
  process: cleanAnswer(raw.process, SHORT_ANSWER_LIMIT),
  hours: cleanAnswer(raw.hours, HOURS_BAND_LIMIT),
  systems: cleanAnswer(raw.systems, SYSTEMS_LIMIT),
  goal: cleanAnswer(raw.goal, GOAL_LIMIT),
  timeline: cleanAnswer(raw.timeline, TIMELINE_LIMIT),
 };
}
function validAnswers(f) {
 return f.name && f.email.length <= EMAIL_LIMIT
  && /^[^\s@,;<>"\\]+@[^\s@,;<>"\\]+\.[^\s@,;<>"\\]+$/.test(f.email)
  && APPMAP.has(f.process) && HOURVAL.has(f.hours);
}
function reportScore(hours, f) {
 const timelinePoints = f.timeline === 'Immediately' ? IMMEDIATE_TIMELINE_POINTS
  : f.timeline === 'This quarter' ? QUARTER_TIMELINE_POINTS : 10;
 return Math.min(100, Math.round(hours / 3) + timelinePoints
  + (f.systems ? 10 : 0) + (f.goal ? 10 : 0));
}
function recordDeliveryResult(response, result, fingerprint, status) {
 if (response.ok && (result.success === true || result.success === 'true')) {
  acceptedReports.add(fingerprint);
  status.textContent = t.accepted;
  return;
 }
 if (result.success !== false && result.success !== 'false') {
  uncertainReports.add(fingerprint);
 }
 status.textContent = t.failed;
}
document.getElementById('dform').addEventListener('submit',async function(e){
 e.preventDefault();
 if (discoveryPending) { return; }
 const form=e.target,errors=document.getElementById('form-errors');errors.hidden=true;
 if (!form.reportValidity()) { return; }
 const raw=Object.fromEntries(new FormData(form).entries());
 if (raw._honey) { return; }
 const f = readAnswers(raw);
 if (!validAnswers(f)) {
  errors.textContent = t.invalid;
  errors.hidden = false;
  return;
 }
 const qp=new URLSearchParams(location.search),attribution={};
 for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
  attribution[key] = cleanAnswer(qp.get(key), SHORT_ANSWER_LIMIT);
 }
 const sourceUrlField = 'source_url';
 attribution[sourceUrlField] = publicPageUrl(location.href);
 attribution.referrer = publicPageUrl(document.referrer, true);
 const hrs=HOURVAL.get(f.hours),score=reportScore(hrs, f);
 const savings=(hrs * ILLUSTRATIVE_HOURLY_RATE * ILLUSTRATIVE_AUTOMATABLE_SHARE).toLocaleString(locale==='pt'?'pt-BR':locale,{style:'currency',currency:'USD',maximumFractionDigits:0});
 const apps=APPMAP.get(f.process),assumptions=t.assumptions.replace('{hours}',hrs);
 // The display text of selected options is translated; canonical values stay stable.
 const selectedText=name=>{const el=document.querySelector?.('[name="'+name+'"]');return el?.selectedOptions?.[0]?.textContent||f[name]||'—';};
 const values=[f.name,f.email,f.company||'—',selectedText('industry'),selectedText('process'),selectedText('hours'),f.systems||'—',f.goal||'—',selectedText('timeline'),score+'/100'];
 const summary=t.title+'\n'+t.fields.map((label,i)=>label+': '+values[i]).join('\n')+'\n'+t.heuristic+'\n'+t.summary+': '+savings+'\n'+assumptions+'\n'+t.next+'\n'+t.apps+':\n'+apps.map(a=>a[0]+' — '+recommendationKind(a[1])+' https://ziontechgroup.com'+a[1]).join('\n')+'\nhttps://ziontechgroup.com/apps/discovery-report-workbench.html\nhttps://ziontechgroup.com/apps/free-discovery-to-pilot-guide.html\n'+t.free+'\nAttribution: '+JSON.stringify(attribution);
 window.__zionDiscoveryReport=summary;
 document.getElementById('rscore').textContent=score;document.getElementById('rbar').style.width=score+'%';
 document.getElementById('rsummary').textContent=f.company+' — '+selectedText('process')+'. '+t.summary+': '+savings+'. '+assumptions;
 const list=document.getElementById('rapps');list.replaceChildren();
 for(const [name,path] of apps){const item=document.createElement('li'),link=document.createElement('a'),kind=document.createElement('span');link.href=path;link.textContent=name;kind.className='recommendation-kind';kind.textContent=' — '+recommendationKind(path);item.appendChild(link);item.appendChild(kind);list.appendChild(item);}
 document.getElementById('rnext').textContent=t.next;
 document.getElementById('report-text').textContent=summary;
 const cc=f.email.toLowerCase()==='commercial@ziontechgroup.com'?'':f.email;
 const fallback=document.createElement('a');fallback.className='btn alt';fallback.href='mailto:commercial@ziontechgroup.com?cc='+encodeURIComponent(cc)+'&subject='+encodeURIComponent(t.title+' — '+f.name)+'&body='+encodeURIComponent(summary);fallback.textContent=t.fallback;
 document.getElementById('email-fallback').replaceChildren(fallback);
 document.getElementById('result').style.display='block';document.getElementById('result').scrollIntoView({behavior:'smooth'});document.getElementById('copy-report').textContent=t.copy;
 const status=document.getElementById('rsent'),fingerprint=JSON.stringify(f);
 if(acceptedReports.has(fingerprint)){status.textContent=t.duplicate;return;}
 if(uncertainReports.has(fingerprint)){status.textContent=uncertainDeliveryCopy[locale]||uncertainDeliveryCopy.en;return;}
 status.textContent=t.ready;discoveryPending=true;
 const button=document.getElementById('submit-report');button.disabled=true;form.setAttribute('aria-busy','true');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),DELIVERY_TIMEOUT_MS);
 try{
  const headers = Object.fromEntries([
   ['Content-Type', 'application/json'],
   ['Accept', 'application/json'],
  ]);
  // FormSubmit option names and report fields are part of the delivery contract.
  const deliveryFields = Object.fromEntries([
   ['_subject', 'Free Discovery result — ' + f.name],
   ['_cc', cc],
   ['_replyto', f.email],
   ['_captcha', 'false'],
   ['_template', 'box'],
  ]);
  const versionField = 'report_version';
  const payload = {
   ...deliveryFields,
   name: f.name,
   email: f.email,
   company: f.company || '—',
   industry: f.industry,
   score,
   ...attribution,
   event: 'discovery_submit',
   [versionField]: '2026-10-08-client-commercial',
   language: locale,
   message: summary,
  };
  const r = await fetch('https://formsubmit.co/ajax/commercial@ziontechgroup.com', {
   method: 'POST',
   signal: controller.signal,
   headers,
   body: JSON.stringify(payload),
  });
  let j;try{j=await r.json();}catch(err){if (err.name !== 'SyntaxError') { throw err; }uncertainReports.add(fingerprint);status.textContent=t.failed;return;}
  recordDeliveryResult(r, j, fingerprint, status);
 }catch(err){uncertainReports.add(fingerprint);status.textContent=err.name==='AbortError'?t.timeout:t.offline;}
 finally{clearTimeout(timeout);discoveryPending=false;button.disabled=false;form.setAttribute('aria-busy','false');}
});
document.getElementById('copy-report').addEventListener('click',async function(){const txt=window.__zionDiscoveryReport||'';if (!txt) { return; }try{await navigator.clipboard.writeText(txt);this.textContent=t.copied;}catch{this.textContent=t.copyFail;}});
document.getElementById('download-report').addEventListener('click',function(){const txt=window.__zionDiscoveryReport||'';if (!txt) { return; }const url=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='zion-discovery-report.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),DOWNLOAD_CLEANUP_MS);});
// release-marker: fair-discovery-verified-recommendations-2026-10-10
