import { QUESTIONS, RESOURCES, PORTUGUESE_ANSWERS } from './report.mjs';

const labels = {
  industry: ['Setor', ['Serviços de campo / MSP', 'Saúde', 'Finanças / FinOps', 'Energia', 'Varejo / e-commerce', 'Outro']],
  challenge: ['Principal desafio', ['Carga do suporte', 'SLA / confiabilidade', 'Custos de nuvem e operação', 'Vendas e geração de leads', 'Dados e relatórios']],
  size: ['Tamanho da empresa', ['1–10', '11–100', '101–1.000', '1.000+']],
  speed: ['Prazo desejado', ['Dias', 'Semanas', 'Este trimestre']],
  aiuse: ['Uso atual de IA', ['Ainda não', 'Algumas ferramentas', 'Muitas ferramentas']],
  outcome: ['Resultado prioritário', ['Economizar tempo', 'Reduzir custos', 'Aumentar receita', 'Reduzir riscos']],
  deploy: ['Implantação preferida', ['SaaS', 'Nossa nuvem', 'Local / híbrida']],
};

const questions = Object.entries(QUESTIONS).map(([name, choices]) => '<label>' + labels[name][0] + '<select name="' + name + '" required><option value="">Selecione</option>' + choices.map((value, index) => '<option value="' + value + '">' + labels[name][1][index] + '</option>').join('') + '</select></label>').join('\n');

