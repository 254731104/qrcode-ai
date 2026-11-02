const fs=require('fs'),vm=require('vm');
const sb={window:{},console,Uint8Array,Array,Math,String,Number,Object,JSON};
sb.globalThis=sb;vm.createContext(sb);
vm.runInContext(fs.readFileSync('site/assets/js/dm-core.js','utf8'),sb);
const D=sb.window.DMCode;
const cases=[];
// short payloads -> small symbols
for(const t of ['X','12','123','12345','HELLO','ABC-123','1234567890','A1B2','Data Matrix ECC-200 test','https://qra.com']) {
  const r=D.encode(t);
  if(r.invalid){ console.log('skip',t,r.reason); continue; }
  cases.push({text:t,size:r.size,matrix:r.matrix,encoded:D.encodeAscii(t).length});
}
// long payloads -> multi-block symbols (interleaved ECC)
for(const n of [50, 120, 200, 400, 700, 1000, 1400]) {
  const t = 'A'.repeat(n);
  const r=D.encode(t);
  if(r.invalid){ console.log('skip len',n,r.reason); continue; }
  cases.push({text:t.slice(0,20)+'...('+n+')',size:r.size,matrix:r.matrix,encoded:D.encodeAscii(t).length, raw:t});
}
fs.writeFileSync('_recon/dm_dump.json',JSON.stringify({cases}));
console.log('dumped',cases.length,'cases, sizes:', cases.map(c=>c.size).join(','));
