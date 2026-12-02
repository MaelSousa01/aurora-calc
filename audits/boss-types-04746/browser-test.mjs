import fs from 'node:fs';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {createHandler} from '../../serve-production.mjs';
const mode=process.argv.includes('--baseline')?'before':'after',dir=resolve('.test-temp/calculator-state-browser'),reportDir=resolve('audits/boss-types-04746');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(reportDir,{recursive:true});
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












 await wait('!!document.querySelector(".sidebar")');await js('Array.from(document.querySelectorAll("nav button")).find(b=>b.textContent.trim()==="Préparer un boss").click()');await wait('!!document.querySelector(".fight-list")');
 for(const width of [1080,1920,3440]){await c('Emulation.setDeviceMetricsOverride',{width,height:1440,deviceScaleFactor:1,mobile:false});await delay(200);const g=await js('(()=>{const r=document.querySelector(".boss-toolbar").getBoundingClientRect();return {x:r.x,w:r.width,overflow:document.documentElement.scrollWidth>innerWidth+1}})()');check(width+'-full-width',g.w>width-100,g);check(width+'-no-overflow',!g.overflow,g);}
 await js('document.querySelector(".fight-summary").click()');await wait('!!document.querySelector(".boss-detail-card")');check('expand-preserved',true);await js('document.querySelector(".search input").value=""');
 check('sprite-containers-transparent',await js('[...document.querySelectorAll(".team-strip .portrait")].every(e=>getComputedStyle(e).backgroundColor==="rgba(0, 0, 0, 0)")'));
 check('french-type-badges',await js('document.querySelectorAll(".boss-detail-card .calculator-type-art").length>0&&[...document.querySelectorAll(".boss-detail-card .calculator-type-pill")].some(e=>e.getAttribute("aria-label")==="Électrik")'));
 check('no-runtime-exceptions',exceptions.length===0,exceptions);fs.writeFileSync(reportDir+'/browser.json',JSON.stringify({checks,exceptions},null,2));if(checks.some(x=>!x.passed))process.exitCode=1;fs.writeFileSync(reportDir+'/wide.png',Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'));await send('Browser.close');
}catch(e){throw e;}finally{ws?.close();browser.kill();await new Promise(r=>server.close(r));}
