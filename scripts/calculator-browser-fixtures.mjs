import fs from 'node:fs';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {fixture}=await server.ssrLoadModule('/src/testFixture.ts');
 const {readSave,checksum,expAt}=await server.ssrLoadModule('/src/parser.ts');
 const out='.test-temp/calculator-state-browser';fs.mkdirSync(out,{recursive:true});const b=fixture(719);fs.writeFileSync(out+'/before.sav',b);
 const p=15*4096+56,v=new DataView(b.buffer);v.setUint16(p+32,2,true);v.setUint32(p+36,expAt(3,25),true);b[p+84]=25;v.setUint16(p+44,22,true);v.setUint16(p+34,186,true);v.setUint16(p+86,50,true);
 for(const off of [88,90,92,94,96,98])v.setUint16(p+off,65,true);v.setUint16(15*4096+4086,checksum(b,15*4096,4080),true);fs.writeFileSync(out+'/after.sav',b);
 const before=readSave(fixture(719).buffer,'before.sav'),after=readSave(b.buffer,'after.sav');before.importRevision='browser-before';after.importRevision='browser-after';fs.writeFileSync(out+'/rosters.json',JSON.stringify({before,after}));
 console.log('Synthetic browser fixtures generated. No personal save or ROM used.');
}finally{await server.close();}
