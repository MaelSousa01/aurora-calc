import {useEffect,useState} from 'react';
import {calcItems} from './duel';
import {calculatorCanonical,calculatorLabel} from './calculatorLabels';
const items=new Set(calcItems);
export function resolveCalculatorItem(text:string):string|null{const canonical=calculatorCanonical('items',text.trim());return !canonical||items.has(canonical)?canonical:null;}
/** Incomplete text stays in the input, never in the damage engine or saved draft. */
export function CalculatorItemInput({value,side,onChange}:{value:string;side:string;onChange:(item:string)=>void}){
 const [text,setText]=useState(()=>calculatorLabel('items',value)),[invalid,setInvalid]=useState(false);
 useEffect(()=>{setText(calculatorLabel('items',value));setInvalid(false);},[value]);
 return <input aria-label={'Objet '+side} list="rr-items" value={text} placeholder="Aucun objet" aria-invalid={invalid||undefined} title={invalid?'Sélectionnez un objet proposé dans la liste.':undefined} onChange={e=>{const next=e.target.value;setText(next);setInvalid(false);const item=resolveCalculatorItem(next);if(item!==null)onChange(item);}} onBlur={()=>{if(resolveCalculatorItem(text)===null){setText(calculatorLabel('items',value));setInvalid(true);}}}/>;
}
