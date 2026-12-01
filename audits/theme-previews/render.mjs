import fs from 'node:fs';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {createHandler} from '../../serve-production.mjs';
const mode=process.argv.includes('--baseline')?'before':'after',dir=resolve('.test-temp/calculator-state-browser'),reportDir=resolve('audits/theme-previews');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(reportDir,{recursive:true});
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












 const roster=JSON.parse(fs.readFileSync(dir+'/rosters.json','utf8')).before;
 const base=roster.mons[0];roster.mons=[['Staraptor','Intimidate','Brave Bird','Close Combat','U-turn','Quick Attack'],['Gyarados','Intimidate','Waterfall','Ice Fang','Crunch','Dragon Dance'],['Jolteon','Volt Absorb','Thunderbolt','Volt Switch','Shadow Ball','Thunder Wave'],['Donphan','Sturdy','Earthquake','Ice Shard','Knock Off','Rock Slide'],['Scizor','Technician','Bullet Punch','U-turn','Knock Off','Swords Dance'],['Gengar','Levitate','Shadow Ball','Sludge Bomb','Thunderbolt','Will-O-Wisp']].map(([species,ability,...moves],i)=>({...base,id:'preview-'+i,pid:1000+i,species,ability,moves,moveIds:[],movePP:[20,20,20,20],movePPMax:[20,20,20,20],level:34,location:'Équipe · '+(i+1),item:'Sitrus Berry'}));
 await wait('!!document.querySelector(".sidebar")');await js('localStorage.clear();localStorage.setItem("radical-link-v1",'+JSON.stringify(JSON.stringify({version:1,rosters:{A:roster},deaths:{},pairs:[],journal:[]}))+')');await c('Page.reload');await wait('!!document.querySelector(".sidebar")');await js('Array.from(document.querySelectorAll("nav button")).find(b=>b.textContent.trim()==="Calculateur").click()');await wait('!!document.querySelector(".compat-field-toolbar")');await c('Emulation.setDeviceMetricsOverride',{width:1600,height:1150,deviceScaleFactor:1,mobile:false});
 const original=fs.readFileSync('src/marine-interface.css','utf8');
 const palettes=[
 {id:'A-bleu-ardoise',bg:'#111d2b',surface:'#1b2e43',raised:'#263c53',input:'#15263a',border:'#3b536b',accent:'#77cfe4',hue:211,sat:.40},
 {id:'B-gris-acier',bg:'#181d24',surface:'#242d38',raised:'#303b48',input:'#1d2631',border:'#465362',accent:'#96c8ed',hue:213,sat:.18},
 {id:'C-vert-petrole',bg:'#102326',surface:'#193438',raised:'#244449',input:'#122b30',border:'#36585d',accent:'#79d7c3',hue:187,sat:.38}
 ];
 function recolor(hex,t){let raw=hex.slice(1);if(raw.length===3)raw=raw.split('').map(x=>x+x).join('');if(raw.length!==6&&raw.length!==8)return hex;const r=parseInt(raw.slice(0,2),16)/255,g=parseInt(raw.slice(2,4),16)/255,b=parseInt(raw.slice(4,6),16)/255;if(!(b>r*1.12&&g>r))return hex;const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;let hue=0;if(max!==min)hue=max===b?(r-g)/(max-min)+4:(b-r)/(max-min)+2;hue*=60;if(hue<165||hue>245)return hex;let L=l;if(l<.10)L+=t.id.startsWith('A')?.055:t.id.startsWith('B')?.065:.045;const saturation=l>.5?t.sat+.18:t.sat;return 'hsl('+t.hue+' '+Math.round(saturation*100)+'% '+Math.round(L*100)+'% / '+(raw.length===8?parseInt(raw.slice(6),16)/255:1)+')';}
 for(const t of palettes){let css=original.replace(/#[0-9a-f]{3,8}\b/gi,h=>recolor(h,t));css+='\n:root{--ui-bg:'+t.bg+';--ui-surface:'+t.surface+';--ui-raised:'+t.raised+';--ui-muted:#a5bacb;--ui-line:'+t.border+';--ui-accent:'+t.accent+'}body,#root .shell{background:'+t.bg+'}#root .shell :is(.compat-panel,.compat-damage,.readiness-panel){background:'+t.surface+'}#root .shell :is(input:not([type=checkbox]):not([type=range]),select){background-color:'+t.input+'}#root .shell .compat-stat-tiles>div{background:'+t.input+'}#root .shell .compat-damage-row{background:'+t.raised+'}';await js('(()=>{let e=document.getElementById("theme-preview");if(!e){e=document.createElement("style");e.id="theme-preview";document.head.append(e)}e.textContent='+JSON.stringify(css)+'})()');await js('document.querySelector(".compat-field").scrollIntoView()');await delay(2000);await js('Promise.all([...document.images].filter(e=>e.src).map(e=>e.decode().catch(()=>{})))');fs.writeFileSync(reportDir+'/'+t.id+'.png',Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'));console.log('Preview '+t.id);}
 await send('Browser.close');
}catch(e){throw e;}finally{ws?.close();browser.kill();await new Promise(r=>server.close(r));}
