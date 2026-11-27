import {describe,it,expect} from 'vitest';
import {readSave,checksum,expAt} from './parser';
import profile from './data/profile.json';
import {emptyState,mergeRoster,declareDead,alive,linkPair} from './model';
import {fixture} from './testFixture';
describe('Import RR 4.1',()=>{
 it('ne propage pas une mort en mode solo et conserve les anciennes paires',()=>{const r=readSave(fixture(719).buffer);let s=mergeRoster(mergeRoster(emptyState(),'A',r),'B',r);s=linkPair(s,r.mons[0].id,r.mons[1].id);s=declareDead(s,'A',r.mons[0].id,false);expect(alive(s,'B').some(m=>m.id===r.mons[1].id)).toBe(true);expect(s.pairs).toHaveLength(1);});
 it('lit équipe et dernière des 25 boîtes, niveaux, IV, attaques et talent caché',()=>{const r=readSave(fixture().buffer);expect(r.counter).toBe(2);expect(r.mons).toHaveLength(2);expect(r.mons[0]).toMatchObject({species:'Bulbasaur',level:15,nature:'Adamant',currentHP:40});expect(r.mons[1]).toMatchObject({species:'Charmander',level:20,location:'Boîte 25 · 30',abilitySlot:2,moves:['Ember']});});
 it('rejette une save state et des checksums invalides',()=>{expect(()=>readSave(new ArrayBuffer(256))).toThrow();const b=fixture();b[20]^=1;b[14*4096+20]^=1;expect(()=>readSave(b.buffer)).toThrow(/checksum/);});
 it('revient au bloc complet précédent sans mélanger les secteurs',()=>{const b=fixture();b[14*4096+4096+100]^=1;const r=readSave(b.buffer);expect(r.counter).toBe(1);expect(r.warnings.join()).toContain('corrompu');});
 it('gère le débordement du compteur de sauvegarde',()=>{const b=fixture(),v=new DataView(b.buffer);for(let i=0;i<14;i++){v.setUint32(i*4096+4092,0xffffffff,true);v.setUint32((i+14)*4096+4092,0,true);}expect(readSave(b.buffer).counter).toBe(0);});
 it('accepte une annexe RTC de 16 octets',()=>{const b=new Uint8Array(131088);b.set(fixture());expect(readSave(b.buffer).mons).toHaveLength(2);});
 it('ne ressuscite pas les morts après réimportation',()=>{const r=readSave(fixture(719).buffer);let s=mergeRoster(emptyState(),'A',r);s=declareDead(s,'A',r.mons[0].id);s=mergeRoster(s,'A',r);expect(alive(s,'A')).toHaveLength(1);expect(Object.keys(s.deaths)).toHaveLength(1);});
 it('propage une mort au partenaire et conserve la paire au réimport',()=>{const r=readSave(fixture(719).buffer);let s=mergeRoster(mergeRoster(emptyState(),'A',r),'B',r);s=linkPair(s,r.mons[0].id,r.mons[1].id);s=declareDead(s,'A',r.mons[0].id);s=mergeRoster(s,'B',r);expect(alive(s,'B').some(m=>m.id===r.mons[1].id)).toBe(false);expect(s.pairs).toHaveLength(1);});
});

