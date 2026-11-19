import {createContext,useContext} from 'react';
import type {BattleEffectScope} from './adaptiveBattle';
export const BattleEffectContext=createContext<BattleEffectScope|undefined>(undefined);
export const useBattleEffectScope=()=>useContext(BattleEffectContext);
