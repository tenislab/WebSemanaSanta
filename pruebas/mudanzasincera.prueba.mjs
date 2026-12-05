/**
 * QUE EL DOCUMENTO DE LA MUDANZA NO MIENTA, Y QUE EL NOMBRE DE LAS CUENTAS NO
 * SE TOQUE.
 *
 * ============================================================================
 * LO PRIMERO NO ES DEL DOCUMENTO: ES UN CEPO DE VERDAD
 * ============================================================================
 *
 * `@acceso.gobergo.com` está escrito en DOS sitios y los dos tienen que decir
 * exactamente lo mismo:
 *
 *   · `src/lib/accesos.ts`                 → `correoDeAcceso()`
 *   · `supabase/cuenta-por-hermandad.sql`  → `correo_de_acceso()`
 *
 * Una lo escribe al crear la cuenta de un hermano y la otra lo lee al iniciar
 * sesión. No es un dominio de verdad y no recibe correo nunca: es el nombre
 * interno de la cuenta, porque Supabase identifica las cuentas por correo y el
 * correo tiene que ser único en todo el sistema.
 *
 * Y AQUÍ ESTÁ EL PELIGRO. Si alguien cambia el dominio de Gobergo y,
 * razonablemente, cambia también esta cadena «para que esté igual en todo»:
 *
 *   · no se rompe nada visible,
 *   · no sale ningún error,
 *   · las pruebas de la aplicación siguen en verde,
 *   · y a partir de ese momento NINGÚN hermano que ya tuviera cuenta puede
 *     volver a entrar, porque se le busca por un nombre de cuenta que no es el
 *     suyo.
 *
 * El que lo descubre es él, y lo que ve es «DNI o contraseña incorrectos». Por
 * eso esto se vigila aquí y no se deja a la memoria de nadie.
 *
 * ============================================================================
 * Y LUEGO, QUE EL DOCUMENTO SIGA SIENDO VERDAD
 * ============================================================================
 *
 * `docs/LA-MUDANZA.md` es un guion para seguir a ciegas una tarde, tocando
 * cuentas de verdad, con la web en producción. Un guion así no puede envejecer
 * en silencio: si dice «pon estas tres variables» y el código pasa a leer una
 * cuarta, la mudanza sale con la web a medias y nadie sabe por qué.
 *
 * Igual que `hojaderutasincera.prueba.mjs`, esto no mide la prosa: EMPAREJA
 * cada afirmación con un hecho del código. Y va en los dos sentidos, que es lo
 * que lo hace útil: el día que alguien arregle la copia de seguridad añadiendo
 * tablas a `TABLAS_COPIA`, esta guarda salta — no porque el arreglo esté mal,
 * sino para que la lista del documento se actualice en el mismo momento.
 */
/*
 * UN CEPO AL ESCRIBIR ESTAS COMPROBACIONES, que costó dos rojos falsos: la
 * prosa del documento va CORTADA EN LÍNEAS de ochenta caracteres, así que una
 * frase de varias palabras lleva un salto de línea en medio donde menos se
 * espera («las fotos\nrotas»). Buscar `/fotos rotas/` no encuentra nada y
 * parece que el documento no lo dice. En cualquier frase de más de una palabra
 * va `\s+` y no un espacio.
 */
import { fuente } from './fuentes.mjs'
import { readFile } from 'node:fs/promises'

/** El dominio de las cuentas, sacado de donde esté escrito. */
function dominioDeAcceso(texto) {
  const m = texto.match(/@acceso\.[a-z0-9.-]+/)
  return m ? m[0] : null
}

