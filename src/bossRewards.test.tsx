import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {BossHub} from './BossHub';
import {fightGroups} from './duel';
import data from './data/bosses.json';
it('rattache les récompenses à la rencontre exacte, dont les rematchs',()=>{for(const i of [4,5,15,62,65])expect(fightGroups.find(g=>g.id==='progress-'+i)?.rewards).toEqual(data.default.trainerOrder[i].rewards);});
it('affiche la pastille cadeau sur la ligne du boss et aucune sur un combat sans récompense renseignée',()=>{const html=renderToStaticMarkup(createElement(BossHub,{mons:[],highest:15,done:[],onDone:()=>{},onSelect:()=>{},onCalc:()=>{}}));const rows=html.match(/<section[^>]*>[\s\S]*?<\/section>/g)!;const falkner=rows.find(r=>r.includes('<h3>FALKNER'))!,brock=rows.find(r=>r.includes('<h3>BROCK'))!,rival=rows.find(r=>r.includes('<h3>RIVAL'))!;expect(falkner).toContain('TM051 Roost');expect(brock).toContain('TM039 Rock Tomb');expect(falkner.indexOf('fight-reward')).toBeLessThan(falkner.indexOf('cap-badge'));expect(rival).not.toContain('fight-reward');});

it('complète les récompenses manquantes uniquement avec les scripts RR déjà vérifiés',()=>{expect(fightGroups.find(g=>g.id==='progress-17')?.rewards?.[0].label).toBe('TM028 Dig');expect(fightGroups.find(g=>g.id==='progress-69')?.rewards?.[0].label).toBe('Blazikenite');expect(fightGroups.find(g=>g.id==='progress-0')?.rewards).toEqual([]);});
