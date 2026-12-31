/* eslint-disable -- audit reproduction script, not product code */
// Builds apps/web into a scratch outDir and reports sizes. Usage (from repo root): node bundle.mjs <outDir> [shake]
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import {pathToFileURL} from 'node:url';
const [out,mode]=process.argv.slice(2); const repo=process.cwd(); const web=path.join(repo,'apps/web');
const {build}=await import(pathToFileURL(path.join(repo,'node_modules/vite/dist/node/index.js')).href);
const mods={};const reached=new Set();
const report={name:'report',enforce:'post',generateBundle(_,b){for(const c of Object.values(b))if(c.type==='chunk')for(const [id,m] of Object.entries(c.modules)){if(id.includes("/apps/web/src/")&&m.renderedLength>0)reached.add(id.split('/apps/web/src/')[1]);if(id.includes('@corefoundry-labs'))mods[id.split("@corefoundry-labs/")[1]]=m.renderedLength}}};
// experiment only: treat forge-ui/forge-icons JS as side-effect free (their CSS stays attached to the modules that survive)
const shake={name:'shake',enforce:'pre',async resolveId(s,i,o){const r=await this.resolve(s,i,{...o,skipSelf:true});if(r&&/@corefoundry-labs[\\/]forge-(ui|icons)[\\/]dist[\\/].*\.js$/.test(r.id))return {...r,moduleSideEffects:false};return null}};
await build({root:web,configFile:path.join(web,'vite.config.ts'),logLevel:'error',plugins:mode==='shake'?[shake,report]:[report],build:{outDir:out,emptyOutDir:true}});
const size=f=>{const b=fs.readFileSync(f);return [b.length,zlib.gzipSync(b,{level:9}).length]};
const tot={js:[0,0,0],css:[0,0,0]};
for(const f of fs.readdirSync(path.join(out,'assets'))){const e=f.split('.').pop();if(!tot[e])continue;const [r,g]=size(path.join(out,'assets',f));tot[e][0]+=r;tot[e][1]+=g;tot[e][2]++}
console.log('mode',mode||'as-is','[bytes,gzip,files]',JSON.stringify(tot));
const g={};for(const [k,v] of Object.entries(mods)){const p=k.split('/')[0];g[p]??={modules:0,renderedJs:0};g[p].modules++;g[p].renderedJs+=v}
console.log(g);
const css=Object.keys(mods).filter(k=>k.startsWith('forge-ui')&&k.endsWith('.css')).map(k=>path.basename(k).replace('.module.css',''));
console.log('forge-ui css modules bundled',css.length,css.sort().join(','));
const w=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?w(d+'/'+e.name):[d+'/'+e.name]);
const imp=w('apps/web/src').filter(f=>/\.tsx?$/.test(f)&&!/\.test\.|\/test\/|component-gallery/.test(f)&&/from '@corefoundry-labs|import '@corefoundry-labs/.test(fs.readFileSync(f,'utf8'))).map(f=>f.slice('apps/web/src/'.length));
console.log('importing prod-classified files',imp.length,'not rendered in bundle:',imp.filter(f=>!reached.has(f)));
