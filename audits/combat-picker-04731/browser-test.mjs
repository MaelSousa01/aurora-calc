import fs from 'node:fs';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {createHandler} from '../../serve-production.mjs';
const mode=process.argv.includes('--baseline')?'before':'after',dir=resolve('.test-temp/calculator-state-browser'),reportDir=resolve('audits/combat-picker-04731');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(reportDir,{recursive:true});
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












 await wait('!!document.querySelector(".sidebar")');await js('localStorage.clear()');await c('Page.reload');await wait('!!document.querySelector(".sidebar")');await js('Array.from(document.querySelectorAll("nav button")).find(b=>b.textContent.trim()==="Calculateur").click()');await wait('!!document.querySelector(".combat-picker-trigger")');await c('Emulation.setDeviceMetricsOverride',{width:1920,height:1200,deviceScaleFactor:1,mobile:false});
 const click=async(selector)=>{const p=await js('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});await delay(200);};
 await click('.combat-picker-trigger');await click('.combat-picker-pages button:last-child');check('next-shows-page-two',await js('document.querySelector(".combat-picker-pages>span")?.textContent.startsWith("2 /")'));
 await click('.combat-picker-pages button:first-child');check('previous-keeps-menu-open',await js('!!document.querySelector(".combat-picker-popover")'));check('previous-shows-page-one',await js('document.querySelector(".combat-picker-pages>span")?.textContent.startsWith("1 /")'));

 if(mode==='after'){
 await click('.combat-picker-pages button:first-child');check('first-page-boundary-stays-open',await js('document.querySelector(".combat-picker-pages>span")?.textContent.startsWith("1 /")&&document.querySelector(".combat-picker-pages button:first-child").getAttribute("aria-disabled")==="true"'));
 await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});check('keyboard-boundary-stays-open',await js('!!document.querySelector(".combat-picker-popover")'));
 const pages=await js('Number(document.querySelector(".combat-picker-pages>span").textContent.split("/")[1])');for(let i=1;i<pages;i++)await click('.combat-picker-pages button:last-child');check('last-page-stays-open',await js('document.querySelector(".combat-picker-pages button:last-child")?.getAttribute("aria-disabled")==="true"'));await click('.combat-picker-pages button:last-child');check('last-page-boundary-stays-open',await js('!!document.querySelector(".combat-picker-popover")'));await click('.combat-picker-pages button:first-child');check('back-from-last-page',await js('Number(document.querySelector(".combat-picker-pages>span").textContent.split("/")[0])')===pages-1);
 const color=await js('getComputedStyle(document.querySelector(".combat-picker-popover")).backgroundColor');check('popover-marine-color',color==='rgb(14, 30, 48)',color);
 await js('document.querySelector(".combat-picker-popover input").focus()');await c('Input.insertText',{text:'LT. SURGE'});await delay(200);check('selected-option-marine',(await js('getComputedStyle(document.querySelector(".combat-picker-popover [aria-selected=true]")??document.querySelector(".combat-picker-popover [role=option]")).backgroundColor')).match(/^rgb\((21, 43, 64|27, 69, 89|33, 67, 91)\)$/)!==null);check('search-resets-page',await js('document.querySelector(".combat-picker-pages>span")?.textContent.startsWith("1 /")'));await delay(800);fs.writeFileSync(reportDir+'/menu.png',Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'));
 await click('.combat-picker-popover [role=option]');check('selection-closes-menu',await js('!document.querySelector(".combat-picker-popover")'));await click('.combat-picker-trigger');await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});check('escape-closes-menu',await js('!document.querySelector(".combat-picker-popover")'));check('no-runtime-errors',exceptions.length===0,exceptions);
 }
  console.log(JSON.stringify(await js('({open:!!document.querySelector(".combat-picker-popover"),page:document.querySelector(".combat-picker-pages>span")?.textContent})')));fs.writeFileSync(reportDir+'/browser-'+mode+'.json',JSON.stringify({checks,exceptions},null,2));await send('Browser.close');if(checks.some(x=>!x.passed))process.exitCode=1;
}catch(e){throw e;}finally{ws?.close();browser.kill();await new Promise(r=>server.close(r));}
