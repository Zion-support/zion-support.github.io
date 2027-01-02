'use strict';
// Exercise the actual generated questionnaires. Every delivery call is mocked.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,randomUUID}=require('node:crypto');
const root=process.argv[2]||'public',locales=['en','pt','es','fr','de'];
const renderer=require('./render-discovery-locales.cjs');
const sourceParity=process.argv.includes('--source-parity');
const copyAcceptedStatus=202;
const copyRejectedStatus=400;
const turnstileResponseField='cf-turnstile-response';
const canonicalHtml=fs.readFileSync(path.join(root,'discovery/index.html'),'utf8');
assert.match(canonicalHtml,/<html\b[^>]*\slang="pt-BR"/,'Canonical Discovery remains Portuguese');
const inlineApplications=html=>[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).filter(s=>s.includes('var MAP='));
assert.equal(inlineApplications(canonicalHtml).length,1,'One reviewed canonical application');
const canonicalScript=inlineApplications(canonicalHtml)[0];
// Independent question contract: seven groups and the participant's name/email.
const groups={industry:['field-service','healthcare','finance','energy','retail','other'],challenge:['support','sla','costs','sales','data'],size:['1-10','11-100','101-1000','1000+'],speed:['days','weeks','quarter'],aiuse:['none','some','many'],outcome:['save-time','cut-costs','grow-revenue','reduce-risk'],deploy:['saas','cloud','onprem']};
const attributes=tag=>Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1],m[3]]));
const files=locales.map(l=>[l,path.join(root,l,'discovery/index.html')]);
function verifyQuestionnaireSource(l,file,html,expected){
 if(sourceParity) { assert.equal(html,l==='pt'?canonicalHtml:renderer.page(l,canonicalScript),'Committed questionnaire differs from its authored generator: '+file); }
 assert.match(html,new RegExp('<html lang="'+expected+'"'));
 assert.equal((html.match(/<form\b[^>]*id="dq"/g)||[]).length,1);
 assert.equal((html.match(/<form\b/gi)||[]).length,2,'Local questionnaire plus a separately scoped copy form: '+l);
 const questions=html.match(/<form id="dq"[^>]*>([\s\S]*?)<\/form>/i)[1];
 const optional=html.match(/<details id="dq-copy-options" hidden>([\s\S]*?)<\/details>/i)[1];
 assert.doesNotMatch(questions,/name="(?:name|email)"|cf-turnstile/);
 assert.match(optional,/<form id="dq-copy" method="post">/);assert.match(optional,/name="email"/);
 assert.match(html,/<div id="dq-results" tabindex="-1" hidden>/);
 assert.equal((html.match(/\bid="dq-results"/g)||[]).length,1,'Unique result region: '+l);
 assert.doesNotMatch(html,/<script[^>]*src="https:\/\/challenges\.cloudflare\.com/,'No Turnstile network request on the local-only path: '+l);
 assert.match(html,/challengeScript\.src='https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js'/,'Real Turnstile script loads on demand: '+l);
 assert.match(html,/data-sitekey="0x4[A-Za-z0-9_-]+"/,'Provisioned site key, no placeholder: '+l);
 assert.equal(html.match(/data-sitekey="([^"]+)"/)[1],canonicalHtml.match(/data-sitekey="([^"]+)"/)[1]);
 assert.match(html,/data-action="discovery"/);
 assert(html.includes('Resend')&&html.includes('Cloudflare'),'Data transfer notice: '+l);
 assert(!html.includes('FormSubmit')&&!html.includes('formsubmit.co'),'Retired provider is absent: '+l);
 assert(!html.includes('/assets/js/discovery-delivery.js'),'Do not attach incompatible dform runtime: '+l);
 assert(!html.includes('data-discovery-parity'),'No duplicate delivery handler: '+l);
 assert(!html.toLowerCase().includes('carlos@ziontechgroup.com'),'No additional recipient: '+l);
 assert.match(html,/<form\b[^>]*\bmethod="post"/,'Never use GET for participant details');
 assert.match(html,/<button\b[^>]*\btype="submit"[^>]*\bdisabled/,'Require installed JavaScript handler');
 assert.match(html,/<noscript>[\s\S]*?mailto:commercial@ziontechgroup\.com[\s\S]*?<\/noscript>/,'Explicit manual fallback');
 for(const name of ['industry','challenge','size','speed','aiuse','outcome','deploy','name','email']) { assert(html.includes('name="'+name+'"'),'Missing field '+l+':'+name); }
 const inputs=[...html.matchAll(/<input\b[^>]*>/gi)].map(m=>({tag:m[0],...attributes(m[0])}));
 const radios=inputs.filter(input=>input.type==='radio');
 assert.deepEqual([...new Set(radios.map(input=>input.name))].sort(),Object.keys(groups).sort(),'Exactly seven question groups: '+l);
 for(const [name,values]of Object.entries(groups)){
  const choices=radios.filter(input=>input.name===name);
  assert.deepEqual(choices.map(input=>input.value),values,'Question options changed: '+l+'/'+name);
  assert(choices.some(input=>/\brequired(?:\s|\/?\>)/.test(input.tag)),'Question must be required: '+l+'/'+name);
 }
 for(const [name,type]of [['name','text'],['email','email']]){
  const contact=inputs.filter(input=>input.name===name);
  assert.equal(contact.length,1,'Unique participant field: '+l+'/'+name);
  assert.equal(contact[0].type,type,'Participant field type: '+l+'/'+name);
  assert(/\brequired(?:\s|\/?\>)/.test(contact[0].tag),'Required participant field: '+l+'/'+name);
 }
 const canonical='https://ziontechgroup.com'+(l==='pt'?'/discovery/':'/'+l+'/discovery/');
 assert(html.includes('rel="canonical" href="'+canonical+'"'));
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.equal(schema.url,canonical);assert.equal(String(schema.offers.price),'0');assert.equal(schema.inLanguage,expected);
 assert.equal(schema.offers.url,canonical,'Free offer targets its questionnaire: '+l);
 for(const k of locales) { assert(html.includes('hreflang="'+(k==='pt'?'pt-BR':k)+'" href="https://ziontechgroup.com'+(k==='pt'?'/discovery/':'/'+k+'/discovery/')+'"')); }
 const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('var MAP='));assert(script);
 assert.equal(inlineApplications(html).length,1,'One reviewed locale application: '+l);
 assert.equal(script,l==='pt'?canonicalScript:renderer.runtime(canonicalScript,l),'Locale runtime must preserve canonical delivery logic: '+l);
 assert(!/(^|[^\w])_autoresponse\s*:/m.test(script),'No unsupported AJAX autoresponse: '+l);
 return script;
}
function mockPromise(operation){
 // Like the platform API, stubs run now but expose errors as promise rejections.
 return new Promise(resolve=>resolve(operation()));
}
async function check(l,file){
 const html=fs.readFileSync(file,'utf8'),expected=l==='pt'?'pt-BR':l;
 const script=verifyQuestionnaireSource(l,file,html,expected);
 const statuses=l==='pt'?{
  accepted:'Solicitação aceita pelo serviço de e-mail. A entrega nas caixas do cliente e do Commercial ainda não foi confirmada.',
  rejected:'O serviço recusou a solicitação. Você pode tentar novamente ou usar o envio manual.',
  uncertain:'Não foi possível confirmar a aceitação. A solicitação pode ter sido recebida; nenhum reenvio automático será feito. Confira seu e-mail antes de usar o envio manual.'
 }:{accepted:renderer.C[l].ui[5],rejected:renderer.C[l].ui[6],uncertain:renderer.C[l].ui[3]};
 for(const mode of ['accepted','rejected','uncertain']){
  try {
   const requests=[],handlers=new Map(),nodes=new Map(),button={disabled:false},storage=new Map();
   const get=id=>{if(!nodes.has(id)) { nodes.set(id,{innerHTML:'',textContent:'',hidden:true,open:false,attrs:{},focus(){},querySelector(){return button;},reportValidity(){return true;},addEventListener(t,f){handlers.set(id+':'+t,f);},querySelectorAll(selector){assert.equal(selector,'input[type="radio"]:checked');return selectedInputs();},setAttribute(k,v){this.attrs[k]=v;}}); } return nodes.get(id);};
   const selectedInputs=()=>[...html.matchAll(/<label><input type="radio" name="([^"]+)" value="([^"]+)"[^>]*>([^<]+)<\/label>/g)]
    .filter(([,name,value])=>answers[name]===value).map(([,name,,label])=>({name,labels:[{textContent:label}]}));
   const answers={industry:'finance',challenge:'costs',size:'1-10',speed:'weeks',aiuse:'none',outcome:'save-time',deploy:'saas',name:'Synthetic Visitor',email:'visitor@example.test',[turnstileResponseField]:'synthetic-token'};
   const simulatedFormData=class{
    constructor(form){this.form=form;}
    entries(){
     const {name,email,[turnstileResponseField]:token,...questions}=answers;
     return this.form===get('dq')?Object.entries(questions):[['name',name],['email',email],[turnstileResponseField,token]];
    }
   };
   // These keys are the names the questionnaire looks up in the browser.
   const platformGlobals=Object.fromEntries([
    ['FormData',simulatedFormData],['AbortController',AbortController],['TextEncoder',TextEncoder]
   ]);
   vm.runInNewContext(script,{
    document:{getElementById:get,documentElement:{lang:expected}},...platformGlobals,
    setTimeout,clearTimeout,console,
    crypto:{randomUUID,subtle:{digest(algorithm,data){return mockPromise(()=>Uint8Array.from(createHash('sha256').update(data).digest()).buffer);}}},
    navigator:{locks:{request(key,options,callback){return mockPromise(()=>callback({name:key}));}}},
    localStorage:{getItem(k){return storage.get(k)??null;},setItem(k,v){storage.set(k,v);}},
    fetch:(url,options)=>mockPromise(()=>{
     requests.push({url,options});
     if(mode==='uncertain'){throw Error('offline fixture');}
     const {requestId}=JSON.parse(options.body);
     return{status:mode==='accepted'?copyAcceptedStatus:copyRejectedStatus,json:()=>mockPromise(()=>({success:mode==='accepted',status:mode==='accepted'?'accepted':'rejected',requestId}))};
    })
   });
   // The client catches provider failures, so assertions must stay outside its fetch.
   const validateRequest=({url,options})=>{
    assert.equal(url,'https://discovery-api.ziontechgroup.com/v1/discovery');
    assert.equal(options.method,'POST');
    assert.equal(options.headers['Content-Type'],'application/json');
    assert.equal(options.headers.Accept,'application/json');
    const body=JSON.parse(options.body);
    assert.deepEqual(Object.keys(body).sort(),['industry','challenge','size','speed','aiuse','outcome','deploy','name','email','locale','requestId','turnstileToken'].sort(),'Only structured participant/answer/challenge fields');
    assert.equal(body.email,answers.email);assert.equal(body.locale,l);assert.equal(body.turnstileToken,'synthetic-token');
    assert.match(body.requestId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    return body;
   };
   const event={preventDefault(){}};
   handlers.get('dq:submit')(event);assert.equal(requests.length,0);assert.equal(get('dq-copy-options').hidden,false);assert.equal(get('dq-copy-options').open,false);
   get('dq-copy-options').open=true;await handlers.get('dq-copy:submit')(event);assert.equal(requests.length,1);assert.equal(button.disabled,false);assert.equal(get('dq-copy').attrs['aria-busy'],'false');assert.equal(get('dq-results').hidden,false);assert.match(get('dq-results').innerHTML,/<strong>.+<\/strong>/,'Resource types visible');
   const download=get('dq-results').innerHTML.match(/<a\b[^>]*id="dq-download"[^>]*download="zion-discovery-summary\.txt"[^>]*>([^<]+)<\/a>/);
   assert(download,'Local report download remains available: '+l+'/'+mode);
   assert.equal(download[1],l==='pt'?'Baixar resumo (.txt)':renderer.C[l].ui[10],'Localized download label: '+l);
   if(l!=='pt') { assert.doesNotMatch(get('dq-results').innerHTML+get('dq-mail-status').textContent+get('dq-fallback').innerHTML,/Suas recomendações|Solicitação aceita|Não foi possível|Enviar estes resultados|Referência:/,'No Portuguese state text in '+l); }
   const originalId=validateRequest(requests[0]).requestId;
   const reference=(l==='pt'?' Referência: ':renderer.C[l].ui[15])+originalId;
   assert.equal(get('dq-mail-status').textContent,statuses[mode]+reference,'Honest localized delivery state: '+l+'/'+mode);
   if(mode!=='accepted') { assert.match(get('dq-fallback').innerHTML,/mailto:visitor%40example.test\?cc=commercial@ziontechgroup.com/); }
   await handlers.get('dq-copy:submit')(event);assert.equal(requests.length,mode==='rejected'?2:1,'Retry policy '+l+'/'+mode);
   assert.equal(validateRequest(requests.at(-1)).requestId,originalId,'Never rotate a logical submission ID on retry');
  } catch (error) {
   throw new Error('Discovery runtime checks failed for '+l+'/'+mode+': '+file,{cause:error});
  }
 }
}
async function main(){
 for(const [l,file]of files) {
  await check(l,file).catch(error=>{throw new Error('Discovery locale QA failed for '+l+': '+file,{cause:error});});
 }
 process.stdout.write('PASS five Discovery languages: local recommendations without name/email and optional copy, free schema, reciprocal metadata, canonical runtime parity, localized UI, mocked delivery states and duplicate suppression (15 scenarios).'+(sourceParity?' Committed sources match the authored generator.':'')+'\n');
}
main().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
