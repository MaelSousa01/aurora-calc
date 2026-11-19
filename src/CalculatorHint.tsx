import {useEffect,useId,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {calculatorInfo} from './calculatorLabels';
export function CalculatorHint({kind,value,children}:{kind:'moves'|'abilities'|'items';value:string;children:ReactNode}){
 const [position,setPosition]=useState<{left:number;width:number;top?:number;bottom?:number}|null>(null),id=useId();
 const info=calculatorInfo(kind,value);
 const open=(element:HTMLElement)=>{const r=element.getBoundingClientRect(),width=Math.min(330,window.innerWidth-24);setPosition({left:Math.max(12,Math.min(window.innerWidth-width-12,r.left+r.width/2-width/2)),width,...(r.bottom+230<window.innerHeight?{top:r.bottom+8}:{bottom:window.innerHeight-r.top+8})});};
 useEffect(()=>{if(!position)return;const close=()=>setPosition(null);window.addEventListener('scroll',close,true);window.addEventListener('resize',close);return ()=>{window.removeEventListener('scroll',close,true);window.removeEventListener('resize',close);};},[position]);
 return <span className="calculator-hint" tabIndex={0} aria-label={info.name} aria-describedby={position?id:undefined} onMouseEnter={e=>open(e.currentTarget)} onMouseLeave={()=>setPosition(null)} onFocus={e=>open(e.currentTarget)} onBlur={()=>setPosition(null)} onKeyDown={e=>{if(e.key==='Escape')setPosition(null);}}>{children}{position&&createPortal(<span id={id} role="tooltip" className="calculator-tooltip" style={position}><strong>{info.name}</strong>{info.details&&<small>{info.details}</small>}<span>{info.description}</span>{info.reference&&<span className="calculator-rr-reference"><b>Référence Radical Red 4.1</b>{info.reference}</span>}</span>,document.body)}</span>;
}
