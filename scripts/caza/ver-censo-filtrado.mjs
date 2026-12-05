/* UN NÚMERO DE CABECERA Y LA LISTA QUE ABRE TIENEN QUE DECIR LO MISMO.
 *
 * Empezó siendo solo del censo y ahora mira también papeletas, porque el
 * fallo no era del censo: era de tener el recuento en un sitio y la lista en
 * otro. Donde eso pase, pasa esto.
 *
 * --- EL CENSO ---
 *
 * Antes eran dos franjas que decían lo mismo: cuatro números arriba y cuatro
 * pastillas debajo con el mismo recuento. Ahora el número se pulsa.
 *
 * Y LO QUE HAY QUE MEDIR NO ES QUE FILTRE: es que el número y la lista digan
 * lo mismo. Un recuento que sale de `stats` y una lista que sale de `filtered`
 * son DOS cálculos distintos sobre los mismos datos; si se separan, la cabecera
 * dice «5 deben» y al pulsar salen cuatro, y entonces el número deja de servir
 * para nada porque ya no te fías de él.
 *
 * Esto se mide abriendo la pantalla de verdad y contando las filas.
 */
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const DONDE = '/tmp/claude-0/fotos-censo'; mkdirSync(DONDE, { recursive: true })
const port = 11900 + Math.floor(Math.random() * 90)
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
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
const BASE = 'http://127.0.0.1:4173'
await send('Page.navigate', { url: `${BASE}/mirar.html?ir=/app` })
for (let i = 0; i < 80; i++) { await espera(250); if (await ev("location.pathname==='/app'")) break }
await espera(1500)
await send('Page.navigate', { url: `${BASE}/app/hermanos` }); await espera(3000)

/*
 * UN CEPO QUE COSTÓ UNA PASADA: `innerText` devuelve el texto COMO SE PINTA, y
 * el rótulo de la cifra lleva `text-transform: uppercase`. O sea que buscar
 * «Total hermanos» no encuentra nada, porque ahí pone «TOTAL HERMANOS». Y lo
 * que salía no era un error: salía `null` y «no coinciden», que parece un fallo
 * de la pantalla. Se compara en minúsculas.
 */
const buscar = (rotulo) => `[...document.querySelectorAll('.stat-tile')].find(x=>x.innerText.toLowerCase().includes(${JSON.stringify(rotulo.toLowerCase())}))`

/* Cuántas filas hay en la tabla ahora mismo. Sin paginar: se mide lo pintado. */
const filas = () => ev(`document.querySelectorAll('.table-card tbody tr').length`)
const cifra = (rotulo) => ev(`(()=>{const b=${buscar(rotulo)};return b? Number(b.querySelector('.stat-tile__value').innerText.replace(/\\D/g,'')) : null})()`)
const pulsar = (rotulo) => ev(`(()=>{const b=${buscar(rotulo)};if(!b)return false;b.click();return true})()`)

console.log('— las cuatro cifras son pulsables —')
const pulsables = await ev(`document.querySelectorAll('button.stat-tile--accion').length`)
console.log('cifras pulsables:', pulsables, pulsables === 4 ? '✓' : '← deberían ser 4')

for (const rotulo of ['Total hermanos', 'Activos', 'Altas nuevas', 'Cuota pendiente']) {
  const dice = await cifra(rotulo)
  await pulsar(rotulo); await espera(700)
  const salen = await filas()
  const marcada = await ev(`(()=>{const b=${buscar(rotulo)};return b?.classList.contains('is-active')||false})()`)
  console.log(
    `${rotulo.padEnd(16)} dice ${String(dice).padStart(3)} · salen ${String(salen).padStart(3)} filas`,
    dice === salen ? '✓' : '← NO COINCIDEN',
    marcada ? '· marcada' : '· ← no se marca',
  )
  await writeFileSync(`${DONDE}/${rotulo.replace(/ /g, '-')}.png`,
    Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'))
}

/* Y que los chips que sobraban ya no estén repetidos abajo. */
const chips = await ev(`JSON.stringify([...document.querySelectorAll('.filters .chip')].map(c=>c.innerText.trim()))`)
console.log('chips que quedan abajo:', chips)

/*
 * --- PAPELETAS: «PENDIENTE DE PAGO» ---
 *
 * La cifra lleva ahí desde siempre; el filtro que enseña a quiénes son acaba
 * de existir. O sea que son dos cálculos recién emparejados, que es el momento
 * exacto en el que se descubre que no cuentan lo mismo: el número sale de las
 * PAPELETAS con estado «Asignada» y la lista sale de los HERMANOS cuya
 * papeleta de este año está así. Si alguien tiene dos, o si hay una papeleta
 * de alguien que ya no está en el censo, los números se separan.
 */
await send('Page.navigate', { url: `${BASE}/app/papeletas` }); await espera(3000)
const dicePapeletas = await ev(`(()=>{const b=[...document.querySelectorAll('.stat-tile')].find(x=>x.innerText.toLowerCase().includes('pendiente de pago'));return b?Number(b.querySelector('.stat-tile__value').innerText.replace(/\\D/g,'')):null})()`)
await ev(`[...document.querySelectorAll('.chip')].find(c=>/pendientes de pago/i.test(c.innerText))?.click()`)
await espera(800)
const salenPapeletas = await ev(`document.querySelectorAll('.table-card tbody tr').length`)
console.log()
console.log('papeletas · «Pendiente de pago» dice', dicePapeletas, '· salen', salenPapeletas, 'filas',
  dicePapeletas === salenPapeletas ? '✓' : '← NO COINCIDEN')
const chipsPapeletas = await ev(`JSON.stringify([...document.querySelectorAll('.filters .chip')].map(c=>c.innerText.trim()))`)
console.log('filtros de papeletas:', chipsPapeletas)

console.log('errores de consola:', errs.length ? errs.slice(0, 5) : 'ninguno')
console.log('fotos en', DONDE)
ws.close(); chrome.kill()
