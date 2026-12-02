import trainerRules from './data/progression-trainers.json';
import {it,expect} from 'vitest';
import {fixture} from './testFixture';
import {checksum,readSave} from './parser';
import {badgeVictories,completedCombats,readSaveProgression} from './saveProgression';
import {fightGroups} from './duel';
import {availableCombats} from './combatOptions';
const setBadge=(bytes:Uint8Array,slot:number,mask:number)=>{const offset=(slot*14+1)*4096;bytes[offset+0xfe4]=mask;new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);};
it('reconnait Archer au Mont Selenite avant le Pont Pepite sans confondre les autres Archer',()=>{
 const bytes=fixture(),offset=15*4096,flag=0x500+46;
 bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);
 new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);
 const done=completedCombats([],readSave(bytes.buffer).progression);
 expect(done).toContain('progress-7');
 expect(done).not.toContain('progress-8');
 expect(done).not.toContain('progress-9');
 expect(done).not.toContain('progress-14');
 expect(availableCombats(done).some(o=>o.boss.id===fightGroups.find(g=>g.id==='progress-7')?.variants[0].id)).toBe(false);
});
it.each(badgeVictories)('identifie uniquement la victoire de $trainer à partir de son badge',rule=>{
 const bytes=fixture();setBadge(bytes,1,1<<(rule.flag-0x820));const roster=readSave(bytes.buffer);
 expect(roster.progression?.victories.map(v=>v.groupId)).toEqual([rule.groupId]);
 const group=fightGroups.find(g=>g.id===rule.groupId)!;expect(group).toBeDefined();expect(group.name).not.toContain('REMATCH');expect(group.variants[0].category).toBe('Kanto Leaders');
 expect(group.name.toLowerCase().replace(/[^a-z]/g,'')).toBe(rule.trainer.toLowerCase().replace(/[^a-z]/g,''));
 const done=completedCombats([],roster.progression);expect(availableCombats(done).some(o=>group.variants.some(b=>b.id===o.boss.id))).toBe(false);
});
it('ne déduit pas tous les badges précédents ni les rematchs ou les Giovanni',()=>{const bytes=fixture();setBadge(bytes,1,128);const wins=readSave(bytes.buffer).progression!.victories;expect(wins.map(v=>v.trainer)).toEqual(['Clair']);expect(wins.some(v=>/Giovanni|Rematch/i.test(v.trainer))).toBe(false);});
it('utilise le bloc valide le plus récent et ignore un bloc plus récent corrompu',()=>{
 const bytes=fixture();setBadge(bytes,0,1);setBadge(bytes,1,2);expect(readSave(bytes.buffer).progression!.victories[0].trainer).toBe('Misty');bytes[(14+1)*4096+0xfe4]^=4;expect(readSave(bytes.buffer).progression!.victories[0].trainer).toBe('Brock');
});
it('respecte les numéros logiques quand les secteurs physiques sont permutés',()=>{const bytes=fixture(),a=15*4096,b=16*4096;setBadge(bytes,1,8);const old=bytes.slice(a,a+4096);bytes.copyWithin(a,b,b+4096);bytes.set(old,b);expect(readSave(bytes.buffer).progression!.victories[0].trainer).toBe('Erika');});
it("conserve les saisies manuelles sans figer les détections d'un ancien import",()=>{expect(completedCombats(['progress-4','progress-5'],{source:'rr41-badge-flags',victories:[{...badgeVictories[0],reason:'test'}]})).toEqual(['progress-4','progress-5','progress-1','progress-2']);expect(completedCombats(['progress-4'],{source:'rr41-badge-flags',victories:[]})).toEqual(['progress-4']);expect(readSave(fixture().buffer).progression?.victories).toEqual([]);expect(readSaveProgression(new Uint8Array(5),new Map())).toBeUndefined();});

it('détecte le Rocket de la CT Tunnel sans valider le Rocket du Pont Pépite',()=>{const bytes=fixture(),offset=15*4096,flag=0x663;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);const roster=readSave(bytes.buffer),done=completedCombats([],roster.progression);expect(done).toContain('progress-17');expect(done).not.toContain('progress-14');const grunt=fightGroups.find(g=>g.id==='progress-17')!;expect(grunt.location).toBe('DIG HOUSE');expect(availableCombats(done).some(o=>grunt.variants.some(b=>b.id===o.boss.id))).toBe(false);});
it('ne déduit pas une victoire du seul nom Tunnel dans les attaques ou objets',()=>{const roster=readSave(fixture().buffer);roster.mons[0].moves=['Dig'];roster.inventory={items:[{id:316,name:'TM28',pocket:'tm',quantity:1}],warnings:[]};expect(completedCombats([],roster.progression)).not.toContain('progress-17');});

it.each(trainerRules.rules)('valide uniquement $trainer avec son propre flag de victoire',rule=>{const bytes=fixture(),offset=15*4096,flag=0x500+rule.trainerId;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);const roster=readSave(bytes.buffer),wins=roster.progression!.victories;expect(wins.map(v=>v.groupId)).toEqual([rule.groupId]);const group=fightGroups.find(g=>g.id===rule.groupId)!;expect(availableCombats(completedCombats([],roster.progression)).some(o=>group.variants.some(b=>b.id===o.boss.id))).toBe(false);});
it('sépare les flags du musée, du postgame et des rematchs',()=>{const bytes=fixture(),offset=15*4096;for(const id of [43,414]){const flag=0x500+id;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);}new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);const done=completedCombats([],readSave(bytes.buffer).progression);expect(done).not.toContain('progress-4');expect(done).not.toContain('progress-62');});

