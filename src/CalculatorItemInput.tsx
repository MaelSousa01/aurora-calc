import {useEffect,useState} from 'react';
import {calcItems,calcAbilities} from './duel';
import {calculatorCanonical,calculatorLabel} from './calculatorLabels';
const items=new Set(calcItems),abilities=new Set(calcAbilities);
export function resolveCalculatorAbility(text:string):string|null{const canonical=calculatorCanonical('abilities',text.trim());return !canonical||abilities.has(canonical)?canonical:null;}
export function resolveCalculatorItem(text:string):string|null{const canonical=calculatorCanonical('items',text.trim());return !canonical||items.has(canonical)?canonical:null;}
/** Incomplete text stays in the input, never in the damage engine or saved draft. */
export function CalculatorItemInput({value,side,onChange,kind='items'}:{value:string;side:string;onChange:(item:string)=>void;kind?:'items'|'abilities'}){
 const resolve=kind==='items'?resolveCalculatorItem:resolveCalculatorAbility;const label=kind==='items'?'Objet':'Talent';
 const [text,setText]=useState(()=>calculatorLabel(kind,value)),[invalid,setInvalid]=useState(false);
 useEffect(()=>{setText(calculatorLabel(kind,value));setInvalid(false);},[value,kind]);
 return <input aria-label={label+' '+side} list={kind==='items'?'rr-items':'rr-abilities'} value={text} placeholder={kind==='items'?'Aucun objet':'Talent'} aria-invalid={invalid||undefined} title={invalid?'Sélectionnez un élément proposé dans la liste.':undefined} onChange={e=>{const next=e.target.value;setText(next);setInvalid(false);const item=resolve(next);if(item!==null)onChange(item);}} onBlur={()=>{if(resolve(text)===null){setText(calculatorLabel(kind,value));setInvalid(true);}}}/>;
}
