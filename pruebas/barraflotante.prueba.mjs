/**
 * LA BARRA DE ARRIBA, FLOTANTE, Y LA PALETA.
 *
 * ============================================================================
 * QUÉ HABÍA
 * ============================================================================
 *
 * Una franja de pared a pared con una línea debajo, el escudo, el nombre de
 * la hermandad, «Panel de gestión» y CUATRO botones de texto a la derecha:
 * «Mi área de hermano», «Contar un fallo», la luna y «Cerrar sesión». En el
 * móvil esos cuatro se quedaban en cuatro iconos sueltos sin nombre a la
 * vista, que es la razón por la que existía `.app-topbar__texto`.
 *
 * ============================================================================
 * QUÉ HAY AHORA
 * ============================================================================
 *
 * Una tarjeta flotando sobre el fondo, igual que la barra de navegación de
 * abajo —que ya era así— y que las tarjetas del contenido. A la izquierda el
 * logotipo y de qué hermandad es esto; a la derecha DOS cosas: la campana y
 * el avatar.
 *
 * Esto cambia en las VEINTE pantallas de la aplicación, no en una.
 *
 * ============================================================================
 * LO QUE NO SE PIERDE
 * ============================================================================
 *
 * Los cuatro botones están dentro del avatar, con su nombre escrito —que es
 * más legible que cuatro iconos en fila— y encima de ellos, de quién es la
 * cuenta: en el ordenador de una casa hermandad eso no es un adorno.
 *
 * Y se gana una puerta: la campana lleva a Notificaciones, que hasta ahora
 * solo se alcanzaba por «Más» o por la paleta.
 *
 * ============================================================================
 * DOS COSAS QUE LA PROPUESTA DIBUJA Y AQUÍ NO ESTÁN
 * ============================================================================
 *
 *   · LA FLECHA de «Mi hermandad ⌄». Hoy no se puede cambiar de hermandad
 *     desde la barra: una cuenta, una casa. Una flecha que no abre nada es
 *     peor que no tenerla.
 *   · EL NÚMERO sobre la campana. Saber cuántos avisos hay pendientes obliga
 *     a cargar hermanos, cuotas, papeletas, solicitudes y mensajes —lo que
 *     arma `lib/notificaciones.ts`— en TODAS las pantallas. Un número que
 *     cuesta cinco consultas por pantalla no vale lo que cuesta; la puerta sí.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const shell = sinComentarios(await fuente('src/components/AppShell.tsx'))
  const paleta = sinComentarios(await fuente('src/components/PaletaComandos.tsx'))
  const papeletas = sinComentarios(await fuente('src/pages/app/Papeletas.tsx'))
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('las cuatro fuentes siguen ahí', true,
    shell.length > 10000 && paleta.length > 2000 && papeletas.length > 5000 && css.length > 50000)

  /* ===================== LA BARRA, FLOTANTE ===================== */
  const barra = css.slice(css.indexOf('\n.app-topbar {'), css.indexOf('\n.app-topbar {') + 700)
  caso('la barra ya no llega a los bordes', true, /width: calc\(100% - 2rem\)/.test(barra))
  caso('tiene esquinas redondeadas', true, /border-radius: 16px/.test(barra))
  caso('y marco entero, no solo una línea debajo', false, /border-bottom: 1px solid var\(--glass-border\)/.test(barra))
  /* El cristal se queda: de eso vive el aspecto, y al desplazar el contenido
     pasa difuminado por debajo. */
  caso('sigue siendo de cristal', true, /backdrop-filter: blur\(18px\)/.test(barra))

  /* ===================== LA MARCA ===================== */
  caso('el logotipo lleva su nombre escrito', true, /<Logo size=\{22\} withText \/>/.test(shell))
  /* LO QUE NO SE PUEDE PERDER: de qué hermandad es este panel. Cuando la
     navegación se fue abajo, este fue el único sitio donde quedó escrito. */
  caso('sigue diciendo de qué hermandad es esto', true,
    /<span className="app-topbar__casa">\{hermandad\}<\/span>/.test(shell))
  caso('y ya no repite «Panel de gestión», que lo dice todo lo demás', false,
    /<small>Panel de gestión<\/small>/.test(shell))

  /* ===================== LA CAMPANA ===================== */
  caso('la campana lleva a notificaciones', true, /to="\/app\/notificaciones"/.test(shell))
  /* Un icono sin nombre no se puede oír. */
  caso('y se puede nombrar en voz alta', true, /aria-label="Avisos pendientes"/.test(shell))

  /* ===================== EL AVATAR Y SU MENÚ ===================== */
  caso('hay un avatar con las iniciales', true, /\{initials\(nombre\)\}/.test(shell))
  caso('el menú se llama «Tu cuenta»', true, /titulo="Tu cuenta"/.test(shell))
  caso('y dice de quién es la cuenta', true, /className="menu-acciones__quien"/.test(shell))
  /*
   * EL AVATAR USA LA MISMA RECETA QUE `.row-avatar`.
   * Primero se puso el tono EN CRUDO de fondo con la tinta de la página
   * encima: iniciales casi negras sobre un círculo granate. El tono de
   * `tonoDe()` es un color fuerte, para teñir, no para ser fondo de un texto.
   */
  caso('el avatar tiñe el fondo, no lo pinta entero', true,
    /\.app-topbar__avatar \{[\s\S]{0,320}color-mix\(in srgb, var\(--tono, var\(--text-muted\)\) 15%, var\(--bg-sunken\)\)/.test(css))

  /* LOS CUATRO BOTONES SIGUEN ESTANDO, uno por uno, dentro del menú. */
  const menu = shell.slice(shell.indexOf('titulo="Tu cuenta"'), shell.indexOf('</MenuAcciones>'))
  caso('sigue «Mi área de hermano»', true, /Mi área de hermano/.test(menu))
  caso('y solo para quien además es hermano', true, /\{papeles\.esHermano && \(/.test(menu))
  caso('sigue «Contar un fallo»', true, /setReporteAbierto\(true\)/.test(menu))
  caso('sigue el cambio de tema', true, /ponerTema\(tema === 'dark' \? 'light' : 'dark'\)/.test(menu))
  /* Y con su nombre escrito: una luna sola no dice si la pulsas para
     encenderla o para apagarla. */
  caso('el tema dice qué hace, no solo una luna', true,
    /\{tema === 'dark' \? 'Modo claro' : 'Modo oscuro'\}/.test(menu))
  caso('sigue «Cerrar sesión»', true, /onClick=\{handleSignOut\}/.test(menu))

  /* ===================== LO QUE NO SE DIBUJA, Y POR QUÉ ===================== */
  caso('no hay flecha de cambiar de hermandad, que no se puede', false,
    /app-topbar__casa[^<]*<[^>]*>⌄|Mi hermandad/.test(shell))

  /* ===================== LA PALETA ===================== */
  caso('el marcador de la paleta es el de la propuesta', true,
    /placeholder="Buscar en Gobergo…"/.test(paleta))
  caso('y el de la barra ya no dice solo «Ir a»', true, /<span>Buscar…<\/span>/.test(shell))
  caso('hay acción de emitir papeleta', true, /nombre: 'Emitir papeleta'/.test(paleta))
  /* Las acciones se comprueban contra los permisos, igual que los destinos:
     ofrecer emitir a quien no puede entrar en Papeletas es ofrecer un error. */
  caso('solo a quien puede entrar en papeletas', true,
    /\.\.\.\(puede\('\/app\/papeletas'\)\n        \? \[\{\n            id: 'emitir-papeleta'/.test(paleta))
  /*
   * NO ABRE NINGÚN FORMULARIO, Y NO ES UN DESCUIDO: se emite POR HERMANO,
   * buscándolo en la lista y dándole a renovar o a sacar. El atajo honesto
   * deja el cursor donde se empieza de verdad.
   */
  caso('lleva al buscador de papeletas', true, /navigate\('\/app\/papeletas\?emitir=1'\)/.test(paleta))
  caso('y papeletas lo recoge', true, /if \(params\.get\('emitir'\) === null\) return/.test(papeletas))
  caso('poniendo el foco en el buscador', true, /buscador\.current\?\.focus\(\)/.test(papeletas))
  /* Se limpia la URL: si no, al recargar vuelve a hacerlo y desconcierta. */
  caso('y limpia la dirección después', true, /setParams\(\{\}, \{ replace: true \}\)/.test(papeletas))
}
