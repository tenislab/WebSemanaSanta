import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const espera=(ms)=>new Promise(r=>setTimeout(r,ms))
const D='/tmp/claude-0/s/491840414160/scratchpad'
try{const r=await fetch('http://127.0.0.1:4173/');if(!r.ok)throw new Error(r.status)}catch(e){console.log('SERVIDOR CAÍDO:',String(e));process.exit(1)}
const port=13070
const chrome=spawn('/opt/pw-browsers/chromium',['--headless=new','--disable-gpu','--no-sandbox','--remote-debugging-port='+port,'about:blank'],{stdio:'ignore'})
let wsUrl;for(let i=0;i<60&&!wsUrl;i++){await espera(200);try{wsUrl=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).find(t=>t.type==='page')?.webSocketDebuggerUrl}catch{}}
const ws=new WebSocket(wsUrl);await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();const errores=[]
ws.onmessage=(m)=>{const g=JSON.parse(m.data)
  if(g.method==='Runtime.exceptionThrown')errores.push(g.params.exceptionDetails?.exception?.description||'?')
  if(g.id&&pend.has(g.id)){pend.get(g.id)(g);pend.delete(g.id)}}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value
const foto=async(n)=>{const r=await send('Page.captureScreenshot',{format:'png'});writeFileSync(D+'/'+n,Buffer.from(r.result.data,'base64'))}
await send('Page.enable');await send('Runtime.enable')
for (const [vista,w,h,mob,tema] of [['escritorio',1440,900,false,'light'],['oscuro',1440,900,false,'dark'],['móvil',390,844,true,'light']]) {
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mob?2:1,mobile:mob})
  await send('Page.navigate',{url:'http://127.0.0.1:4173/mirar.html?ir=' + encodeURIComponent('/app/cortejo')});await espera(4500)
  await ev(`document.documentElement.setAttribute('data-theme','${tema}')`);await espera(400)
  const e = await ev(`JSON.stringify((()=>{const s=document.querySelector('.esquema'); if(!s) return null
    const filas=[...s.querySelectorAll('.esquema__fila')].map(f=>{
      const bloques=[...f.querySelectorAll('.esquema__tramo')].map(b=>{
        const r=b.getBoundingClientRect()
        const rel=b.querySelector('.esquema__relleno').getBoundingClientRect()
        return {t:b.innerText.replace(/\\n/g,' '), ancho:Math.round(r.width), relleno:Math.round(rel.width/r.width*100)+'%'}})
      return {bloques, paso: !!f.querySelector('.esquema__paso'), arrastra: f.scrollWidth > f.clientWidth + 1}})
    return {alto:Math.round(s.getBoundingClientRect().height), filas}})())`)
  if(!e){console.log(vista,'NO HAY ESQUEMA');continue}
  const d=JSON.parse(e)
  console.log('==',vista,'· alto',d.alto)
  for(const f of d.filas){
    console.log('   paso:',f.paso?'sí':'NO','· se desliza:',f.arrastra?'sí':'no')
    for(const b of f.bloques) console.log('     ',String(b.ancho).padStart(4),'px ·relleno',b.relleno.padStart(4),'·',b.t)
  }
  await ev("document.querySelector('.esquema').scrollIntoView({block:'start'})");await espera(400)
  await foto(`f6-cortejo-${vista}.png`)
}
console.log('errores:', errores.length?errores.slice(0,3):'ninguno')
ws.close();chrome.kill()
