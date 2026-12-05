/* UNA PANTALLA CUALQUIERA, EN LOS DOS TEMAS Y EN MÓVIL.
 *
 *     node scripts/caza/ver-pantalla.mjs /app/cuotas [/app/papeletas …]
 *
 * Hecha al empezar el repaso pantalla por pantalla: son diecinueve, y escribir
 * una sonda por cada una sería copiar el mismo arranque diecinueve veces.
 *
 * Lo que mide, además de sacar las fotos:
 *   · si la página se puede arrastrar de lado (en escritorio y en móvil);
 *   · QUÉ elemento se sale, no «algo se sale»;
 *   · cuántas cajas hay —elementos con borde y fondo propios—, que es la cifra
 *     que dice si una pantalla sigue sobrecargada;
 *   · los errores de consola, que es donde se esconde lo que no se ve.
 *
 * Necesita la aplicación construida y servida en el 4173.
 */
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const RUTAS = process.argv.slice(2)
if (RUTAS.length === 0) { console.error('uso: node scripts/caza/ver-pantalla.mjs /app/cuotas [/app/otra …]'); process.exit(2) }
const DONDE = '/tmp/claude-0/fotos-pantallas'; mkdirSync(DONDE, { recursive: true })
const port = 11900 + Math.floor(Math.random() * 90)
const chrome = spawn('/opt/pw-browsers/chromium', ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-background-networking', '--disable-component-update', `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
let wsUrl
for (let i = 0; i < 60 && !wsUrl; i++) { await espera(200); try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl } catch {} }
const ws = new WebSocket(wsUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(); let errs = []
ws.onmessage = (m) => {
  const g = JSON.parse(m.data)
  if (g.id && pend.has(g.id)) { pend.get(g.id)(g); pend.delete(g.id) }
  if (g.method === 'Runtime.exceptionThrown') errs.push('EXC: ' + String(g.params.exceptionDetails.exception?.description ?? g.params.exceptionDetails.text).slice(0, 180))
  if (g.method === 'Runtime.consoleAPICalled' && g.params.type === 'error') errs.push('CONSOLA: ' + g.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 180))
}
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })) })
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value
const foto = async (nombre) => writeFileSync(`${DONDE}/${nombre}.png`,
  Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })).result.data, 'base64'))
await send('Page.enable'); await send('Runtime.enable')
const BASE = 'http://127.0.0.1:4173'

/*
 * ANTES DE NADA, QUE HAYA SERVIDOR.
 *
 * Sin esto, con el `vite preview` caído la sonda mide la página de error de
 * Chrome y contesta «0 cajas · 1.080 px» —exactamente el alto de la ventana—
 * para cinco pantallas seguidas. Y «0 cajas» se lee como «está impecable».
 *
 * Costó media hora buscar un fallo de sesión que no existía: lo que pasaba es
 * que había DOS `vite preview` peleándose por el puerto y ninguno servía.
 */
try {
  const r = await fetch(`${BASE}/mirar.html`)
  if (!r.ok) throw new Error('contesta ' + r.status)
} catch (e) {
  console.error(`No hay nada sirviendo en el 4173 (${e.message}).`)
  console.error('Levántalo:  npm run build && npx vite preview --port 4173 --host 127.0.0.1')
  console.error('Y comprueba que no haya otro ya levantado:  pgrep -af "vite.js preview"')
  process.exit(2)
}
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: `${BASE}/mirar.html?ir=/app` })
for (let i = 0; i < 80; i++) { await espera(250); if (await ev("location.pathname==='/app'")) break }
await ev(`localStorage.setItem('cabildo-guia-plegada','true')`)
await espera(1200)

/*
 * QUÉ CUENTA COMO «CAJA», Y LA PRIMERA VERSIÓN MENTÍA.
 *
 * Empezó siendo «borde visible Y fondo distinto del padre». Con eso, el censo
 * daba 57 cajas… y cincuenta eran los AVATARES REDONDOS de las filas. Un
 * número que cuenta avatares no mide si la pantalla está sobrecargada: mide
 * cuántos hermanos hay. Peor que no medir, porque parece una medida.
 *
 * Se añaden dos condiciones, y las dos salen de ahí:
 *
 *   · TAMAÑO. Un marco que sobrecarga una pantalla ocupa sitio. Por debajo de
 *     60×40 lo que hay son avatares, pastillas de estado e iconos: cosas con
 *     borde que nadie llamaría «caja».
 *   · NO ES UN CONTROL. Un `input`, un `select` o un botón TIENEN que tener
 *     borde: es lo que dice que se pueden tocar. Quitárselo sería el error
 *     contrario.
 */