it('sépare le Rocket du pont et le rematch de Misty des premières victoires',()=>{
 const bytes=fixture(),offset=15*4096;for(const id of [356,48]){const flag=0x500+id;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);}new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);
 const done=completedCombats([],readSave(bytes.buffer).progression);expect(done).toEqual(expect.arrayContaining(['progress-14','progress-63','progress-6','progress-7','progress-9','progress-10','progress-11','progress-12','progress-13']));expect(done).not.toContain('progress-17');expect(done).not.toContain('progress-16');
});
it('retire les nouvelles détections lors d’un réimport antérieur sans perdre les saisies manuelles',()=>{
 const bytes=fixture(),offset=15*4096,flag=0x500+406;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);
 expect(completedCombats(['progress-7'],readSave(bytes.buffer).progression)).toEqual(['progress-7','progress-84']);
 expect(completedCombats(['progress-7'],readSave(fixture().buffer).progression)).toEqual(['progress-7']);
});

it('ignore les autres rencontres de même nom et les marqueurs voisins',()=>{
 const bytes=fixture(),offset=15*4096;for(const id of [32,76,125,297,111,124]){const flag=0x500+id;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);}new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);
 expect(readSave(bytes.buffer).progression?.victories).toEqual([]);
});

it('déduit Falkner du badge de Pierre sans valider le rival facultatif ni Ace Nelle',()=>{const bytes=fixture();setBadge(bytes,1,1);const p=readSave(bytes.buffer).progression;const done=completedCombats([],p);expect(done).toContain('progress-5');expect(done).toContain('progress-4');expect(done).not.toContain('progress-0');expect(done).not.toContain('progress-3');expect(done).toContain('progress-1');expect(done).toContain('progress-2');expect(completedCombats([],readSave(fixture().buffer).progression)).not.toContain('progress-4');});
it('détecte Brendan et Anne via leurs propres victoires et ne confond pas les autres Brendan',()=>{for(const [id,group] of [[44,'progress-1'],[4,'progress-2']] as const){const bytes=fixture(),offset=15*4096,flag=0x500+id;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);expect(completedCombats([],readSave(bytes.buffer).progression)).toEqual([group]);}const bytes=fixture(),offset=15*4096,flag=0x500+26;bytes[offset+0xee0+(flag>>>3)]|=1<<(flag&7);new DataView(bytes.buffer).setUint16(offset+4086,checksum(bytes,offset,4080),true);expect(completedCombats([],readSave(bytes.buffer).progression)).not.toContain('progress-1');});

it('complète un ancien import avec Pierre et Falkner déjà détectés sans doublonner',()=>{const p={source:'rr41-badge-flags' as const,victories:[{...badgeVictories[0],reason:'ancien import'},{groupId:'progress-4',trainer:'Falkner',flag:0x52d,reason:'victoire directe'}]};const done=completedCombats([],p);for(const id of ['progress-1','progress-2','progress-4','progress-5'])expect(done.filter(v=>v===id)).toHaveLength(1);expect(done).not.toContain('progress-0');expect(done).not.toContain('progress-3');expect(completedCombats([],undefined)).toEqual([]);});

it('déduit le S.S. Anne de HM01, jamais du nom ou d’une attaque',()=>{
 const bag=(id:number,pocket='tm',quantity=1)=>({items:[{id,name:'HM01',pocket,quantity}],warnings:[]});
 expect(completedCombats([],undefined,bag(339))).toEqual(['progress-18','progress-19','progress-20']);
 for(const inv of [bag(338),bag(339,'main'),bag(339,'tm',0)])expect(completedCombats([],undefined,inv)).toEqual([]);
 expect(completedCombats([],undefined)).toEqual([]);
});
it.each(['progress-9','progress-10','progress-11','progress-12','progress-13','progress-14'])('déduit Archer et Miguel du passage au Pont Pépite : %s',groupId=>{
 const done=completedCombats([],{source:'rr41-victory-flags',victories:[{groupId,trainer:'Pont Pépite',flag:0x600,reason:'test'}]});
 expect(done).toContain('progress-7');expect(done).toContain('progress-6');
 for(const optional of ['progress-0','progress-3','progress-15','progress-21'])expect(done).not.toContain(optional);
});
it('isole les joueurs et retire les déductions avec un ancien sac réimporté',()=>{
 const inventory={items:[{id:339,name:'HM01',pocket:'tm',quantity:1}],warnings:[]};
 expect(completedCombats([],undefined,inventory)).toContain('progress-20');
 expect(completedCombats(['progress-15'],undefined,{items:[],warnings:[]})).toEqual(['progress-15']);
 expect(completedCombats([],undefined,inventory).filter(id=>id==='progress-20')).toHaveLength(1);
});

it('lit réellement HM01 dans le sac d’une sauvegarde sans dépendre du nom traduit',()=>{const bytes=fixture(),v=new DataView(bytes.buffer);v.setUint16(30*4096+996,339,true);v.setUint16(30*4096+998,1,true);const roster=readSave(bytes.buffer);expect(roster.inventory?.items.some(i=>i.id===339)).toBe(true);expect(completedCombats([],roster.progression,roster.inventory)).toContain('progress-20');});