// This validation page uses the real public endpoint and real Turnstile. It has
// no test token, privileged send route, or protection bypass, and is unavailable
// in public mode. The main site's integration is a separate reviewed change.
export default `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Validação interna do Discovery | Zion Tech Group</title>
<style>*{box-sizing:border-box}body{margin:0;background:#080f20;color:#edf3ff;font:1rem/1.6 system-ui,sans-serif}main{max-width:780px;margin:auto;padding:28px}a{color:#88d4ff}label{display:block;margin:18px 0}input,select,button{font:inherit;padding:12px;border:1px solid #64748b;border-radius:8px}input,select{display:block;width:100%;color:inherit;background:#101c31}button{color:white;background:#7c3aed;cursor:pointer}button:disabled{opacity:.65}section{padding:22px;border:1px solid #475569;border-radius:12px;margin:24px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #fbbf24;outline-offset:4px}</style>
<script nonce="__NONCE__" src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script></head><body><main>
<h1>Validação interna do Discovery</h1><p>O Discovery é gratuito e online. Esta página de validação envia o resumo para um endereço da Zion e mantém commercial@ziontechgroup.com em cópia. Ela não substitui a publicação do questionário no site principal.</p>
<p>Use apenas informações sintéticas. Não inclua dados de clientes, senhas ou informações confidenciais.</p>
<noscript><p>Ative o JavaScript para validar o envio. Para falar com a equipe, escreva para <a href="mailto:commercial@ziontechgroup.com">commercial@ziontechgroup.com</a>.</p></noscript>
<form id="dq" method="post">${questions}
<label>Nome ou identificação do teste<input name="name" required maxlength="120" autocomplete="name"></label>
<label>E-mail Zion para receber o resumo<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
<div class="cf-turnstile" data-sitekey="__TURNSTILE_SITE_KEY__" data-action="discovery" data-theme="dark" data-language="pt-br"></div>
<p>Ao enviar, a Zion processa seu nome, e-mail e respostas, e usa a Resend para enviar o mesmo resumo a você e ao Commercial. A Cloudflare verifica o desafio de segurança. A aceitação do envio não confirma a entrega nas caixas de entrada.</p>
<button type="submit" disabled>Ver recomendações e enviar resumo gratuito</button></form>
<section id="results" hidden><h2>Seu resumo</h2><pre id="summary"></pre><p><a id="download" download="zion-discovery.txt">Salvar resumo em texto</a></p><p id="status" role="status" aria-live="polite"></p></section>
<p><a href="https://ziontechgroup.com/discovery/">Discovery no site da Zion</a> · <a href="mailto:commercial@ziontechgroup.com">commercial@ziontechgroup.com</a></p>
<script nonce="__NONCE__">
(function(){
  var fields=${JSON.stringify(Object.keys(QUESTIONS))};
  var resources=${JSON.stringify(RESOURCES)};
  var summaryLabels=${JSON.stringify(PORTUGUESE_ANSWERS)};
  var form=document.getElementById('dq');
  var button=form.querySelector('button');
  var submissions=new Map();
  var pending=false;
  function recommendations(a){
    var ranked=resources[a.challenge].concat(resources[a.industry]);
    var seen=new Set();
    var picks=ranked.filter(function(p){if(seen.has(p[1]))return false;seen.add(p[1]);return true;});
    if(ranked.length>=3 && picks.length<3 && !seen.has(resources.other[0][1]))picks.push(resources.other[0]);
    return picks.slice(0,4);
  }
  function kind(path){
    if(path==='/roi-calculator/')return 'Ferramenta';
    if(['/apps/','/zion-app-network/','/lead-score-copilot/','/ai-readiness-framework/'].some(function(part){return path.includes(part);}))return 'Guia ou catálogo';
    return 'Serviço';
  }
  function summary(a){
    const answers=fields.map(function(field){return summaryLabels[field].label+': '+summaryLabels[field].values[a[field]];});
    return ['DISCOVERY GRATUITO DE IA','Nome: '+a.name,'E-mail: '+a.email,...answers,'','Recursos recomendados:'].concat(recommendations(a).map(function(p){return '- ['+kind(p[1])+'] '+p[0]+': https://ziontechgroup.com'+p[1];})).join('\\n');
  }
  form.addEventListener('submit',async function(event){
    event.preventDefault();
    if(pending || !form.reportValidity())return;
    var data=new FormData(form), a={};
    fields.forEach(function(field){a[field]=String(data.get(field)||'');});
    a.name=String(data.get('name')||'').trim();a.email=String(data.get('email')||'').trim().toLowerCase();a.locale='pt';
    var report=summary(a);
    document.getElementById('results').hidden=false;
    document.getElementById('summary').textContent=report;
    var download=document.getElementById('download');
    download.href='data:text/plain;charset=utf-8,'+encodeURIComponent(report);
    var status=document.getElementById('status');
    if(submissions.has(report)){status.textContent=submissions.get(report).message+' Reenvio automático bloqueado nesta página.';return;}
    var token=String(data.get('cf-turnstile-response')||'');
    if(!token){status.textContent='Conclua a verificação de segurança e clique em enviar. Você já pode salvar o resumo.';return;}
    a.requestId=crypto.randomUUID();a.turnstileToken=token;
    var uncertain='Não foi possível confirmar a aceitação. Confira as caixas de entrada antes de qualquer reenvio. Referência: '+a.requestId;
    var entry={id:a.requestId,message:uncertain};submissions.set(report,entry);
    pending=true;button.disabled=true;form.setAttribute('aria-busy','true');
    status.textContent='Solicitando o envio para você e o Commercial…';
    try{
      var response=await fetch('/v1/discovery',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(a),signal:AbortSignal.timeout(30000)});
      var receipt=await response.json();
      if(response.status===202 && receipt.success===true && receipt.status==='accepted' && receipt.requestId===a.requestId){
        entry.message='Solicitação aceita pelo serviço de e-mail. A entrega nas duas caixas ainda precisa ser confirmada. Referência: '+a.requestId;
      }else if(receipt.success===false && receipt.status==='rejected'){
        entry.message='Solicitação recusada antes do envio. Confira os dados e a verificação de segurança; aguarde um minuto se atingiu o limite de solicitações. Código: '+String(receipt.code||'rejected');
        submissions.delete(report);
      }
    }catch{entry.message=uncertain;}
    finally{
      status.textContent=entry.message;
      pending=false;button.disabled=false;form.setAttribute('aria-busy','false');
      if(window.turnstile)window.turnstile.reset();
    }
  });
  button.disabled=false;
})();
</script></main></body></html>`;
