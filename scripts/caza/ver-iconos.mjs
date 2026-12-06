/**
 * LOS ICONOS, A TODOS LOS TAMAÑOS A LOS QUE SALEN DE VERDAD.
 *
 * Un icono se dibuja mirándolo grande y se usa a 24. Entre una cosa y otra se
 * pierde la mitad: un relleno de dos píxeles se cierra, dos trazos cercanos se
 * funden en uno, y una silueta que de grande es un nazareno de pequeño es una
 * letra «A». Esto los pinta a 160, 48, 24 y 16 de una vez, que es la única
 * forma de verlo.
 */
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const espera=(ms)=>new Promise(r=>setTimeout(r,ms))
const D='/tmp/claude-0/s/491840414160/scratchpad'
try{const r=await fetch('http://127.0.0.1:4173/');if(!r.ok)throw new Error(r.status)}catch(e){console.log('SERVIDOR CAÍDO:',String(e));process.exit(1)}
const port=13114
const chrome=spawn('/opt/pw-browsers/chromium',['--headless=new','--disable-gpu','--no-sandbox','--remote-debugging-port='+port,'about:blank'],{stdio:'ignore'})
let wsUrl;for(let i=0;i<60&&!wsUrl;i++){await espera(200);try{wsUrl=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).find(t=>t.type==='page')?.webSocketDebuggerUrl}catch{}}
const ws=new WebSocket(wsUrl);await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();ws.onmessage=(m)=>{const g=JSON.parse(m.data);if(g.id&&pend.has(g.id)){pend.get(g.id)(g);pend.delete(g.id)}}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:900,height:300,deviceScaleFactor:2,mobile:false})
await send('Page.navigate',{url:'http://127.0.0.1:4173/entrar'});await espera(2800)
const cuantos = await ev("document.querySelectorAll('.entrada-opcion__ic svg').length")
console.log('iconos encontrados en /entrar:', cuantos)
if (cuantos !== 2) { console.log('✗ se esperaban 2'); ws.close(); chrome.kill(); process.exit(1) }
await ev(`(()=>{
  const svgs=[...document.querySelectorAll('.entrada-opcion__ic svg')].map(s=>s.outerHTML)
  document.body.innerHTML='<div id=p style="background:#f3ede2;color:#6a1a23;padding:20px;display:flex;gap:34px;align-items:flex-end"></div>'
  const p=document.getElementById('p')
  for(const s of svgs) for(const t of [160,48,24,16]) {
    const d=document.createElement('div'); d.style.cssText='display:flex;flex-direction:column;align-items:center;gap:5px;font:11px sans-serif'
    d.innerHTML=s.replace('<svg','<svg width='+t+' height='+t)+'<span>'+t+'</span>'
    p.appendChild(d) }
})()`);await espera(400)
const caja = await ev("JSON.stringify((()=>{const r=document.getElementById('p').getBoundingClientRect();return {w:Math.ceil(r.width),h:Math.ceil(r.height)}})())")
const {w,h}=JSON.parse(caja)
await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:false});await espera(200)
const r=await send('Page.captureScreenshot',{format:'png'});writeFileSync(D+'/iconos.png',Buffer.from(r.result.data,'base64'))
console.log('→', D+'/iconos.png')
ws.close();chrome.kill()
