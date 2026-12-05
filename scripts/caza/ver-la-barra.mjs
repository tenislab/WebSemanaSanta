/* LA BARRA DE ABAJO, MIRADA DE VERDAD.
 *
 * Tres contextos, que es la disciplina de este proyecto: escritorio claro,
 * escritorio oscuro y móvil oscuro. Un fallo de color que solo está en uno de
 * los tres se cuela si miras uno.
 *
 * Además de las fotos, MIDE lo que no se ve de un vistazo:
 *   · cuántos botones hay y qué dicen (que el reparto sea el que se escribió);
 *   · que la barra no tape el final del contenido;
 *   · que la hoja de «Más» se abra y lleve dentro el pie de la cuenta, que
 *     venía de la barra lateral y es la respuesta a «¿quién soy aquí?».
 */
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const DONDE = '/tmp/claude-0/fotos-barra'; mkdirSync(DONDE, { recursive: true })
const port = 11900 + Math.floor(Math.random() * 90)
/*
 * LA RUTA SIN NÚMERO DE VERSIÓN, a propósito. Todas las sondas apuntaban a
 * `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`, y el día que el
 * contenedor se reconstruyó con la 1243 las dieciocho dejaron de arrancar a la
 * vez, con un ENOENT que no dice que el problema sea la versión.
 * `/opt/pw-browsers/chromium` es un enlace que la casa mantiene apuntando a la
 * que haya.
 */
