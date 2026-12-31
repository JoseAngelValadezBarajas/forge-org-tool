/* eslint-disable -- audit probe: loopback connections with plain Node. node loopback-node.cjs [count] */
const net=require('net');const N=+process.argv[2]||20000;
const server=net.createServer(s=>s.end('x'));
server.listen(0,'127.0.0.1',async()=>{const port=server.address().port;let done=0;const slow=[],errors={};
const one=()=>new Promise(res=>{const t=performance.now();const c=net.connect(port,'127.0.0.1');
c.on('connect',()=>{const d=performance.now()-t;if(d>400)slow.push(Math.round(d))});c.on('data',()=>{});
c.on('error',e=>{errors[e.code]=(errors[e.code]||0)+1});c.on('close',()=>res())});
const worker=async()=>{while(done<N){done++;await one()}};await Promise.all(Array.from({length:6},worker));
console.log('connections',N,'slow>400ms',slow.length,slow.slice(0,12).join(','),'errors',JSON.stringify(errors));server.close()})
