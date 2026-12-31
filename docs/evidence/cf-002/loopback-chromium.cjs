/* eslint-disable -- audit probe: Chromium against a minimal server. node loopback-chromium.cjs <repo root> */
const http=require('http'),path=require('path');const {chromium}=require(path.resolve(process.argv[2],'node_modules/@playwright/test'));
const server=http.createServer((q,r)=>{if(q.url!=='/'){r.setHeader('connection','close')}r.end('<p>ok</p>')});
server.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch();const p=await b.newPage();const bad={};
p.on('requestfailed',q=>{const e=q.failure().errorText;bad[e]=(bad[e]||0)+1});
const base='http://127.0.0.1:'+server.address().port;await p.goto(base);
for(let round=0;round<10;round++){await p.evaluate(async()=>{let n=0;const w=async()=>{while(n<600){n++;try{await fetch('/x?'+n,{cache:'no-store'})}catch{}}};await Promise.all(Array.from({length:6},w))})}
console.log('requests',6000,'failed',JSON.stringify(bad));await b.close();server.close()})
