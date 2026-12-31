/* eslint-disable -- audit reproduction script, not product code */
// Read-only import inventory. Usage: node inv.cjs <toolRepo> <pkgRepo>
const fs=require('fs'),path=require('path');
const [tool,pk]=process.argv.slice(2);
const ts=require(path.resolve(tool,'node_modules/typescript'));
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{const p=path.join(d,e.name);return e.isDirectory()?walk(p):[p]});
const src=path.join(tool,'apps/web/src');
const cls=f=>/\.test\.|[\\/]test[\\/]/.test(f)?'test':/component-gallery/.test(f)?'gallery':'prod';
const uses={},files={};
for(const f of walk(src).filter(f=>/\.tsx?$/.test(f))){
  const sf=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
  for(const s of sf.statements){
    if(!(ts.isImportDeclaration(s)||ts.isExportDeclaration(s))||!s.moduleSpecifier)continue;
    const m=s.moduleSpecifier.text; if(!m.startsWith('@corefoundry-labs/'))continue;
    const c=cls(f); (files[c]??=[]).push([path.relative(src,f).replace(/\\/g,'/'),m]);
    const b=s.importClause?.namedBindings??s.exportClause;
    const names=b?(b.elements?b.elements.map(e=>({n:(e.propertyName??e.name).text,t:!!(e.isTypeOnly||s.importClause?.isTypeOnly)})):[{n:'*',t:false}]):[{n:'(side-effect)',t:false}];
    for(const {n,t} of names){const k=m+'|'+n;(uses[k]??={type:t,prod:new Set(),gallery:new Set(),test:new Set()})[c].add(path.relative(src,f).replace(/\\/g,'/'));}
  }
}
console.log('== declarations per class');for(const c in files)console.log(c,'decls',files[c].length,'files',new Set(files[c].map(x=>x[0])).size);
const per={};for(const c in files)for(const [,m] of files[c]){const k=c+' '+m;per[k]=(per[k]||0)+1}console.log(per);
console.log('== symbols: pkg|name|type|prodFiles|galleryFiles|testFiles');
for(const k of Object.keys(uses).sort()){const u=uses[k];console.log(k,u.type?'T':'V',u.prod.size,u.gallery.size,u.test.size)}
// public exports
const pkgSrc=path.join(pk,'packages');
function exportsOf(entry){const p=ts.createProgram([entry],{jsx:4,module:99,moduleResolution:100,target:9,noEmit:true,skipLibCheck:true});const c=p.getTypeChecker();return c.getExportsOfModule(c.getSymbolAtLocation(p.getSourceFile(entry))).map(s=>{const a=s.flags&ts.SymbolFlags.Alias?c.getAliasedSymbol(s):s;return {n:s.name,v:!!(a.flags&ts.SymbolFlags.Value)}})}
for(const [name,entry] of [['@corefoundry-labs/forge-ui','ui/src/index.ts'],['@corefoundry-labs/forge-icons','icons/src/index.ts'],['@corefoundry-labs/forge-tokens/theme-v2','tokens/src/theme-v2/index.ts']]){
  const ex=exportsOf(path.resolve(pkgSrc,entry).replace(/\\/g,'/'));
  const vals=ex.filter(e=>e.v),usedP=vals.filter(e=>uses[name+'|'+e.n]?.prod.size),usedAny=vals.filter(e=>uses[name+'|'+e.n]);
  console.log('==',name,'exports',ex.length,'values',vals.length,'types',ex.length-vals.length,'valuesUsedProd',usedP.length,'valuesUsedAny',usedAny.length);
  console.log('prod:',usedP.map(e=>e.n).join(','));
  console.log('onlyGalleryOrTest:',usedAny.filter(e=>!usedP.includes(e)).map(e=>e.n).join(','));
  console.log('unused:',vals.filter(e=>!usedAny.includes(e)).map(e=>e.n).join(','));
}
// closure of forge-ui sources reachable from prod value imports
const ui=path.resolve(pkgSrc,'ui/src');
const idx=ts.createSourceFile('i',fs.readFileSync(ui+'/index.ts','utf8'),99,true);
const where={};for(const s of idx.statements){if(ts.isExportDeclaration(s)&&s.moduleSpecifier&&s.exportClause)for(const e of s.exportClause.elements)where[e.name.text]=s.moduleSpecifier.text}
const resolve=(from,spec)=>{const b=path.resolve(path.dirname(from),spec);for(const c of [b,b+'.ts',b+'.tsx',b.replace(/\.js$/,'.ts'),b.replace(/\.js$/,'.tsx'),b+'/index.ts',b+'/index.tsx'])if(fs.existsSync(c)&&fs.statSync(c).isFile())return c};
function closure(names){const seen=new Set(),ext=new Set();const q=names.map(n=>where[n]&&resolve(ui+'/index.ts',where[n])).filter(Boolean);
 while(q.length){const f=q.pop();if(seen.has(f))continue;seen.add(f);if(!/\.tsx?$/.test(f))continue;const sf=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),99,true);
  for(const s of sf.statements){if(!(ts.isImportDeclaration(s)||ts.isExportDeclaration(s))||!s.moduleSpecifier)continue;const m=s.moduleSpecifier.text;if(m.startsWith('.')){const r=resolve(f,m);if(r)q.push(r);else ext.add('UNRESOLVED '+m)}else{const b=s.importClause?.namedBindings;ext.add(m+(b?.elements&&m.includes('forge-icons')?':'+b.elements.map(e=>e.name.text).join('+'):''))}}}
 return {seen,ext}}
const prodNames=Object.entries(uses).filter(([k,u])=>k.startsWith('@corefoundry-labs/forge-ui|')&&u.prod.size&&!u.type).map(([k])=>k.split('|')[1]);
const all=walk(ui).filter(f=>!/\.test\./.test(f));
const loc=a=>a.reduce((n,f)=>n+fs.readFileSync(f,'utf8').split('\n').length,0);
const {seen,ext}=closure(prodNames);
const stat=a=>({ts:a.filter(f=>/\.tsx?$/.test(f)).length,tsLines:loc(a.filter(f=>/\.tsx?$/.test(f))),css:a.filter(f=>/\.css$/.test(f)).length,cssLines:loc(a.filter(f=>/\.css$/.test(f)))});
console.log('== ui whole src',stat(all),'closure prod',stat([...seen]));
console.log('closure files:',[...seen].map(f=>path.relative(ui,f).replace(/\\/g,'/')).sort().join(' '));
console.log('closure externals:',[...ext].join(' ; '));
for(const d of ['tokens/src','icons/src']){const a=walk(path.join(pkgSrc,d)).filter(f=>!/\.test\./.test(f));console.log('==',d,stat(a))}
console.log('ui tests',walk(path.resolve(pkgSrc,'ui')).filter(f=>/\.test\.(tsx?|mjs)$/.test(f)&&!/node_modules|dist/.test(f)).length);
