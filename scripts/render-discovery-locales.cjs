'use strict';
// Render the same reviewed questionnaire and delivery state machine in five languages.
// No form submissions, remote calls, or generated marketing promises occur at build time.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const origin = 'https://ziontechgroup.com';
const turnstileSiteKey = '0x4AAAAAAGmwhIfI2wdrk5VT';
const languages = {en:'English',pt:'Português',es:'Español',fr:'Français',de:'Deutsch'};
const lang = l => l === 'pt' ? 'pt-BR' : l;
const route = l => l === 'pt' ? '/discovery/' : '/'+l+'/discovery/';
const app = l => (l === 'en' ? '/' : '/'+l+'/')+'apps/';
const htmlEntities = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
]);
const esc = s => String(s).replace(/[&<>"']/g, c => htmlEntities.get(c));
const C = {
 en:{title:'Free online AI & IT Discovery',intro:'Choose the process you want to improve. Answer seven business questions, see up to four suggested resources and request an email copy. No payment or meeting is required.',home:'Home',catalog:'Tools and guides',start:'Start free Discovery',section:'Your priorities',contact:'Where should we send your summary?',name:'Your name',email:'Work email',submit:'See recommendations and request an email',notice:'When you submit, Zion processes your name, email and answers and uses Resend to request the same summary for you and commercial@ziontechgroup.com. Cloudflare checks the security challenge. Service acceptance does not confirm inbox delivery. This browser saves only a request reference and status to prevent duplicates, without saving the report or your contact details.',how:'What happens next',steps:['Recommendations appear on this page based on your industry and challenge. They are starting points for your own review.','Tools, planning guides and service pages are labelled separately. A recommendation does not activate an integration or book a technician.','Continue by email if you want to discuss scope, costs or implementation. A meeting and any paid services are optional.'],related:'Continue with a practical guide',links:['Choose your first measurable improvement','Plan a field visit','Prepare an IT operations plan'],limits:'Use a brief description of your business context. Do not enter passwords, medical information or confidential customer records. Detailed ROI and implementation plans require additional information.',questions:['What is your industry?','What is your biggest challenge?','How large is your company?','When would you like results?','Do you already use AI tools?','What is the priority outcome?','Which deployment approach do you prefer?'],answers:[['Field service / MSP','Healthcare','Finance / FinOps','Energy','Retail / e-commerce','Other'],['Support workload','SLA / reliability','Cloud and operating costs','Sales and lead generation','Data and reporting'],['1–10','11–100','101–1,000','1,000+'],['Days','Weeks','This quarter'],['Not yet','Some','Many'],['Save time','Reduce costs','Grow revenue','Reduce risk'],['SaaS','Our cloud','On-premises / hybrid']],ui:['Your suggested resources','Send these results manually',' Resubmission blocked for this same request.','Acceptance could not be confirmed. The request may have been received; no automatic retry will be made. Check your email before sending manually.','Requesting the email…','Request accepted by the email service. Delivery to the customer and Commercial inboxes has not been confirmed.','The service rejected the request. You may try again or send it manually.','Tool','Guide or catalog','Service']},
 es:{title:'Discovery de IA y TI gratuito y en línea',intro:'Elija el proceso que quiere mejorar. Responda siete preguntas, vea hasta cuatro recursos sugeridos y solicite una copia por correo. No se requiere pago ni reunión.',home:'Inicio',catalog:'Herramientas y guías',start:'Iniciar Discovery gratuito',section:'Sus prioridades',contact:'¿Dónde enviamos el resumen?',name:'Su nombre',email:'Correo profesional',submit:'Ver las recomendaciones y solicitar una copia por correo',notice:'Al enviar, Zion procesa su nombre, correo y respuestas y utiliza Resend para solicitar el mismo resumen para usted y commercial@ziontechgroup.com. Cloudflare verifica el desafío de seguridad. La aceptación no confirma la entrega en las bandejas de entrada. Este navegador guarda solo una referencia y el estado del envío para evitar duplicados, sin guardar el informe ni sus datos de contacto.',how:'Qué ocurre después',steps:['Las recomendaciones aparecen en esta página según su sector y desafío. Son puntos de partida para su propia evaluación.','Las herramientas, guías y páginas de servicios se identifican por separado. Una recomendación no activa integraciones ni reserva un técnico.','Continúe por correo para definir alcance, costes o implementación. Las reuniones y los servicios de pago son opcionales.'],related:'Continúe con una guía práctica',links:['Elija su primera mejora medible','Planifique una visita técnica','Prepare un plan de operaciones de TI'],limits:'Describa brevemente el contexto de su empresa. No introduzca contraseñas, información médica ni datos confidenciales de clientes. El ROI detallado y los planes de implementación requieren información adicional.',questions:['¿Cuál es su sector?','¿Cuál es su principal desafío?','¿Qué tamaño tiene su empresa?','¿Cuándo desea obtener resultados?','¿Ya utiliza herramientas de IA?','¿Cuál es el resultado prioritario?','¿Qué tipo de implementación prefiere?'],answers:[['Servicio de campo / MSP','Salud','Finanzas / FinOps','Energía','Comercio / comercio electrónico','Otro'],['Carga de soporte','SLA / fiabilidad','Costes de nube y operación','Ventas y captación de clientes','Datos e informes'],['1–10','11–100','101–1.000','1.000+'],['Días','Semanas','Este trimestre'],['Todavía no','Algunas','Muchas'],['Ahorrar tiempo','Reducir costes','Aumentar ingresos','Reducir riesgos'],['SaaS','Nuestra nube','Local / híbrido']],ui:['Sus recursos sugeridos','Enviar estos resultados manualmente',' Se bloqueó el reenvío de esta misma solicitud.','No se pudo confirmar la aceptación. La solicitud puede haberse recibido; no se reenviará automáticamente. Revise su correo antes del envío manual.','Solicitando el correo…','Solicitud aceptada por el servicio de correo. No se ha confirmado la entrega al cliente ni al equipo Comercial.','El servicio rechazó la solicitud. Puede intentarlo de nuevo o enviarla manualmente.','Herramienta','Guía o catálogo','Servicio']},
 fr:{title:'Discovery IA et informatique gratuit en ligne',intro:'Choisissez le processus à améliorer. Répondez à sept questions, consultez jusqu’à quatre ressources suggérées et demandez une copie par courriel. Aucun paiement ni rendez-vous obligatoire.',home:'Accueil',catalog:'Outils et guides',start:'Commencer le Discovery gratuit',section:'Vos priorités',contact:'Où envoyer votre récapitulatif ?',name:'Votre nom',email:'Courriel professionnel',submit:'Voir les recommandations et en demander une copie par courriel',notice:'Lors de l’envoi, Zion traite votre nom, courriel et réponses et utilise Resend pour demander le même récapitulatif pour vous et commercial@ziontechgroup.com. Cloudflare vérifie le contrôle de sécurité. L’acceptation ne confirme pas la réception dans les boîtes de messagerie. Ce navigateur ne conserve qu’une référence et l’état de l’envoi pour éviter les doublons, sans enregistrer le rapport ni vos coordonnées.',how:'La suite',steps:['Les recommandations apparaissent sur cette page selon votre secteur et votre besoin. Elles servent de point de départ à votre évaluation.','Les outils, guides et pages de services sont identifiés séparément. Une recommandation ne déclenche aucune intégration ni réservation de technicien.','Poursuivez par courriel pour préciser le périmètre, les coûts ou la mise en œuvre. Les réunions et prestations payantes restent facultatives.'],related:'Poursuivre avec un guide pratique',links:['Choisir une première amélioration mesurable','Préparer une intervention sur site','Préparer un plan d’exploitation informatique'],limits:'Décrivez brièvement le contexte de votre entreprise. Ne saisissez aucun mot de passe, renseignement médical ou dossier client confidentiel. Une analyse détaillée du ROI et un plan de mise en œuvre exigent des informations supplémentaires.',questions:['Quel est votre secteur ?','Quel est votre principal défi ?','Quelle est la taille de votre entreprise ?','Quand souhaitez-vous des résultats ?','Utilisez-vous déjà des outils d’IA ?','Quel résultat est prioritaire ?','Quel mode de déploiement préférez-vous ?'],answers:[['Interventions sur site / MSP','Santé','Finance / FinOps','Énergie','Commerce / commerce en ligne','Autre'],['Charge du support','SLA / fiabilité','Coûts du cloud et des opérations','Ventes et prospection','Données et rapports'],['1–10','11–100','101–1 000','1 000+'],['Quelques jours','Quelques semaines','Ce trimestre'],['Pas encore','Quelques-uns','Beaucoup'],['Gagner du temps','Réduire les coûts','Augmenter le chiffre d’affaires','Réduire les risques'],['SaaS','Notre cloud','Sur site / hybride']],ui:['Vos ressources suggérées','Envoyer ces résultats manuellement',' Un nouvel envoi de cette même demande est bloqué.','L’acceptation n’a pas pu être confirmée. La demande a peut-être été reçue ; aucun nouvel envoi automatique ne sera effectué. Vérifiez votre messagerie avant un envoi manuel.','Demande de courriel en cours…','Demande acceptée par le service de messagerie. La réception par le client et l’équipe Commercial n’est pas confirmée.','Le service a refusé la demande. Vous pouvez réessayer ou envoyer manuellement.','Outil','Guide ou catalogue','Service']},
 de:{title:'Kostenloser Online-Discovery für KI und IT',intro:'Wählen Sie den Prozess, den Sie verbessern möchten. Beantworten Sie sieben Fragen, sehen Sie bis zu vier vorgeschlagene Ressourcen und fordern Sie eine E-Mail-Kopie an. Zahlung und Besprechung sind nicht erforderlich.',home:'Startseite',catalog:'Werkzeuge und Leitfäden',start:'Kostenlosen Discovery starten',section:'Ihre Prioritäten',contact:'Wohin sollen wir Ihre Zusammenfassung senden?',name:'Ihr Name',email:'Geschäftliche E-Mail',submit:'Empfehlungen anzeigen und eine Kopie per E-Mail anfordern',notice:'Beim Absenden verarbeitet Zion Ihren Namen, Ihre E-Mail-Adresse und Antworten und nutzt Resend, um dieselbe Zusammenfassung für Sie und commercial@ziontechgroup.com anzufordern. Cloudflare prüft die Sicherheitsabfrage. Die Annahme bestätigt keine Zustellung im Postfach. Dieser Browser speichert nur eine Anfragereferenz und den Status, um Duplikate zu verhindern, ohne den Bericht oder Ihre Kontaktdaten zu speichern.',how:'Die nächsten Schritte',steps:['Empfehlungen erscheinen auf dieser Seite anhand Ihrer Branche und Herausforderung. Sie bilden den Ausgangspunkt für Ihre eigene Prüfung.','Werkzeuge, Leitfäden und Leistungsseiten werden getrennt gekennzeichnet. Eine Empfehlung aktiviert keine Integration und bucht keinen Techniker.','Besprechen Sie Umfang, Kosten oder Umsetzung anschließend per E-Mail. Besprechungen und kostenpflichtige Leistungen sind optional.'],related:'Mit einem praktischen Leitfaden fortfahren',links:['Eine erste messbare Verbesserung wählen','Einen Vor-Ort-Einsatz planen','Einen IT-Betriebsplan vorbereiten'],limits:'Beschreiben Sie Ihren Geschäftskontext kurz. Geben Sie keine Passwörter, medizinischen Angaben oder vertraulichen Kundendaten ein. Detaillierte ROI-Berechnungen und Umsetzungspläne benötigen zusätzliche Informationen.',questions:['In welcher Branche arbeiten Sie?','Was ist Ihre größte Herausforderung?','Wie groß ist Ihr Unternehmen?','Wann wünschen Sie Ergebnisse?','Nutzen Sie bereits KI-Werkzeuge?','Welches Ergebnis hat Vorrang?','Welche Bereitstellung bevorzugen Sie?'],answers:[['Vor-Ort-Service / MSP','Gesundheitswesen','Finanzen / FinOps','Energie','Handel / E-Commerce','Sonstiges'],['Supportaufwand','SLA / Zuverlässigkeit','Cloud- und Betriebskosten','Vertrieb und Kundengewinnung','Daten und Berichte'],['1–10','11–100','101–1.000','1.000+'],['Tage','Wochen','Dieses Quartal'],['Noch nicht','Einige','Viele'],['Zeit sparen','Kosten senken','Umsatz steigern','Risiken verringern'],['SaaS','Unsere Cloud','Vor Ort / hybrid']],ui:['Ihre vorgeschlagenen Ressourcen','Diese Ergebnisse manuell senden',' Erneutes Senden derselben Anfrage ist gesperrt.','Die Annahme konnte nicht bestätigt werden. Die Anfrage wurde möglicherweise empfangen; sie wird nicht automatisch erneut gesendet. Prüfen Sie vor dem manuellen Versand Ihr Postfach.','E-Mail wird angefordert…','Die Anfrage wurde vom E-Mail-Dienst angenommen. Die Zustellung beim Kunden und beim Vertrieb ist noch nicht bestätigt.','Der Dienst hat die Anfrage abgelehnt. Sie können es erneut versuchen oder manuell senden.','Werkzeug','Leitfaden oder Katalog','Dienstleistung']}
};
const downloadUI = {
 en:['Download summary (.txt)','Save a copy of the summary on your device.','Complete the security check and submit again. You can already save the summary.','Email sending could not start in this browser. Save the summary and contact Commercial.','An identical request is in progress in another tab. Check its result there before trying again.',' Reference: '],
 es:['Descargar resumen (.txt)','Guarde una copia del resumen en su dispositivo.','Complete la verificación de seguridad y vuelva a enviar. Ya puede guardar el resumen.','No se pudo iniciar el envío en este navegador. Guarde el resumen y contacte con Comercial.','Una solicitud idéntica está en curso en otra pestaña. Revise allí el resultado antes de volver a intentarlo.',' Referencia: '],
 fr:['Télécharger le récapitulatif (.txt)','Conservez une copie du récapitulatif sur votre appareil.','Terminez le contrôle de sécurité puis envoyez à nouveau. Vous pouvez déjà enregistrer le récapitulatif.','L’envoi ne peut pas démarrer dans ce navigateur. Enregistrez le récapitulatif et contactez notre équipe Commercial.','Une demande identique est en cours dans un autre onglet. Vérifiez son résultat avant de réessayer.',' Référence : '],
 de:['Zusammenfassung herunterladen (.txt)','Speichern Sie eine Kopie der Zusammenfassung auf Ihrem Gerät.','Schließen Sie die Sicherheitsprüfung ab und senden Sie erneut. Die Zusammenfassung können Sie bereits speichern.','Der E-Mail-Versand konnte in diesem Browser nicht gestartet werden. Speichern Sie die Zusammenfassung und kontaktieren Sie den Vertrieb.','Eine identische Anfrage wird in einem anderen Tab bearbeitet. Prüfen Sie dort das Ergebnis, bevor Sie es erneut versuchen.',' Referenz: ']
};
for (const [locale, labels] of Object.entries(downloadUI)) {
  C[locale].ui.push(...labels);
}
const nameValidationUI = {
 pt:'Revise o campo Nome: use até 120 caracteres, com letras, números, espaços, pontos, apóstrofos, parênteses ou hífens simples (-). O resumo continua disponível.',
 en:'Check the Name field: use up to 120 characters consisting of letters, numbers, spaces, periods, apostrophes, parentheses or simple hyphens (-). Your summary remains available.',
 es:'Revise el campo Nombre: use hasta 120 caracteres, con letras, números, espacios, puntos, apóstrofos, paréntesis o guiones simples (-). El resumen sigue disponible.',
 fr:'Vérifiez le champ Nom : utilisez au maximum 120 caractères parmi les lettres, chiffres, espaces, points, apostrophes, parenthèses ou traits d’union simples (-). Le récapitulatif reste disponible.',
 de:'Prüfen Sie das Feld Name: Verwenden Sie höchstens 120 Zeichen aus Buchstaben, Zahlen, Leerzeichen, Punkten, Apostrophen, Klammern oder einfachen Bindestrichen (-). Die Zusammenfassung bleibt verfügbar.'
};
for (const locale of Object.keys(C)) {
 C[locale].ui.push(nameValidationUI[locale]);
}
const originalUI=['Suas recomendações personalizadas','Enviar estes resultados manualmente',' Reenvio bloqueado para esta mesma solicitação.','Não foi possível confirmar a aceitação. A solicitação pode ter sido recebida; nenhum reenvio automático será feito. Confira seu e-mail antes de usar o envio manual.','Enviando a solicitação de e-mail…','Solicitação aceita pelo serviço de e-mail. A entrega nas caixas do cliente e do Commercial ainda não foi confirmada.','O serviço recusou a solicitação. Você pode tentar novamente ou usar o envio manual.','Ferramenta','Guia ou catálogo','Serviço','Baixar resumo (.txt)','Guarde uma cópia do resumo no seu dispositivo.','Conclua a verificação de segurança e clique em enviar. Você já pode salvar o resumo.','Não foi possível iniciar o envio neste navegador. Salve o resumo e escreva ao Commercial.','Uma solicitação igual está em andamento em outra aba. Confira o resultado nessa aba antes de tentar novamente.',' Referência: '];
const fields=[['industry',['field-service','healthcare','finance','energy','retail','other']],['challenge',['support','sla','costs','sales','data']],['size',['1-10','11-100','101-1000','1000+']],['speed',['days','weeks','quarter']],['aiuse',['none','some','many']],['outcome',['save-time','cut-costs','grow-revenue','reduce-risk']],['deploy',['saas','cloud','onprem']]];
const css='*{box-sizing:border-box}body{margin:0;background:#080f20;color:#edf3ff;font:1rem/1.65 system-ui,sans-serif}header,main,footer{max-width:1120px;margin:auto;padding:24px}a{color:#88d4ff;text-underline-offset:.2em}nav{display:flex;gap:12px;flex-wrap:wrap}nav a{padding:6px}h1{font-size:clamp(2rem,6vw,3.8rem);line-height:1.12;max-width:20ch}h2{font-size:1.5rem}p{max-width:78ch}.lead{font-size:1.15rem}.badge{color:#a7f3d0;font-weight:700}.btn{display:inline-block;border:1px solid #a78bfa;background:#8b5cf6;color:white;padding:12px 20px;border-radius:10px;font:inherit;font-weight:650;text-decoration:none;cursor:pointer}.btn:disabled{opacity:.65}.q,section{border:1px solid #35445f;border-radius:14px;background:#101c31;padding:20px;margin:20px 0}.q legend{font-weight:700;padding:0 8px}.q label{display:block;padding:7px 0}.q input[type=radio]{margin-right:10px}.q input[type=text],.q input[type=email]{display:block;width:100%;max-width:540px;padding:12px;border:1px solid #64748b;border-radius:8px;background:#080f20;color:#fff;font:inherit}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:18px}.grid a{display:block;border:1px solid #475569;border-radius:10px;padding:18px}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #fbbf24;outline-offset:4px}[aria-current=page]{font-weight:750}#dq-results{padding:24px;border:1px solid #34d399;border-radius:12px}footer{border-top:1px solid #334155;margin-top:32px}';
const reportLabels = {
  "pt": [
    "DISCOVERY GRATUITO DE IA",
    "Nome",
    "E-mail",
    "Setor",
    "Desafio",
    "Tamanho da empresa",
    "Prazo para resultados",
    "Uso de IA",
    "Resultado prioritário",
    "Implantação",
    "Recursos recomendados",
    "Referência",
    "Resultados do Discovery gratuito de IA"
  ],
  "en": [
    "FREE AI DISCOVERY",
    "Name",
    "Email",
    "Industry",
    "Challenge",
    "Company size",
    "Time to results",
    "AI usage",
    "Priority outcome",
    "Deployment",
    "Recommended resources",
    "Reference",
    "Free AI Discovery results"
  ],
  "es": [
    "DISCOVERY GRATUITO DE IA",
    "Nombre",
    "Correo electrónico",
    "Sector",
    "Desafío",
    "Tamaño de la empresa",
    "Plazo para obtener resultados",
    "Uso de IA",
    "Resultado prioritario",
    "Implementación",
    "Recursos recomendados",
    "Referencia",
    "Resultados del Discovery gratuito de IA"
  ],
  "fr": [
    "DISCOVERY IA GRATUIT",
    "Nom",
    "Courriel",
    "Secteur",
    "Défi",
    "Taille de l’entreprise",
    "Délai avant les premiers résultats",
    "Utilisation de l’IA",
    "Résultat prioritaire",
    "Déploiement",
    "Ressources recommandées",
    "Référence",
    "Résultats du Discovery IA gratuit"
  ],
  "de": [
    "KOSTENLOSER KI-DISCOVERY",
    "Name",
    "E-Mail",
    "Branche",
    "Herausforderung",
    "Unternehmensgröße",
    "Zeitrahmen für Ergebnisse",
    "KI-Nutzung",
    "Wichtigstes Ergebnis",
    "Bereitstellung",
    "Empfohlene Ressourcen",
    "Referenz",
    "Ergebnisse des kostenlosen KI-Discovery"
  ]
};
const catalogResources = {
  "en": {
    "field-service": [
      [
        "Field service and support",
        "/apps-network/#field",
        "Catalog"
      ],
      [
        "Operations and reliability",
        "/apps-network/#ops",
        "Catalog"
      ]
    ],
    "healthcare": [
      [
        "AI and automation",
        "/apps-network/#ai",
        "Catalog"
      ],
      [
        "Governance and bids",
        "/apps-network/#govern",
        "Catalog"
      ]
    ],
    "finance": [
      [
        "Costs and FinOps",
        "/apps-network/#money",
        "Catalog"
      ],
      [
        "Governance and bids",
        "/apps-network/#govern",
        "Catalog"
      ]
    ],
    "energy": [
      [
        "Costs and FinOps",
        "/apps-network/#money",
        "Catalog"
      ],
      [
        "Operations and reliability",
        "/apps-network/#ops",
        "Catalog"
      ]
    ],
    "retail": [
      [
        "Sales and CRM",
        "/apps-network/#hub",
        "Catalog"
      ],
      [
        "AI and automation",
        "/apps-network/#ai",
        "Catalog"
      ]
    ],
    "other": [
      [
        "Zion tools and guides catalog",
        "/apps-network/",
        "Catalog"
      ],
      [
        "Planning and briefs",
        "/apps-network/#work",
        "Catalog"
      ]
    ],
    "support": [
      [
        "Operations and reliability",
        "/apps-network/#ops",
        "Catalog"
      ],
      [
        "Field service and support",
        "/apps-network/#field",
        "Catalog"
      ]
    ],
    "sla": [
      [
        "Operations and reliability",
        "/apps-network/#ops",
        "Catalog"
      ],
      [
        "Governance and bids",
        "/apps-network/#govern",
        "Catalog"
      ]
    ],
    "costs": [
      [
        "Costs and FinOps",
        "/apps-network/#money",
        "Catalog"
      ],
      [
        "Operations and reliability",
        "/apps-network/#ops",
        "Catalog"
      ]
    ],
    "sales": [
      [
        "Sales and CRM",
        "/apps-network/#hub",
        "Catalog"
      ],
      [
        "Planning and briefs",
        "/apps-network/#work",
        "Catalog"
      ]
    ],
    "data": [
      [
        "Planning and briefs",
        "/apps-network/#work",
        "Catalog"
      ],
      [
        "Governance and bids",
        "/apps-network/#govern",
        "Catalog"
      ]
    ]
  },
  "es": {
    "field-service": [
      [
        "Servicio de campo y soporte",
        "/es/apps-network/#field",
        "Catálogo"
      ],
      [
        "Operaciones y fiabilidad",
        "/es/apps-network/#ops",
        "Catálogo"
      ]
    ],
    "healthcare": [
      [
        "IA y automatización",
        "/es/apps-network/#ai",
        "Catálogo"
      ],
      [
        "Gobernanza y licitaciones",
        "/es/apps-network/#govern",
        "Catálogo"
      ]
    ],
    "finance": [
      [
        "Costes y FinOps",
        "/es/apps-network/#money",
        "Catálogo"
      ],
      [
        "Gobernanza y licitaciones",
        "/es/apps-network/#govern",
        "Catálogo"
      ]
    ],
    "energy": [
      [
        "Costes y FinOps",
        "/es/apps-network/#money",
        "Catálogo"
      ],
      [
        "Operaciones y fiabilidad",
        "/es/apps-network/#ops",
        "Catálogo"
      ]
    ],
    "retail": [
      [
        "Ventas y CRM",
        "/es/apps-network/#hub",
        "Catálogo"
      ],
      [
        "IA y automatización",
        "/es/apps-network/#ai",
        "Catálogo"
      ]
    ],
    "other": [
      [
        "Catálogo de herramientas y guías de Zion",
        "/es/apps-network/",
        "Catálogo"
      ],
      [
        "Planificación y solicitudes",
        "/es/apps-network/#work",
        "Catálogo"
      ]
    ],
    "support": [
      [
        "Operaciones y fiabilidad",
        "/es/apps-network/#ops",
        "Catálogo"
      ],
      [
        "Servicio de campo y soporte",
        "/es/apps-network/#field",
        "Catálogo"
      ]
    ],
    "sla": [
      [
        "Operaciones y fiabilidad",
        "/es/apps-network/#ops",
        "Catálogo"
      ],
      [
        "Gobernanza y licitaciones",
        "/es/apps-network/#govern",
        "Catálogo"
      ]
    ],
    "costs": [
      [
        "Costes y FinOps",
        "/es/apps-network/#money",
        "Catálogo"
      ],
      [
        "Operaciones y fiabilidad",
        "/es/apps-network/#ops",
        "Catálogo"
      ]
    ],
    "sales": [
      [
        "Ventas y CRM",
        "/es/apps-network/#hub",
        "Catálogo"
      ],
      [
        "Planificación y solicitudes",
        "/es/apps-network/#work",
        "Catálogo"
      ]
    ],
    "data": [
      [
        "Planificación y solicitudes",
        "/es/apps-network/#work",
        "Catálogo"
      ],
      [
        "Gobernanza y licitaciones",
        "/es/apps-network/#govern",
        "Catálogo"
      ]
    ]
  },
  "fr": {
    "field-service": [
      [
        "Interventions et assistance",
        "/fr/apps-network/#field",
        "Catalogue"
      ],
      [
        "Exploitation et fiabilité",
        "/fr/apps-network/#ops",
        "Catalogue"
      ]
    ],
    "healthcare": [
      [
        "IA et automatisation",
        "/fr/apps-network/#ai",
        "Catalogue"
      ],
      [
        "Gouvernance et appels d’offres",
        "/fr/apps-network/#govern",
        "Catalogue"
      ]
    ],
    "finance": [
      [
        "Coûts et FinOps",
        "/fr/apps-network/#money",
        "Catalogue"
      ],
      [
        "Gouvernance et appels d’offres",
        "/fr/apps-network/#govern",
        "Catalogue"
      ]
    ],
    "energy": [
      [
        "Coûts et FinOps",
        "/fr/apps-network/#money",
        "Catalogue"
      ],
      [
        "Exploitation et fiabilité",
        "/fr/apps-network/#ops",
        "Catalogue"
      ]
    ],
    "retail": [
      [
        "Ventes et CRM",
        "/fr/apps-network/#hub",
        "Catalogue"
      ],
      [
        "IA et automatisation",
        "/fr/apps-network/#ai",
        "Catalogue"
      ]
    ],
    "other": [
      [
        "Catalogue des outils et guides Zion",
        "/fr/apps-network/",
        "Catalogue"
      ],
      [
        "Planification et demandes",
        "/fr/apps-network/#work",
        "Catalogue"
      ]
    ],
    "support": [
      [
        "Exploitation et fiabilité",
        "/fr/apps-network/#ops",
        "Catalogue"
      ],
      [
        "Interventions et assistance",
        "/fr/apps-network/#field",
        "Catalogue"
      ]
    ],
    "sla": [
      [
        "Exploitation et fiabilité",
        "/fr/apps-network/#ops",
        "Catalogue"
      ],
      [
        "Gouvernance et appels d’offres",
        "/fr/apps-network/#govern",
        "Catalogue"
      ]
    ],
    "costs": [
      [
        "Coûts et FinOps",
        "/fr/apps-network/#money",
        "Catalogue"
      ],
      [
        "Exploitation et fiabilité",
        "/fr/apps-network/#ops",
        "Catalogue"
      ]
    ],
    "sales": [
      [
        "Ventes et CRM",
        "/fr/apps-network/#hub",
        "Catalogue"
      ],
      [
        "Planification et demandes",
        "/fr/apps-network/#work",
        "Catalogue"
      ]
    ],
    "data": [
      [
        "Planification et demandes",
        "/fr/apps-network/#work",
        "Catalogue"
      ],
      [
        "Gouvernance et appels d’offres",
        "/fr/apps-network/#govern",
        "Catalogue"
      ]
    ]
  },
  "de": {
    "field-service": [
      [
        "Außendienst und Support",
        "/de/apps-network/#field",
        "Katalog"
      ],
      [
        "Betrieb und Zuverlässigkeit",
        "/de/apps-network/#ops",
        "Katalog"
      ]
    ],
    "healthcare": [
      [
        "KI und Automatisierung",
        "/de/apps-network/#ai",
        "Katalog"
      ],
      [
        "Governance und Ausschreibungen",
        "/de/apps-network/#govern",
        "Katalog"
      ]
    ],
    "finance": [
      [
        "Kosten und FinOps",
        "/de/apps-network/#money",
        "Katalog"
      ],
      [
        "Governance und Ausschreibungen",
        "/de/apps-network/#govern",
        "Katalog"
      ]
    ],
    "energy": [
      [
        "Kosten und FinOps",
        "/de/apps-network/#money",
        "Katalog"
      ],
      [
        "Betrieb und Zuverlässigkeit",
        "/de/apps-network/#ops",
        "Katalog"
      ]
    ],
    "retail": [
      [
        "Vertrieb und CRM",
        "/de/apps-network/#hub",
        "Katalog"
      ],
      [
        "KI und Automatisierung",
        "/de/apps-network/#ai",
        "Katalog"
      ]
    ],
    "other": [
      [
        "Zion-Katalog mit Tools und Leitfäden",
        "/de/apps-network/",
        "Katalog"
      ],
      [
        "Planung und Anfragen",
        "/de/apps-network/#work",
        "Katalog"
      ]
    ],
    "support": [
      [
        "Betrieb und Zuverlässigkeit",
        "/de/apps-network/#ops",
        "Katalog"
      ],
      [
        "Außendienst und Support",
        "/de/apps-network/#field",
        "Katalog"
      ]
    ],
    "sla": [
      [
        "Betrieb und Zuverlässigkeit",
        "/de/apps-network/#ops",
        "Katalog"
      ],
      [
        "Governance und Ausschreibungen",
        "/de/apps-network/#govern",
        "Katalog"
      ]
    ],
    "costs": [
      [
        "Kosten und FinOps",
        "/de/apps-network/#money",
        "Katalog"
      ],
      [
        "Betrieb und Zuverlässigkeit",
        "/de/apps-network/#ops",
        "Katalog"
      ]
    ],
    "sales": [
      [
        "Vertrieb und CRM",
        "/de/apps-network/#hub",
        "Katalog"
      ],
      [
        "Planung und Anfragen",
        "/de/apps-network/#work",
        "Katalog"
      ]
    ],
    "data": [
      [
        "Planung und Anfragen",
        "/de/apps-network/#work",
        "Katalog"
      ],
      [
        "Governance und Ausschreibungen",
        "/de/apps-network/#govern",
        "Katalog"
      ]
    ]
  }
};
function runtime(source,l){
 // Use verified catalog categories in each non-Portuguese edition.
 source=source.replace(/^    \/\/ BEGIN PT resource overrides\n[\s\S]*?^    \/\/ END PT resource overrides\n/m,'');
 const original = 'const reportLabels = '+JSON.stringify(reportLabels.pt)+';';
 assert(source.includes(original), 'Reviewed Discovery report labels missing');
 let result=source.replace(original,'const reportLabels = '+JSON.stringify(reportLabels[l])+';');
 for(let i=0;i<originalUI.length;i++){
  assert(result.includes(originalUI[i]),'Reviewed delivery text missing: '+originalUI[i]);
  // Replacement text is inside JS literals. Escape ASCII quotes and backslashes.
  const replacement=C[l].ui[i].replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  result=result.split(originalUI[i]).join(replacement);
 }
 assert(result.includes(nameValidationUI.pt),'Reviewed name validation text missing');
 result=result.split(nameValidationUI.pt).join(nameValidationUI[l].replace(/\\/g,'\\\\').replace(/'/g,"\\'"));
 const catalogRuntime='    MAP='+JSON.stringify(catalogResources[l])+';\n    recommendationKind=function(path){\n      return Object.values(MAP).flat().find(function(resource){return resource[1]===path;})?.[2] || "";\n    };\n';
 result=result.replace("    var form=document.getElementById('dq');",()=>catalogRuntime+"    var form=document.getElementById('dq');");
 return result;
}
const guideJump={"en":"View practical guides","es":"Ver guías prácticas","fr":"Voir les guides pratiques","de":"Praxisleitfäden ansehen"};
const relatedIntro={"en":"Use these free guides to plan a next step, even before completing the questionnaire.","es":"Usa estas guías gratuitas para planificar el siguiente paso, incluso antes de completar el cuestionario.","fr":"Appuyez-vous sur ces guides gratuits pour préparer la suite, même avant de remplir le questionnaire.","de":"Nutzen Sie diese kostenlosen Leitfäden, um den nächsten Schritt schon vor dem Ausfüllen des Fragebogens zu planen."};
function page(l,source){
 const c=C[l],u=route(l);
 const alternates=Object.keys(languages).map(k=>'<link rel="alternate" hreflang="'+lang(k)+'" href="'+origin+route(k)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+origin+route('en')+'">';
 const languageNav=Object.entries(languages).map(([k,name])=>'<a lang="'+lang(k)+'" hreflang="'+lang(k)+'" href="'+route(k)+'"'+(k===l?' aria-current="page"':'')+'>'+name+'</a>').join('');
 const schema={'@context':'https://schema.org','@type':'Service',name:c.title,description:c.intro,url:origin+u,inLanguage:lang(l),provider:{'@type':'Organization',name:'Zion Tech Group',url:origin},offers:{'@type':'Offer',price:'0',priceCurrency:'USD',url:origin+u}};
 const noScript={en:'Enable JavaScript to view recommendations and request an email here, or contact our team directly. This form stays disabled without JavaScript.',es:'Active JavaScript para ver recomendaciones y solicitar el correo, o contacte directamente con nuestro equipo. El formulario permanece desactivado sin JavaScript.',fr:'Activez JavaScript pour voir les recommandations et demander le courriel, ou contactez directement notre équipe. Sans JavaScript, le formulaire reste désactivé.',de:'Aktivieren Sie JavaScript für Empfehlungen und die E-Mail-Anfrage, oder kontaktieren Sie unser Team direkt. Ohne JavaScript bleibt dieses Formular deaktiviert.'};
 const questions=fields.map(([name,values],i)=>'<fieldset class="q"><legend>'+(i+1)+'. '+esc(c.questions[i])+'</legend>'+values.map((v,j)=>'<label><input type="radio" name="'+name+'" value="'+v+'"'+(j===0?' required':'')+'>'+esc(c.answers[i][j])+'</label>').join('')+'</fieldset>').join('\n');
 return '<!DOCTYPE html>\n<html lang="'+lang(l)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(c.title)+' | Zion Tech Group</title><meta name="description" content="'+esc(c.intro)+'"><link rel="canonical" href="'+origin+u+'">'+alternates+'<meta property="og:title" content="'+esc(c.title)+'"><meta property="og:description" content="'+esc(c.intro)+'"><meta property="og:url" content="'+origin+u+'"><style>'+css+'</style><script type="application/ld+json">'+JSON.stringify(schema)+'</script></head><body>\n<header><p><strong>Zion Tech Group</strong></p><nav aria-label="'+esc(c.home)+'"><a href="/'+(l==='en'?'':l+'/')+'">'+esc(c.home)+'</a><a href="'+app(l)+'">'+esc(c.catalog)+'</a><a href="mailto:commercial@ziontechgroup.com">commercial@ziontechgroup.com</a></nav><nav aria-label="Language">'+languageNav+'</nav></header>\n<main id="main"><span class="badge">Discovery · '+esc(l==='en'?'Free':l==='es'?'Gratuito':l==='fr'?'Gratuit':'Kostenlos')+'</span><h1>'+esc(c.title)+'</h1><p class="lead">'+esc(c.intro)+'</p><a class="btn" href="#dq">'+esc(c.start)+'</a><p><a href="#discovery-practical-guides">'+esc(guideJump[l])+'</a></p><section><h2>'+esc(c.how)+'</h2><ol>'+c.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></section><h2>'+esc(c.section)+'</h2><p>'+esc(c.limits)+'</p><noscript><p>'+esc(noScript[l])+' <a href="mailto:commercial@ziontechgroup.com">commercial@ziontechgroup.com</a></p></noscript><form id="dq" method="post">'+questions+'<fieldset class="q"><legend>'+esc(c.contact)+'</legend><label>'+esc(c.name)+'<input type="text" name="name" autocomplete="name" maxlength="120" required></label><label>'+esc(c.email)+'<input type="email" name="email" autocomplete="email" maxlength="254" required></label><p>'+esc(c.notice)+'</p></fieldset><div class="cf-turnstile" data-sitekey="'+turnstileSiteKey+'" data-action="discovery" data-theme="dark" data-language="'+(l==='pt'?'pt-br':l)+'"></div><button class="btn" type="submit" disabled>'+esc(c.submit)+'</button></form><div id="dq-results" hidden></div>\n<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script><script>'+runtime(source,l)+'</script>\n<section aria-labelledby="discovery-practical-guides"><h2 id="discovery-practical-guides">'+esc(c.related)+'</h2><p>'+esc(relatedIntro[l])+'</p><div class="grid">'+['discovery-first-win-guide','field-services-smart-hands-playbook','ai-it-ops-command-center'].map((slug,i)=>'<a href="'+app(l)+slug+'.html">'+esc(c.links[i])+'</a>').join('')+'</div></section></main><footer><p>© 2026 Zion Tech Group · <a href="mailto:commercial@ziontechgroup.com">commercial@ziontechgroup.com</a> · <a href="https://wa.me/5511976140076">WhatsApp +55 11 97614-0076</a></p><a href="/privacy/">'+esc(l==='en'?'Privacy':l==='es'?'Privacidad':l==='fr'?'Confidentialité':'Datenschutz')+'</a></footer></body></html>\n';
}
function render(root='public'){
 const canonical=fs.readFileSync(path.join(root,'discovery/index.html'),'utf8');
 assert(canonical.includes('<html lang="pt-BR">'),'Canonical Discovery remains Portuguese');
 const source=[...canonical.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('var MAP='));
 assert(source&&source.includes("var storagePrefix = 'zion-discovery-request-v1:';")&&source.includes('navigator.locks.request'),'Reviewed questionnaire runtime');
 for(const l of Object.keys(C)){const f=path.join(root,l,'discovery/index.html');fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,page(l,source));}
 // A same-language alias keeps its canonical pointing to the maintained PT route.
 const pt=path.join(root,'pt/discovery/index.html');fs.mkdirSync(path.dirname(pt),{recursive:true});fs.writeFileSync(pt,canonical);
 process.stdout.write('Rendered five Discovery editions from the reviewed questionnaire; canonical Portuguese preserved.\n');
}
module.exports={C,fields,route,lang,page,runtime,render};
if (require.main === module) {
  render(process.argv[2] || 'public');
}