const chrome = spawn('/opt/pw-browsers/chromium', ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-background-networking', '--disable-component-update', `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
let wsUrl
for (let i = 0; i < 60 && !wsUrl; i++) { await espera(200); try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl } catch {} }
const ws = new WebSocket(wsUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(); let errs = []
ws.onmessage = (m) => {
  const g = JSON.parse(m.data)
  if (g.id && pend.has(g.id)) { pend.get(g.id)(g); pend.delete(g.id) }
  if (g.method === 'Runtime.exceptionThrown') errs.push('EXC: ' + String(g.params.exceptionDetails.exception?.description ?? g.params.exceptionDetails.text).slice(0, 200))
  if (g.method === 'Runtime.consoleAPICalled' && g.params.type === 'error') errs.push('CONSOLA: ' + g.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 200))
}
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })) })
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value
const foto = async (nombre) => {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${DONDE}/${nombre}.png`, Buffer.from(r.result.data, 'base64'))
}
await send('Page.enable'); await send('Runtime.enable')
const BASE = 'http://127.0.0.1:4173'

/*
 * 1920 Y NO 1380, que es donde se vio el problema. En 1380 la página llenaba
 * la pantalla y parecía bien; en el monitor de verdad, sin ancho máximo, las
 * cuatro cifras se repartían 1920 px y no había dónde mirar. Se mide en la
 * pantalla ancha porque es la que delata la falta de medida.
 */
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: `${BASE}/mirar.html?ir=/app` })
for (let i = 0; i < 80; i++) { await espera(250); if (await ev("location.pathname==='/app'")) break }
await espera(1800)

/*
 * LA GUÍA DE PRIMEROS PASOS, PLEGADA. Desplegada ocupa la pantalla entera y
 * tapa justo lo que hay que mirar aquí: las cifras, los atajos y los dos
 * paneles. Una hermandad que lleva meses la tiene plegada, así que esa es la
 * pantalla que importa.
 */
await ev(`localStorage.setItem('cabildo-guia-plegada','true')`)
await send('Page.reload'); await espera(2200)

for (const tema of ['light', 'dark']) {
  await ev(`(()=>{document.documentElement.setAttribute('data-theme','${tema}');localStorage.setItem('cabildo-theme','${tema}')})()`)
  await espera(500)
  await foto(`inicio-${tema}`)
  await send('Page.navigate', { url: `${BASE}/app/hermanos` }); await espera(2500)
  await foto(`hermanos-${tema}`)
  await send('Page.navigate', { url: `${BASE}/app` }); await espera(1800)
}

// --- Lo que se mide ---
const botones = await ev(`JSON.stringify([...document.querySelectorAll('.barra__boton')].map(b=>b.innerText.trim()))`)
console.log('botones de la barra:', botones)
/*
 * EL ANCHO DEL CONTENIDO. La medida que faltaba: en una pantalla de 1920 el
 * panel no puede ocupar 1920, o nada guarda proporción con nada.
 */
const ancho = await ev(`Math.round(document.querySelector('.app-content').getBoundingClientRect().width)`)
console.log('ancho del contenido en una pantalla de 1920:', ancho, ancho <= 1460 ? '✓' : '← se estira')
const margen = await ev(`(()=>{const r=document.querySelector('.app-content').getBoundingClientRect();return Math.round(r.left)})()`)
console.log('margen izquierdo (centrado si es > 100):', margen)

/*
 * --- LA BARRA DE ARRIBA: más baja y que se vaya con la página ---
 *
 * Lo segundo no se puede leer del CSS con un `grep` y creérselo: `sticky`
 * depende de que ningún antepasado tenga `overflow` raro, así que la única
 * forma honesta de saberlo es BAJAR la página y mirar dónde quedó.
 */
const altoArriba = await ev(`Math.round(document.querySelector('.app-topbar').getBoundingClientRect().height)`)
console.log('alto de la barra de arriba:', altoArriba, altoArriba <= 56 ? '✓' : '← sigue alta')

/*
 * SE PRUEBA EN EL CENSO Y NO EN INICIO, y esto costó un falso rojo: desde que
 * Inicio CABE ENTERO en la pantalla, pedir 600 px de desplazamiento no mueve
 * nada, la barra se queda en 0 y parece que sigue pegada. Hacía falta una
 * página larga de verdad. Por eso se comprueba antes que la página se ha
 * movido: si no se mueve, la medida no dice nada.
 */
await send('Page.navigate', { url: `${BASE}/app/hermanos` }); await espera(2500)
await ev(`window.scrollTo(0, 600)`); await espera(500)
const seMovio = await ev(`window.scrollY`)
const dondeQueda = await ev(`Math.round(document.querySelector('.app-topbar').getBoundingClientRect().top)`)
console.log('la página se ha movido:', seMovio, 'px', seMovio > 200 ? '✓' : '← no hay página que bajar, la medida no vale')
console.log('dónde queda la barra de arriba:', dondeQueda,
  seMovio > 200 ? (dondeQueda < -100 ? '✓ se va con la página' : '← sigue pegada arriba') : '(sin medir)')
await ev(`window.scrollTo(0, 0)`); await espera(300)
await send('Page.navigate', { url: `${BASE}/app` }); await espera(2000)

/*
 * --- LA BARRA DE ABAJO SE DUERME ---
 *
 * Se espera a que pase el tiempo SIN TOCAR NADA (ni mover el ratón, que es lo
 * que la despierta), y luego se la despierta a propósito.
 */
await espera(3200)
const dormida = await ev(`document.querySelector('.barra').classList.contains('esta-dormida')`)
const opacidadDormida = await ev(`getComputedStyle(document.querySelector('.barra')).opacity`)
console.log('tras 3 s quieta:', dormida ? '✓ dormida' : '← sigue despierta', '· opacidad', opacidadDormida)
const desenfoqueDormida = await ev(`getComputedStyle(document.querySelector('.barra')).backdropFilter`)
console.log('   y sin desenfoque (para leer lo de debajo):', desenfoqueDormida === 'none' ? '✓' : '← ' + desenfoqueDormida)
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 700, y: 500 })
await espera(400)
const despierta = await ev(`!document.querySelector('.barra').classList.contains('esta-dormida')`)
console.log('al mover el ratón:', despierta ? '✓ despierta' : '← se queda dormida')

// La hoja de «Más»
await ev(`[...document.querySelectorAll('.barra__boton')].find(b=>/Más/.test(b.innerText))?.click()`)
await espera(500)
await foto('mas-abierto-dark')
const dentroDeMas = await ev(`JSON.stringify([...document.querySelectorAll('.barra-hoja__enlace')].map(a=>a.innerText.trim()))`)
console.log('dentro de Más:', dentroDeMas)
const hayPie = await ev(`!!document.querySelector('.barra-hoja__pie') && document.querySelector('.barra-hoja__pie').innerText.trim().length > 0`)
console.log('¿lleva el pie de la cuenta?:', hayPie)

// Móvil
await ev(`document.querySelector('.barra-velo')?.click()`)
await espera(300)
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await send('Page.navigate', { url: `${BASE}/app/hermanos` }); await espera(2500)
await foto('hermanos-movil-dark')
const seArrastra = await ev(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`)
console.log('¿la página se arrastra de lado en móvil?:', seArrastra)

console.log('errores de consola:', errs.length ? errs.slice(0, 6) : 'ninguno')
console.log('fotos en', DONDE)
ws.close(); chrome.kill()
