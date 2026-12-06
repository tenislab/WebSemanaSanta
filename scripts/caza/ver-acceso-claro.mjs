/**
 * LAS CUATRO PANTALLAS DE ACCESO, MEDIDAS TEXTO A TEXTO.
 *
 * `/entrar`, `/login`, recuperar contraseña y el alta comparten `AuthLayout`,
 * y eran una escena granate oscura con los colores escritos a mano. Al pasarla
 * a claro, cualquier color que se quedase sin cambiar se convierte en texto
 * blanco sobre papel: invisible, y NO da error.
 *
 * Esto recorre las cuatro, mira TODOS los textos y dice cuáles no llegan al
 * mínimo. Y antes dice cuántos ha mirado: una sonda que informa de «0 textos
 * malos» habiendo mirado cero textos ya ha mentido dos veces en este
 * proyecto.
 */
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const espera=(ms)=>new Promise(r=>setTimeout(r,ms))
const D='/tmp/claude-0/s/491840414160/scratchpad'
try{const r=await fetch('http://127.0.0.1:4173/');if(!r.ok)throw new Error(r.status)}catch(e){console.log('SERVIDOR CAÍDO:',String(e));process.exit(1)}
const port=13095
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
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:950,deviceScaleFactor:1,mobile:false})

const MEDIDOR = `(() => {
  const aRgb = (c) => { const m = c.match(/[\\d.]+/g); if (!m) return null
    return { r:+m[0], g:+m[1], b:+m[2], a: m[3] === undefined ? 1 : +m[3] } }
  const sobre = (f, d) => ({ r: f.r*f.a + d.r*(1-f.a), g: f.g*f.a + d.g*(1-f.a), b: f.b*f.a + d.b*(1-f.a), a:1 })
  const lum = (c) => { const v = [c.r,c.g,c.b].map(x => { x/=255; return x<=0.03928 ? x/12.92 : Math.pow((x+0.055)/1.055,2.4) })
    return 0.2126*v[0] + 0.7152*v[1] + 0.0722*v[2] }
  const contraste = (a,b) => { const l1=lum(a), l2=lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05) }
  /*
   * EL FONDO DE VERDAD: se va subiendo hasta encontrar uno opaco y se
   * componen por el camino los que son translúcidos.
   *
   * Y MIRANDO TAMBIÉN LOS DEGRADADOS. La primera versión leía solo
   * «backgroundColor», y el panel de estas pantallas lleva su fondo en un
   * «linear-gradient»: la sonda pasaba de largo por el panel, llegaba al
   * fondo de la escena y medía TODOS los textos contra él. Dio diez fallos
   * donde no había ninguno. Es el mismo despiste de siempre: medir una
   * propiedad y creer que es la pintura.
   *
   * De un degradado se saca el primer color, que es con el que arranca. No
   * es exacto para un degradado de mucho recorrido; para dos cremas que se
   * diferencian en un 3 % vale, y si algún día no vale, el aviso saldrá por
   * lo bajo y no por lo alto.
   */
  const colorDeFondo = (cs) => {
    const img = cs.backgroundImage
    if (img && img !== 'none') { const m = img.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i); if (m) { const c = aRgb(m[0]); if (c) return c } }
    return aRgb(cs.backgroundColor)
  }
  const fondoDe = (e) => { let p = e, pila = []
    while (p) { const c = colorDeFondo(getComputedStyle(p)); if (c && c.a > 0) pila.push(c); if (c && c.a === 1) break; p = p.parentElement }
    let f = { r:255,g:255,b:255,a:1 }
    for (let i = pila.length - 1; i >= 0; i -= 1) f = sobre(pila[i], f)
    return f }
  const malos = []; let mirados = 0
  for (const e of document.querySelectorAll('.auth-scene *')) {
    const txt = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim()
    if (!txt) continue
    const cs = getComputedStyle(e)
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue
    const tinta = aRgb(cs.color); if (!tinta) continue
    mirados += 1
    const c = contraste(sobre(tinta, fondoDe(e)), fondoDe(e))
    /* 4,5 para texto normal; 3 para el grande, que es lo que dice la norma. */
    const grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700)
    const minimo = grande ? 3 : 4.5
    if (c < minimo) malos.push([txt.slice(0,34), c.toFixed(2), minimo])
  }
  return JSON.stringify({ mirados, malos })
})()`

for (const ruta of ['/entrar', '/login', '/recuperar', '/registro']) {
  await send('Page.navigate',{url:'http://127.0.0.1:4173'+ruta});await espera(2800)
  const hay = await ev("!!document.querySelector('.auth-scene')")
  if (!hay) { console.log(ruta.padEnd(13), '— no usa AuthLayout (o no existe la ruta)'); continue }
  const r = JSON.parse(await ev(MEDIDOR))
  console.log(ruta.padEnd(13), 'textos mirados:', String(r.mirados).padStart(3), '· por debajo del mínimo:', r.malos.length)
  for (const [t, c, m] of r.malos) console.log('      ✗', c + ':1 (pide ' + m + ')  «' + t + '»')
  await foto('acceso' + ruta.replace(/\//g,'-') + '.png')
}
console.log('errores de consola:', errores.length ? errores.slice(0,3) : 'ninguno')
ws.close();chrome.kill()
