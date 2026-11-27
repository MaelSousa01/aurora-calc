import {checksum,expAt} from './parser';
import profile from './data/profile.json';
export function fixture(pcSlot=749){
 const b=new Uint8Array(131072),v=new DataView(b.buffer);b.fill(255,0,131072);
 for(let s=0;s<2;s++)for(let id=0;id<14;id++){const off=(s*14+id)*4096;b.fill(0,off,off+4080);v.setUint16(off+4084,id,true);v.setUint32(off+4088,0x08012025,true);v.setUint32(off+4092,s+1,true);}
 for(let s=0;s<2;s++){const base=s*14*4096;v.setUint32(base+10,12345,true);b[base]=187;b[base+1]=255;b[base+0xf2b]=4;b[base+4096+52]=1;const p=base+4096+56;v.setUint32(p,100003,true);v.setUint32(p+4,12345,true);b.fill(255,p+8,p+18);v.setUint16(p+32,1,true);v.setUint32(p+36,expAt(3,15),true);v.setUint16(p+44,33,true);b[p+52]=35;v.setUint32(p+72,0x3fffffff,true);b[p+84]=15;v.setUint16(p+86,40,true);for(const o of [88,90,92,94,96,98])v.setUint16(p+o,40,true);}
 b.fill(0,30*4096,32*4096);
 // PC slot 750, fragmented stream. Verifies the last box, not just the first 14.
 const stream=new Uint8Array(43500),sv=new DataView(stream.buffer),o=pcSlot*58;sv.setUint32(o,200010,true);sv.setUint32(o+4,12345,true);stream.fill(255,o+8,o+18);sv.setUint16(o+28,4,true);sv.setUint32(o+32,expAt(3,20),true);sv.setBigUint64(o+36,BigInt(52)<<24n,true);sv.setUint32(o+54,0xbfffffff,true);
 for(let s=0;s<2;s++){let c=0;for(const[id,a,z]of profile.storage.pc.regions){const off=(id<14?(s*14+id)*4096:id*4096)+a;b.set(stream.subarray(c,c+z-a),off);c+=z-a;}}
 for(let s=0;s<2;s++)for(let id=0;id<14;id++){const off=(s*14+id)*4096;v.setUint16(off+4086,checksum(b,off,(profile.container.checksum.lengths as Record<string,number>)[id]??4080),true);}
 return b;
}

