'use strict';
// Validate actual assembled pages and their existing homepage journeys.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {validateMarkup}=require('./discovery-markup-contract.cjs');
const out=path.resolve(process.argv[2]||'out');
validateMarkup(fs.readFileSync(path.join(out,'discovery/index.html'),'utf8'),'pt');
for(const locale of ['en','pt','es','fr','de']){
 const file=path.join(out,locale,'discovery/index.html');
 validateMarkup(fs.readFileSync(file,'utf8'),locale);
 const home=fs.readFileSync(path.join(out,locale==='pt'?'index.html':locale+'/index.html'),'utf8');
 assert(home.includes('id="discovery-pilot-journey"'),'Localized homepage journey missing: '+locale);
}
const result=spawnSync(process.execPath,['--test',path.join(__dirname,'test-discovery-delivery-contract.cjs')],{encoding:'utf8',timeout:60000,env:{...process.env,DISCOVERY_ROOT:out}});
assert.equal(result.status,0,result.error?.message||result.stderr||result.stdout);
console.log(result.stdout.trim());
console.log('Six actual questionnaire routes and five retained homepage journeys passed; all delivery requests mocked.');