const CONTAR_CAJAS = `(()=>{
  const dentro = document.querySelector('.app-content'); if(!dentro) return 0
  const n = []
  for (const el of dentro.querySelectorAll('*')) {
    const s = getComputedStyle(el)
    const hayBorde = ['Top','Right','Bottom','Left'].every(l => parseFloat(s['border'+l+'Width']) > 0) && s.borderTopStyle !== 'none'
    if (!hayBorde) continue
    const r = el.getBoundingClientRect()
    if (r.width < 60 || r.height < 40) continue
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName)) continue
    if (el.closest('button, [role="button"], .chip')) continue
    /*
     * Y LO QUE HAY DENTRO DE UNA VISTA PREVIA NO CUENTA. El editor de la web
     * pinta dentro la web de la hermandad, de verdad y en vivo. Sus cajas son
     * de ESA web, no del editor: contarlas daba dieciséis en una pantalla cuyo
     * editor tiene cuatro, y mandaba a arreglar marcos que no están ahí.
     * Es el mismo error que contar los avatares del censo.
     */
    if (el.closest('.cms-preview, .sitio, .panel-demo')) continue
    const padre = el.parentElement ? getComputedStyle(el.parentElement).backgroundColor : ''
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== padre) n.push(String(el.className||el.tagName).split(' ')[0])
  }
  /* Se devuelven AGRUPADAS por clase. Un número suelto («19 cajas») dice que
     hay trabajo pero no dónde; «banner-inline ×3» se puede ir a arreglar. */
  const cuantas = {}
  for (const c of n) cuantas[c] = (cuantas[c]||0)+1
  return Object.entries(cuantas).sort((a,b)=>b[1]-a[1]).map(([c,k])=>c+(k>1?' ×'+k:'')).join(' · ')
})()`
const QUE_SE_SALE = `(()=>{
  const ancho = document.documentElement.clientWidth
  const fuera = [...document.querySelectorAll('.app-content *')]
    .filter(e => e.getBoundingClientRect().right > ancho + 1)
    .map(e => (e.tagName.toLowerCase()+'.'+String(e.className||'').split(' ')[0]).slice(0,40))
  return [...new Set(fuera)].slice(0,4).join(' · ') || 'nada'
})()`

for (const ruta of RUTAS) {
  const nombre = ruta.replace(/^\//, '').replace(/\//g, '-')
  console.log(`\n=== ${ruta} ===`)
  /*
   * LA SESIÓN SE SIEMBRA ANTES DE CADA PANTALLA, no una vez al principio. Con
   * una sola siembra, a partir de la quinta o sexta navegación se perdía y el
   * resto de la tanda medía la portada creyendo que medía la aplicación.
   */
  await send('Page.navigate', { url: `${BASE}/mirar.html?ir=/app` })
  for (let i = 0; i < 60; i++) { await espera(200); if (await ev("location.pathname==='/app'")) break }
  await ev(`localStorage.setItem('cabildo-guia-plegada','true')`)
  await espera(700)
  for (const tema of ['light', 'dark']) {
    await ev(`(()=>{document.documentElement.setAttribute('data-theme','${tema}');localStorage.setItem('cabildo-theme','${tema}')})()`)
    await send('Page.navigate', { url: `${BASE}${ruta}` }); await espera(2800)
    /*
     * ¿SE HA ABIERTO SIQUIERA? Y esta comprobación no es paranoia: cinco
     * pantallas dieron «0 cajas · 1.080 px» —exactamente el alto de la
     * ventana— y parecía que estaban impecables. Lo que pasaba es que la
     * sesión se había perdido por el camino y las cinco acababan en la
     * portada. Una medida de una página vacía se lee igual que una medida
     * buena, y es la tercera vez que pasa en esta ronda.
     */
    const donde = await ev('location.pathname')
    if (donde !== ruta) {
      console.log(`  ← NO SE HA ABIERTO (${tema}): acaba en ${donde}. Sin sesión, seguramente.`)
      console.log('     Vuelve a sembrarla con /mirar.html?ir=/app y repite SOLO esta pantalla.')
      break
    }
    errs = []
    await foto(`${nombre}-${tema}`)
    if (tema === 'light') {
      console.log('  cajas:', await ev(CONTAR_CAJAS))
      console.log('  se sale por la derecha:', await ev(QUE_SE_SALE))
      console.log('  alto de la página:', await ev('document.documentElement.scrollHeight'), 'px')
    }
    if (errs.length) console.log(`  errores (${tema}):`, errs.slice(0, 3))
  }
  // Móvil
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: `${BASE}${ruta}` }); await espera(2500)
  await foto(`${nombre}-movil`)
  console.log('  en móvil se arrastra de lado:',
    await ev(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`) ? '← SÍ' : 'no ✓')
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
}
console.log('\nfotos en', DONDE)
ws.close(); chrome.kill()
