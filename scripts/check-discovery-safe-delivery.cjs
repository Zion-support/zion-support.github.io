'use strict';
// Retained CLI entry point. No real requests; fail on any contract assertion.
const path=require('node:path'),{spawnSync}=require('node:child_process');
const result=spawnSync(process.execPath,['--test',path.join(__dirname,'test-discovery-delivery-contract.cjs')],{
 stdio:'inherit',env:{...process.env,DISCOVERY_HTML:process.argv[2]||path.resolve(__dirname,'../public/discovery/index.html')}
});
if(result.error)throw result.error;
process.exitCode=result.status===0?0:1;
