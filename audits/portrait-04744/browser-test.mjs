import fs from 'node:fs';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {createHandler} from '../../serve-production.mjs';
const mode=process.argv.includes('--baseline')?'before':'after',dir=resolve('.test-temp/calculator-state-browser'),reportDir=resolve('audits/portrait-04744');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(reportDir,{recursive:true});
const chrome=process.env.RR_BROWSER??['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>fs.existsSync(p));if(!chrome)throw Error('Chrome/Edge absent. Set RR_BROWSER to an installed Chromium executable.');
const server=createServer(createHandler(resolve(process.env.RR_BROWSER_DIST??'dist')));await new Promise(r=>server.listen(5188,'127.0.0.1',r));
const browser=spawn(chrome,['--headless=new','--ignore-certificate-errors',...(process.env.HTTPS_PROXY?['--proxy-server='+new URL(process.env.HTTPS_PROXY).origin]:[]),'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--remote-debugging-port=9337','--user-data-dir='+resolve(dir,'profile-'+mode),'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let browserStderr='';browser.stderr.on('data',b=>{browserStderr+=b.toString();});browser.on('error',e=>{browserStderr+=e.message;});
let ws;const checks=[],consoleIssues=[],exceptions=[],resourceIssues=[];const delay=n=>new Promise(r=>setTimeout(r,n));const check=(name,ok,detail)=>{checks.push({name,passed:!!ok,...(detail===undefined?{}:{detail})});console.log((ok?'PASS ':'FAIL ')+name);};
try{
 let endpoint;for(let i=0;i<60;i++){try{endpoint=await(await fetch('http://127.0.0.1:9337/json/version')).json();break;}catch{await delay(200);}}if(!endpoint)throw Error('Browser CDP unavailable.');
 ws=new WebSocket(endpoint.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let seq=0;const pending=new Map;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}}else if(m.method==='Log.entryAdded'&&['warning','error'].includes(m.params.entry.level)){const e=m.params.entry;if(e.source==='network')resourceIssues.push({level:e.level,url:e.url,text:e.text});else consoleIssues.push({type:e.level,text:e.text,source:e.source});}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description??''));else if(m.method==='Runtime.consoleAPICalled'&&['warning','error'].includes(m.params.type))consoleIssues.push({type:m.params.type,text:m.params.args.map(a=>a.value??a.description).join(' ')});};
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 const {targetId}=await send('Target.createTarget',{url:'http://127.0.0.1:5188'});const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});const c=(method,params={})=>send(method,params,sessionId);await c('Runtime.enable');await c('Page.enable');await c('Log.enable');
 const js=async(expression)=>{const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 const wait=async(expression)=>{for(let i=0;i<80;i++){try{if(await js(expression))return;}catch{}await delay(150);}throw Error('Timeout: '+expression);};











 const roster=JSON.parse(fs.readFileSync(dir+'/rosters.json','utf8')).before,dex=JSON.parse(fs.readFileSync('src/data/types.json','utf8')),base=roster.mons[0];
 const make=(species,id,moves,ability,location)=>({...base,species,id,speciesId:dex.spriteIds[species],level:50,nickname:'',ability,location,moves,moveIds:moves.map(()=>33),movePP:moves.map(()=>null),movePPMax:moves.map(()=>10),currentHP:1});
 roster.mons=[make('Charizard','team0',['Flamethrower','Earthquake','Dragon Claw','Air Slash'],'Blaze','Équipe · 1'),...['Milotic','Gengar','Excadrill','Scizor','Dragonite'].map((species,i)=>make(species,'team'+(i+1),['Tackle'],{Milotic:'Marvel Scale',Gengar:'Levitate',Excadrill:'Sand Rush',Scizor:'Technician',Dragonite:'Inner Focus'}[species],'Équipe · '+(i+2))),make('Garchomp','pc-garchomp',['Earthquake'],'Sand Veil','Boîte 1 · 1'),make('Jolteon','pc-jolteon',['Thunderbolt'],'Volt Absorb','Boîte 1 · 2'),make('Magikarp','pc-magikarp',['Splash'],'Swift Swim','Boîte 1 · 3')];
 await c('Emulation.setDeviceMetricsOverride',{width:1920,height:1100,deviceScaleFactor:1,mobile:false});await wait('!!document.querySelector(".sidebar")');await js('localStorage.clear();localStorage.setItem("radical-link-v1",'+JSON.stringify(JSON.stringify({version:1,rosters:{A:roster},deaths:{},pairs:[],journal:[]}))+')');await c('Page.reload');await wait('!!document.querySelector(".sidebar")');await js('Array.from(document.querySelectorAll("nav button")).find(b=>b.textContent.trim()==="Calculateur").click()');await wait('!!document.querySelector(".compat-panels")');

 const rows=()=>js('[...document.querySelectorAll(".compat-damage")].map(p=>[...p.querySelectorAll(".compat-damage-row")].map(e=>{const r=e.getBoundingClientRect();return {y:r.y,h:r.height}}))');

 const geometry=()=>js('(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}};return {fighters:[...document.querySelectorAll(".compat-panels>.compat-panel:not(.compat-field)")].map(rect),damage:[...document.querySelectorAll(".compat-damage")].map(rect),overflow:document.documentElement.scrollWidth>innerWidth+1}})()');
 for(const [width,height] of [[900,1600],[1080,1920],[1200,1920],[1440,1080],[2560,1080],[3440,1440]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await delay(200);const g=await geometry();
 check(width+'-no-page-overflow',!g.overflow,g);
 for(const key of ['fighters','damage'])check(width+'-'+key+'-layout',width<=1200?g[key][1].y>=g[key][0].b-1:Math.abs(g[key][0].y-g[key][1].y)<2,g[key]);
 if(width>1200){const r=await rows();check(width+'-equal-move-heights',r.flat().every(row=>Math.abs(row.h-r[0][0].h)<2),r);}
 await js('document.querySelector(".compat-panels").scrollIntoView()');await delay(100);fs.writeFileSync(reportDir+'/'+width+'.png',Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'));
 }
 await c('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:1,mobile:false});await js('document.querySelector(".readiness-panel").open=true');await delay(300);
 check('portrait-readiness-scroll-contained',await js('document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector(".readiness-scroll").scrollWidth>document.querySelector(".readiness-scroll").clientWidth'));
 check('six-targets-stay-on-one-row',await js('[...document.querySelectorAll(".readiness-move-targets")].every(r=>{const a=[...r.children].map(e=>e.getBoundingClientRect().y);return a.every(y=>Math.abs(y-a[0])<2)})'));
 check('no-runtime-exceptions',exceptions.length===0,exceptions);fs.writeFileSync(reportDir+'/browser.json',JSON.stringify({checks,exceptions,syntheticOnly:true},null,2));if(checks.some(x=>!x.passed))process.exitCode=1;await send('Browser.close');
}catch(e){throw e;}finally{ws?.close();browser.kill();await new Promise(r=>server.close(r));}
