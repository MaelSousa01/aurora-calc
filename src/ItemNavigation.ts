import {createContext} from 'react';
export const ItemNavigation=createContext<(item:string)=>void>(()=>{});
