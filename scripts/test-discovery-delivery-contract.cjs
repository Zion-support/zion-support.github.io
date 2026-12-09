'use strict';
// Compatibility entry point: validate the real transactional questionnaires.
// Every request made by the behavioral suites is mocked.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test'),{spawnSync}=require('node:child_process');
const {validateMarkup}=require('./discovery-markup-contract.cjs');
let root=path.resolve(process.env.DISCOVERY_ROOT||'public');
if(process.env.DISCOVERY_HTML){
 const file=path.resolve(process.env.DISCOVERY_HTML),html=fs.readFileSync(file,'utf8');
 const language=html.match(/<html\b[^>]*lang=["']([^"']+)/i)?.[1];
 validateMarkup(html,language==='pt-BR'?'pt':language);
 root=path.dirname(path.dirname(file));
 if(['en','pt','es','fr','de'].includes(path.basename(root)))root=path.dirname(root);
}
function run(script,args=[]){
 const result=spawnSync(process.execPath,[path.join(__dirname,script),...args],{encoding:'utf8',timeout:60000});
 assert.equal(result.status,0,result.error?.message||result.stderr||result.stdout);
 console.log(result.stdout.trim());
}
test('current questionnaire: strict recipients, reports, acknowledgement and durable duplicate suppression',()=>run('test-discovery-current-form.cjs',[path.join(root,'discovery/index.html')]));
test('five actual language editions: same contract and localized states',()=>run('test-discovery-locales.cjs',[root]));
