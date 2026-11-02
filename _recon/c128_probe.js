
const fs=require('fs'),vm=require('vm');
const sb={window:{},console,Uint8Array,Array,Math,String,Number,Object,JSON};
sb.globalThis=sb;vm.createContext(sb);
vm.runInContext(fs.readFileSync('site/assets/js/barcode-core.js','utf8'),sb);
const B=sb.window.BarcodeCore;
const out=[];
for(const t of ["ABC-123","1234567890","HELLO","Code 128 Test","12345","1234567","ABC12345678","a","Z","xOy"]){
  const r=B.encode('code128',t);
  out.push({text:t,bits:r.bits});
}
fs.writeFileSync('_recon/c128_dump.json',JSON.stringify(out));
