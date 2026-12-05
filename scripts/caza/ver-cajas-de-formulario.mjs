/**
 * DÓNDE SE APOYA CADA `.assign-box`, Y DE QUÉ COLOR QUEDA SU CAMPO.
 *
 * `.assign-box` está en 47 ficheros. Quitarle el relleno es fácil; lo que no
 * se puede hacer a ojo es saber si, al quitárselo, los campos de dentro se
 * quedan del MISMO COLOR que lo que tienen detrás — y entonces desaparecen.
 *
 * Esto recorre las pantallas que la usan, abre los cajones donde hace falta y
 * dice, de cada caja: sobre qué fondo se apoya y de qué color es su campo.
 */
import { spawn } from 'node:child_process'
const espera=(ms)=>new Promise(r=>setTimeout(r,ms))
try{const r=await fetch('http://127.0.0.1:4173/');if(!r.ok)throw new Error(r.status)}catch(e){console.log('SERVIDOR CAÍDO:',String(e));process.exit(1)}
const port=13080
const chrome=spawn('/opt/pw-browsers/chromium',['--headless=new','--disable-gpu','--no-sandbox','--remote-debugging-port='+port,'about:blank'],{stdio:'ignore'})
let wsUrl;for(let i=0;i<60&&!wsUrl;i++){await espera(200);try{wsUrl=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).find(t=>t.type==='page')?.webSocketDebuggerUrl}catch{}}
const ws=new WebSocket(wsUrl);await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map()
ws.onmessage=(m)=>{const g=JSON.parse(m.data);if(g.id&&pend.has(g.id)){pend.get(g.id)(g);pend.delete(g.id)}}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:950,deviceScaleFactor:1,mobile:false})

/* Cada pantalla, y qué hay que pulsar para que salgan sus cajas. */
const SITIOS = [
  ['/app/hermanos', "document.querySelector('tbody tr')?.click()"],
  ['/app/papeletas', "document.querySelector('tbody tr')?.click()"],
  ['/app/cuotas', null],
  ['/app/cortejo', "document.querySelector('.tramo-card, .tramos-grid button')?.click()"],
  ['/app/configuracion', null],
  ['/app/campanas', null],
  ['/app/tesoreria', null],
  ['/app/comunicados', null],
]

for (const tema of ['light','dark']) {
  console.log('######## tema', tema)
  for (const [ruta, abrir] of SITIOS) {
    await send('Page.navigate',{url:'http://127.0.0.1:4173/mirar.html?ir=' + encodeURIComponent(ruta)});await espera(4200)
    await ev(`document.documentElement.setAttribute('data-theme','${tema}')`);await espera(300)
    if (abrir) { await ev(`(()=>{try{${abrir}}catch(e){}})()`); await espera(1200) }
    const r = await ev(`JSON.stringify((()=>{
      const detras = (e) => { let p = e.parentElement
        while (p) { const c = getComputedStyle(p).backgroundColor
          if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c
          p = p.parentElement }
        return 'ninguno' }
      return [...document.querySelectorAll('.assign-box')].map(b => {
        const campo = b.querySelector("input[type='text'], select, textarea")
        return { fondoCaja: getComputedStyle(b).backgroundColor, detras: detras(b),
                 fondoCampo: campo ? getComputedStyle(campo).backgroundColor : 'sin campo',
                 que: (b.querySelector('label')?.innerText || b.innerText || '').slice(0, 28).replace(/\\n/g,' ') }
      })})())`)
    const cajas = JSON.parse(r ?? '[]')
    if (cajas.length === 0) { console.log('  ', ruta.padEnd(22), '— ninguna caja'); continue }
    for (const c of cajas) {
      const mismo = c.fondoCampo === c.detras ? '  ✗ EL CAMPO SE PERDERÍA' : ''
      console.log('  ', ruta.padEnd(22), 'detrás', c.detras.padEnd(22), '· campo', c.fondoCampo.padEnd(22), mismo, '·', c.que)
    }
  }
}
ws.close();chrome.kill()
