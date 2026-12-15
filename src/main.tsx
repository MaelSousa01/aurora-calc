import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './style.css';
import './wide.css';
import './responsive.css';
import './shield-interface.css';
import './modern-interface.css';
import './marine-interface.css';
import './collection-theme.css';
import './readiness-compact.css';
import './page-loading.css';
import './partner-up.css';
class Boundary extends React.Component<React.PropsWithChildren,{error:string}>{state={error:''};static getDerivedStateFromError(e:Error){return {error:e.message}}render(){return this.state.error?<main className="p-10"><h1>Une erreur a interrompu l’affichage.</h1><p>{this.state.error}</p><button onClick={()=>location.reload()}>Recharger le suivi</button></main>:this.props.children}}
const Elite=React.lazy(()=>import('./Elite.jsx'))
function Site(){
 const [elite,setElite]=React.useState(location.hash==='#elite-redux')
 React.useEffect(()=>{
  const change=()=>setElite(location.hash==='#elite-redux')
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 return elite?<React.Suspense fallback={<p>Chargement d’Elite Redux…</p>}><Elite/></React.Suspense>:<App/>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Boundary><Site/></Boundary></React.StrictMode>);
import './companion.css';

