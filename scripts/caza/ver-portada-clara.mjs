/* LA PORTADA, TEXTO A TEXTO, CONTRA EL FONDO QUE TIENE DE VERDAD.
 *
 * La portada pasó de granate oscuro a marfil. Sus reglas de color no están
 * juntas —están repartidas por toda la hoja de estilos, unas cuatrocientas
 * ochenta declaraciones— así que darles la vuelta a ojo deja texto ilegible en
 * algún rincón, y el rincón se descubre meses después.
 *
 * Esto cambia solo la base y pregunta al NAVEGADOR: para cada texto visible,
 * qué color tiene y qué color tiene de verdad detrás (subiendo por los padres
 * hasta encontrar un fondo opaco, que es lo que ve el ojo).
 *
 * DOS TRAMPAS QUE YA MORDIERON EN ESTE PROYECTO, y por eso están escritas:
 *   · `getComputedStyle` devuelve unos colores de 0 a 255 (`rgb(…)`) y otros
 *     de 0 a 1 (`color(srgb …)`). Tratarlos igual da 1,00:1 contra cualquier
 *     fondo y parece que todo está mal.
 *   · Un texto sobre una FOTO o sobre un degradado no se puede juzgar así: no
 *     hay un color detrás. Se salta y se dice cuántos se saltaron.
 */
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const DONDE = '/tmp/claude-0/fotos-portada'; mkdirSync(DONDE, { recursive: true })
const port = 11900 + Math.floor(Math.random() * 90)
const chrome = spawn('/opt/pw-browsers/chromium', ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
let wsUrl
for (let i = 0; i < 60 && !wsUrl; i++) { await espera(200); try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl } catch {} }
const ws = new WebSocket(wsUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map()
ws.onmessage = (m) => { const g = JSON.parse(m.data); if (g.id && pend.has(g.id)) { pend.get(g.id)(g); pend.delete(g.id) } }
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })) })
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
/*
 * ANTES DE NADA, QUE HAYA SERVIDOR. Sin esto, con el `vite preview` caído la
 * sonda cargaba la página de error de Chrome, no encontraba ni un texto de la
 * portada y contestaba «0 textos por debajo de 4,5»: un verde que no había
 * mirado nada. Pasó.
 */
try {
  const r = await fetch('http://127.0.0.1:4173/')
  if (!r.ok) throw new Error('contesta ' + r.status)
} catch (e) {
  console.error('No hay nada sirviendo en el 4173 (' + e.message + ').')
  console.error('Levántalo:  npm run build && npx vite preview --port 4173 --host 127.0.0.1')
  process.exit(2)
}
await send('Page.navigate', { url: 'http://127.0.0.1:4173/' })
await espera(3500)

