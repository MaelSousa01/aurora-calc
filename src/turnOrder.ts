import {aiSpeed,priority} from './aiDamage';
import type {Actor,Conditions} from './tactics';
/** Actual ordering supported by the turn engine; ties are NOT a guaranteed
 * first action. Kept separate from the asymmetric comparison used by the AI. */
export function actsBefore(a:Actor,b:Actor,move:string,response:string,c:Conditions){
 const p=priority(a,move),q=priority(b,response);
 return p>q||p===q&&(c.trickRoom?aiSpeed(a,c)<aiSpeed(b,c):aiSpeed(a,c)>aiSpeed(b,c));
}
