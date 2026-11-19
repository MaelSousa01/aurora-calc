import {useMemo} from 'react';
import {PokemonDetail} from './PokemonDetail';
import {resourcesFrom} from './advice';
import type {Access} from './advice';
import type {Mon,Roster} from './model';
import type {Boss} from './engine';
export function PokemonDetailEntry({roster,access,...props}:{roster?:Roster;access:Access;mon:Mon;boss?:Boss;highest:number;close:()=>void;onAdvice?:()=>void}){const resources=useMemo(()=>roster?resourcesFrom(roster,access):undefined,[roster,access]);return <PokemonDetail {...props} resources={resources}/>;}
