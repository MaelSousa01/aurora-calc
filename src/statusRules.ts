import rules from './data/status-move-rules.json';
import {resolveMove} from './engine';
export const statusRules=(name:string)=>(rules as Record<string,Record<string,boolean>>)[resolveMove(name)??name]??{};