const MEDIR = `(()=>{
  const aRgb = (c) => {
    let m = c.match(/rgba?\\((\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)(?:[,\\s/]+([\\d.]+))?/)
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]
    m = c.match(/color\\(srgb ([\\d.]+) ([\\d.]+) ([\\d.]+)(?:\\s*\\/\\s*([\\d.]+))?/)
    if (m) return [m[1]*255, m[2]*255, m[3]*255, m[4] === undefined ? 1 : +m[4]]
    return null
  }
  const lum = ([r,g,b]) => { const v=[r,g,b].map(x=>{x/=255;return x<=0.03928?x/12.92:((x+0.055)/1.055)**2.4}); return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2] }
  const contraste = (a,b) => { const x=lum(a), y=lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05) }
  const malos = []; const sospechosos = []; let saltados = 0, mirados = 0
  for (const el of document.querySelectorAll('.landing-glass *')) {
    const txt = [...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim()
    if (txt.length < 2) continue
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || s.opacity === '0') continue
    const frente = aRgb(s.color); if (!frente) continue
    /* El fondo de VERDAD: se sube por los padres hasta un fondo opaco. */
    let fondo = null, p = el, imagen = false
    while (p && p !== document.documentElement) {
      const ps = getComputedStyle(p)
      if (ps.backgroundImage && ps.backgroundImage !== 'none') { imagen = true; break }
      const c = aRgb(ps.backgroundColor)
      if (c && c[3] > 0.92) { fondo = c; break }
      p = p.parentElement
    }
    /*
     * SIN FONDO PLANO NO SE PUEDE MEDIR… PERO SÍ SOSPECHAR.
     *
     * Aquí se perdían los dos peores fallos de la vuelta a marfil: el titular
     * «Domingo de Ramos» y la cifra de la cuenta atrás, los dos en blanco
     * sobre un degradado claro. La sonda decía «0 textos por debajo de 4,5» y
     * en la foto no se leía ninguno de los dos.
     *
     * Sobre una página clara, un texto CLARO está mal casi seguro. No es una
     * medida de contraste —no la hay— pero señala dónde mirar, que es lo que
     * hacía falta.
     */
    if (imagen || !fondo) {
      saltados++
      if (lum(frente) > 0.6) sospechosos.push({
        q: (el.className && String(el.className).split(' ')[0]) || el.tagName,
        t: txt.slice(0, 38),
      })
      continue
    }
    mirados++
    const r2 = contraste(frente, fondo)
    if (r2 < 4.5) malos.push({
      q: (el.className && String(el.className).split(' ')[0]) || el.tagName,
      t: txt.slice(0, 38), c: r2.toFixed(2),
    })
  }
  return JSON.stringify({ malos: malos.slice(0, 200), total: malos.length, saltados, mirados, sospechosos: sospechosos.slice(0, 20), cuantosSospechosos: sospechosos.length })
})()`

const { malos, total, saltados, mirados, sospechosos, cuantosSospechosos } = JSON.parse(await ev(MEDIR))
/*
 * CUÁNTOS SE HAN MIRADO, Y VA PRIMERO. La primera versión dijo «0 textos por
 * debajo de 4,5» con la portada recién puesta en marfil y el texto todavía en
 * marfil encima: imposible. Lo que pasaba es que no había mirado NINGUNO, y
 * cero malos de cero mirados se lee igual que cero malos de trescientos.
 */
console.log(`textos mirados: ${mirados}  ·  saltados por fondo no plano: ${saltados}`)
if (mirados < 20) console.log('  ← HA MIRADO MUY POCOS: la medida no vale, revisa el selector')
console.log(`textos por debajo de 4,5:1 → ${total}`)
/* Agrupado por clase: arreglar «lede» arregla todas las «lede» de la página,
   y una lista de ciento y pico líneas no se lee. */
const porClase = {}
for (const m of malos) (porClase[m.q] ??= []).push(m.c)
if (total <= 8) { for (const m of malos) console.log(`  ${String(m.c).padStart(5)}  ${m.q.padEnd(22)} «${m.t}»`) }
console.log('por clase (cuántos y el peor):')
for (const [q, cs] of Object.entries(porClase).sort((a,b)=>b[1].length-a[1].length)) {
  console.log(`  ${String(cs.length).padStart(3)} × ${q.padEnd(26)} peor ${Math.min(...cs.map(Number)).toFixed(2)}`)
}
if (cuantosSospechosos > 0) {
  console.log(`\ntexto CLARO sobre página clara (no se puede medir, pero mira): ${cuantosSospechosos}`)
  for (const s of sospechosos) console.log(`  ${s.q.padEnd(24)} «${s.t}»`)
}
const r = await send('Page.captureScreenshot', { format: 'png' })
writeFileSync(`${DONDE}/portada-clara.png`, Buffer.from(r.result.data, 'base64'))
/* Y la página ENTERA, que es donde se esconde lo que no se mira. */
const alto = await ev('document.documentElement.scrollHeight')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: Math.min(alto, 7000), deviceScaleFactor: 1, mobile: false })
await espera(600)
const r2 = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
writeFileSync(`${DONDE}/portada-entera.png`, Buffer.from(r2.result.data, 'base64'))
console.log('y la página entera:', DONDE + '/portada-entera.png', `(${alto} px)`)
console.log('foto en', DONDE + '/portada-clara.png')
ws.close(); chrome.kill()
