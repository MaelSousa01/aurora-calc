import portraitAssets from '../audits/trainer-portraits-04743/assets.json';
import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {combatPage,CombatPicker,trainerPortrait,trainerPortraits,combatDisplayLabel} from './CombatPicker';
import {availableCombats} from './combatOptions';
it('limite chaque page à dix combats et conserve tous les combats accessibles par recherche',()=>{
 const options=availableCombats([]);const first=combatPage(options,'',0);expect(first.rows).toHaveLength(10);expect(combatPage(options,'',1).rows[0]).toBe(options[10]);
 const last=options.at(-1)!;expect(combatPage(options,last.label,0).rows).toContain(last);expect(combatPage(options,'aucun-combat-xyz',99).rows).toEqual([]);expect(combatPage(options,'',999).rows.length).toBeLessThanOrEqual(10);
});
it('affiche le portrait du dresseur sélectionné et conserve le filtre des combats terminés',()=>{
 expect(trainerPortrait('LEADER FALKNER · PEWTER MUSEUM')).toContain('/falkner.png');expect(trainerPortrait('LT SURGE')).toContain('/ltsurge.png');
 const options=availableCombats([]);const html=renderToStaticMarkup(createElement(CombatPicker,{options,value:options[0].boss.id,onChange:()=>{}}));expect(html).toContain('Combat du calculateur');expect(html).toContain('combat-trainer-head');expect(html).toContain('aria-expanded="false"');
});

it('hiérarchise dresseur, lieu et variante du rival sans modifier les identifiants',()=>{expect(combatDisplayLabel('RIVAL · CERULEAN CITY · IF RIVAL HAS CHARMANDER')).toEqual({trainer:'RIVAL',location:'CERULEAN CITY',variant:'Rival : Salamèche'});const options=availableCombats([]);const variant=options.find(o=>o.label.includes('IF RIVAL HAS CHARMANDER'))!;expect(combatPage(options,'Salamèche',0).rows.some(o=>o.boss.id===variant.boss.id)).toBe(true);const html=renderToStaticMarkup(createElement(CombatPicker,{options:[variant],value:variant.boss.id,onChange:()=>{}}));expect(html).toContain('combat-picker-eyebrow');expect(html).toContain('Rival : Salamèche');expect(html).not.toContain('IF RIVAL HAS');});

it('utilise des fichiers locaux existants pour tous les combats, y compris les classes et duos',()=>{for(const option of availableCombats([])){for(const path of trainerPortraits(option.label)){expect(path).toMatch(/^\/trainer-portraits\//);expect(portraitAssets.assets.some(asset=>path==='/trainer-portraits/'+asset.slug+'.png'),option.label+' : '+path).toBe(true);}}expect(trainerPortrait('GRUNT · DIG HOUSE')).toContain('rocketgrunt.png');expect(trainerPortrait('PICNICKER CAITLIN · ROUTE 9')).toContain('picnicker.png');expect(trainerPortrait('LORELEI · ELITE FOUR')).toContain('lorelei-gen3.png');expect(trainerPortrait('AGATHA · ELITE FOUR')).toContain('agatha-gen3.png');expect(trainerPortraits('ANN & BROOKS · S.S. ANNE')).toHaveLength(2);});
it('n’attribue pas le portrait d’un boss nommé dans le lieu ou la condition',()=>{expect(trainerPortrait('CAMPER JUSTIN · PRE ERIKA')).toContain('camper.png');});
