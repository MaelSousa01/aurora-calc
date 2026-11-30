import fs from 'node:fs';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {createHandler} from '../../serve-production.mjs';
const mode=process.argv.includes('--baseline')?'before':'after',dir=resolve('.test-temp/calculator-state-browser'),reportDir=resolve('audits/wishiwashi-readiness-04722');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(reportDir,{recursive:true});
const chrome=process.env.RR_BROWSER??['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>fs.existsSync(p));if(!chrome)throw Error('Chrome/Edge absent. Set RR_BROWSER to an installed Chromium executable.');
const server=createServer(createHandler(resolve(process.env.RR_BROWSER_DIST??'dist')));await new Promise(r=>server.listen(5188,'127.0.0.1',r));
const browser=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--remote-debugging-port=9337','--user-data-dir='+resolve(dir,'profile-'+mode),'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let browserStderr='';browser.stderr.on('data',b=>{browserStderr+=b.toString();});browser.on('error',e=>{browserStderr+=e.message;});
let ws;const checks=[],consoleIssues=[],exceptions=[],resourceIssues=[];const delay=n=>new Promise(r=>setTimeout(r,n));const check=(name,ok,detail)=>{checks.push({name,passed:!!ok,...(detail===undefined?{}:{detail})});console.log((ok?'PASS ':'FAIL ')+name);};
try{
 let endpoint;for(let i=0;i<60;i++){try{endpoint=await(await fetch('http://127.0.0.1:9337/json/version')).json();break;}catch{await delay(200);}}if(!endpoint)throw Error('Browser CDP unavailable.');
 ws=new WebSocket(endpoint.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let seq=0;const pending=new Map;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}}else if(m.method==='Log.entryAdded'&&['warning','error'].includes(m.params.entry.level)){const e=m.params.entry;if(e.source==='network')resourceIssues.push({level:e.level,url:e.url,text:e.text});else consoleIssues.push({type:e.level,text:e.text,source:e.source});}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description??''));else if(m.method==='Runtime.consoleAPICalled'&&['warning','error'].includes(m.params.type))consoleIssues.push({type:m.params.type,text:m.params.args.map(a=>a.value??a.description).join(' ')});};
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 const {targetId}=await send('Target.createTarget',{url:'http://127.0.0.1:5188'});const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});const c=(method,params={})=>send(method,params,sessionId);await c('Runtime.enable');await c('Page.enable');await c('Log.enable');
 const js=async(expression)=>{const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 const wait=async(expression)=>{for(let i=0;i<80;i++){try{if(await js(expression))return;}catch{}await delay(150);}throw Error('Timeout: '+expression);};










 const roster=JSON.parse(fs.readFileSync(dir+'/rosters.json','utf8')).before;roster.mons[0]={...roster.mons[0],species:'Wishiwashi',speciesId:963,ability:'Schooling',level:50,moves:['Water Gun'],moveIds:[55],movePP:[25],movePPMax:[25]};
 await wait('!!document.querySelector(".sidebar")');await js('localStorage.clear();localStorage.setItem("radical-link-v1",'+JSON.stringify(JSON.stringify({version:1,rosters:{A:roster},deaths:{},pairs:[],journal:[]}))+')');await c('Page.reload');await wait('!!document.querySelector(".sidebar")');await js('Array.from(document.querySelectorAll("nav button")).find(b=>b.textContent.trim()==="Calculateur").click()');await wait('Array.from(document.querySelectorAll("select")).some(s=>s.getAttribute("aria-label")==="Forme left")');
 await js('document.querySelector(".readiness-panel").open=true');await wait('!!document.querySelector(".readiness-attacker-card h3")');check('readiness-school-while-duel-solo',await js('document.querySelector(".readiness-attacker-card h3").textContent.includes("Banc")&&!document.querySelector(".compat-creature strong").textContent.includes("Banc")'));
 check('school-form-available',await js('Array.from(document.querySelectorAll("select")).find(s=>s.getAttribute("aria-label")==="Forme left").textContent.includes("Banc")'));
 await js('(()=>{const e=Array.from(document.querySelectorAll("select")).find(s=>s.getAttribute("aria-label")==="Forme left");e.value="Wishiwashi-School";e.dispatchEvent(new Event("change",{bubbles:true}));})()');await wait('document.querySelector(".compat-creature strong").textContent.includes("Banc")');
 check('school-stats-applied',await js('document.querySelector(".compat-base").textContent.includes("140")'));
 check('imported-save-unchanged',await js('JSON.parse(localStorage.getItem("radical-link-v1")).rosters.A.mons[0].species==="Wishiwashi"'));
 await c('Page.reload');await wait('!!document.querySelector(".sidebar")');await js('Array.from(document.querySelectorAll("nav button")).find(b=>b.textContent.trim()==="Calculateur").click()');await wait('document.querySelector(".compat-creature strong").textContent.includes("Banc")');check('calculator-form-persists',true);
 await js('(()=>{const e=Array.from(document.querySelectorAll("select")).find(s=>s.getAttribute("aria-label")==="Forme left");e.value="Wishiwashi";e.dispatchEvent(new Event("change",{bubbles:true}));})()');await wait('document.querySelector(".compat-creature strong").textContent==="Froussardine"');check('return-to-solo',await js('!document.querySelector(".compat-base").textContent.includes("140")'));
 await js('document.querySelector(".readiness-panel").open=true');await wait('!!document.querySelector(".readiness-attacker-card h3")');check('readiness-stays-school-after-duel-return-to-solo',await js('document.querySelector(".readiness-attacker-card h3").textContent.includes("Banc")'));
 check('no-runtime-exceptions',exceptions.length===0,exceptions);fs.writeFileSync(reportDir+'/browser.json',JSON.stringify({checks,syntheticOnly:true,exceptions},null,2));if(checks.some(c=>!c.passed))process.exitCode=1;await send('Browser.close');
}catch(e){fs.writeFileSync(reportDir+'/failure.json',JSON.stringify({error:e.stack,checks},null,2));throw e;}finally{ws?.close();browser.kill();await new Promise(r=>server.close(r));}
