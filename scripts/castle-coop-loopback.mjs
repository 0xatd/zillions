// Explicit local three-operator playtest. No external room or credentials.
import {relay} from './coop-test-relay.mjs';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir=process.env.CCD_RUN_DIR;if(!dir)throw new Error('Set CCD_RUN_DIR to a new evidence directory');
mkdirSync(dir,{recursive:true});const r=await relay(),site=await startReviewServer();
writeFileSync(dir+'/network.json',JSON.stringify({origin:site.url,relay:r.url}));
console.log('Local room server ready:',site.url);