export default async function ({ caso }) {
  const doc = await fuente('docs/LA-MUDANZA.md')

  /* ------------------------------------------------------------------------
   * 1. EL NOMBRE DE LAS CUENTAS, IGUAL EN LOS DOS LADOS
   * ------------------------------------------------------------------------ */
  const ts = await fuente('src/lib/accesos.ts')
  const sqlCuenta = await fuente('supabase/cuenta-por-hermandad.sql')
  const enTs = dominioDeAcceso(ts)
  const enSql = dominioDeAcceso(sqlCuenta)

  caso('la aplicación nombra las cuentas con un dominio de acceso', true, enTs !== null)
  caso('y el SQL también', true, enSql !== null)
  // La que de verdad importa: si estas dos dejan de coincidir, nadie entra.
  caso('y dicen EXACTAMENTE lo mismo', enTs, enSql)

  // Y que el documento avise de que no se toca. Si la cadena cambiara de forma
  // adrede algún día, esto seguiría pidiendo que el documento lo explique.
  caso('el documento dice que esa cadena no se cambia nunca', true,
    /no se puede tocar nunca|NO cambia/i.test(doc))
  caso('y la nombra, para que se pueda buscar', true, doc.includes(enTs ?? '@acceso.'))

  /* ------------------------------------------------------------------------
   * 2. LAS VARIABLES DE ENTORNO QUE PIDE EL DOCUMENTO
   *
   * Son las que hay que teclear a mano en Vercel, y no están en el
   * repositorio: si el documento se queda corto, la web despliega y falla.
   * ------------------------------------------------------------------------ */
  const OBLIGATORIAS = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_DOMINIO_APP']
  for (const v of OBLIGATORIAS) {
    caso(`el documento manda poner ${v}`, true, doc.includes(v))
  }

  /*
   * Y QUE NO HAGAN FALTA MÁS. El documento dice que con esas tres basta porque
   * lo que se sirve desde el servidor (`api/`) usa las del navegador si no
   * encuentra las suyas. Eso es una afirmación sobre el código, así que se
   * comprueba: cada variable que `api/` lea sin prefijo tiene que tener al lado
   * su alternativa con `VITE_`.
   */
  const api = (await Promise.all(
    ['api/w.ts', 'api/seo.ts'].map((f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8')),
  )).join('\n')
  const leeSinPrefijo = [...new Set([...api.matchAll(/process\.env\.([A-Z_]+)/g)]
    .map((m) => m[1]).filter((n) => !n.startsWith('VITE_')))]
  for (const v of leeSinPrefijo) {
    /*
     * El respaldo está escrito con `??` (medido en `api/w.ts` y `api/seo.ts`),
     * pero se admite también `||`: lo que importa es que haya respaldo, no con
     * qué operador. Pedir solo `??` haría saltar esta guarda por un cambio de
     * estilo que no rompe nada.
     */
    caso(`api/ usa ${v} pero cae en VITE_${v} si no está`, true,
      new RegExp(`process\\.env\\.${v}\\s*(\\?\\?|\\|\\|)\\s*process\\.env\\.VITE_${v}`).test(api))
  }

  /*
   * LA QUE NO SE PONE. `VITE_MODO_LOCAL` encendida en producción deja a la
   * secretaría trabajando contra el censo de ejemplo sin avisar. El documento
   * lo dice; que siga existiendo la variable, o la advertencia sobra.
   */
  const cliente = await fuente('src/lib/supabase.ts')
  const hayModoLocal = /VITE_MODO_LOCAL/.test(cliente)
  caso('el modo local sigue existiendo en el código', true, hayModoLocal)
  if (hayModoLocal) {
    caso('y el documento avisa de no ponerlo en Vercel', true,
      /VITE_MODO_LOCAL`[^\n]*no\s+se\s+pone/.test(doc))
  }

  /* ------------------------------------------------------------------------
   * 3. LOS NÚMEROS DE LA COMPROBACIÓN
   * ------------------------------------------------------------------------ */
  const instalador = await fuente('supabase/TODO-EN-UNO.sql')
  const tablas = new Set([...instalador.matchAll(/create table if not exists ([a-z_]+)/g)].map((m) => m[1]))
  caso('el documento da el número de tablas que crea el instalador', true,
    doc.includes(String(tablas.size)))

  const version = JSON.parse(await fuente('supabase/VERSION.json')).version
  caso('y la versión del esquema que hay hoy', true,
    new RegExp(`\\b${version}\\b`).test(doc))

  const tareas = new Set([...(await fuente('supabase/tareas-programadas.sql'))
    .matchAll(/'(gobergo-[a-z-]+)'/g)].map((m) => m[1]))
  caso('y las tareas programadas que se quedan activas', 5, tareas.size)
  caso('el documento dice ese número de tareas', true, /cinco tareas|\| 5 \|/.test(doc))

  /*
   * EL AVISO DE LAS FUNCIONES, QUE ES EL QUE SE GANÓ A PULSO. Una instalación
   * nueva tiene MENOS funciones que un proyecto que ha crecido por setenta y
   * cuatro actualizaciones, porque `ACTUALIZAR.sql` deja atrás funciones que el
   * instalador de hoy ya no crea. El documento avisa de que no se compare ese
   * número — y puede avisar porque la comprobación corta pide un MÍNIMO y no un
   * número exacto. Si alguien la cambiara a un número exacto, el consejo del
   * documento pasaría a ser falso.
   */
  const corta = await fuente('supabase/COMPROBACION-CORTA.sql')
  const trozoFunciones = corta.slice(corta.indexOf('funciones'))
  caso('la comprobación corta pide un mínimo de funciones, no un número exacto', true,
    />=\s*\d+/.test(trozoFunciones.slice(0, 300)))
  caso('y el documento avisa de no comparar las funciones con el proyecto viejo', true,
    /No compares el número de funciones/i.test(doc))

  /* ------------------------------------------------------------------------
   * 4. LO QUE EL DOCUMENTO MANDA PEGAR, QUE EXISTA
   * ------------------------------------------------------------------------ */
  for (const f of [
    'supabase/TODO-EN-UNO.sql', 'supabase/tareas-programadas.sql',
    'supabase/COMPROBACION-CORTA.sql', 'supabase/soporte.sql',
    'docs/PLANTILLAS-CORREO.md',
  ]) {
    caso(`el documento nombra ${f} y el fichero está`, true,
      doc.includes(f.replace('supabase/', '').replace('docs/', '')) && (await fuente(f)) !== '')
  }

  /* ------------------------------------------------------------------------
   * 5. LO QUE LA COPIA DE SEGURIDAD NO SE LLEVA
   *
   * El documento lista las tablas con datos de la hermandad que quedan FUERA
   * de `TABLAS_COPIA`. Esa lista es lo que decide si una mudanza con datos
   * dentro se puede hacer con el botón de «Descargar copia» o no, así que
   * tiene que estar al día en los dos sentidos.
   * ------------------------------------------------------------------------ */
  const backup = await fuente('src/lib/backup.ts')
  const bloque = backup.match(/export const TABLAS_COPIA = \[([\s\S]*?)\] as const/)
  caso('TABLAS_COPIA sigue siendo una lista que se puede leer', true, bloque !== null)
  const enLaCopia = new Set([...(bloque?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1]))

  caso('el documento dice cuántas tablas lleva la copia', true,
    doc.includes(`${enLaCopia.size} tablas`))

  /*
   * LAS QUE EL DOCUMENTO DA POR FUERA. Si una entra en la copia, el documento
   * se queda viejo y hay que tacharla de la lista: eso es lo que salta aquí.
   */
  const DICE_QUE_FUERA = [
    'esquema_gobergo', 'novedades', 'hermandades', 'soporte_cuentas',
    'soporte_sesion', 'intentos_acceso', 'recuperaciones_hermano',
    'errores_cliente', 'visitas_web', 'titulares', 'suscripciones',
    'registro_actividad',
  ]
  for (const t of DICE_QUE_FUERA) {
    caso(`${t}: el documento la nombra`, true, doc.includes(t))
    caso(`${t}: existe en el esquema`, true, tablas.has(t))
    caso(`${t}: sigue FUERA de la copia`, false, enLaCopia.has(t))
  }

  /*
   * Y LAS FOTOS DE LA WEB. La copia se lleva los adjuntos del archivo
   * documental (cubo `documentos`, por `filestore`), pero no el cubo
   * `imagenes`, que es de otro módulo. Si algún día `backup.ts` empezara a
   * leerlo, el aviso del documento habría que quitarlo.
   */
  caso('la copia lee los adjuntos de filestore', true, /from '\.\/filestore'/.test(backup))
  caso('y NO el almacén de imágenes de la web', false, /almacenImagenes/.test(backup))
  caso('el documento avisa de que las fotos de la web no viajan', true,
    /cubo\s*`?imagenes`?/.test(doc) && /fotos\s+rotas/i.test(doc))

  /* Las contraseñas: la copia no toca `auth.users` y el documento lo dice. */
  caso('la copia no toca auth.users', false, /auth\.users|auth\.admin/.test(backup))
  caso('y el documento lo advierte', true, /auth\.users/.test(doc))
}
