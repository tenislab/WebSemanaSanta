/**
 * LA OPERACIÓN MÁS DESTRUCTIVA DE LA APLICACIÓN.
 *
 * Restaurar una copia borra el censo entero de una hermandad para volver a
 * meterlo. Lo que se comprueba aquí no es que funcione —eso hace falta una base
 * de datos— sino que las CERRADURAS estén puestas y que las dos listas de
 * tablas no se separen.
 *
 * ----------------------------------------------------------------------------
 * POR QUÉ LAS DOS LISTAS SON EL PELIGRO
 * ----------------------------------------------------------------------------
 *
 * Hay dos listas de tablas escritas por separado: la que se COPIA
 * (`TABLAS_COPIA`, en `src/lib/backup.ts`) y la que se VACÍA (dentro de
 * `vaciar_hermandad_para_restaurar`, en SQL). Si se separan:
 *
 *   · Una tabla que se copia y NO se vacía se queda con las filas viejas
 *     MEZCLADAS con las de la copia. Sin ningún error: un censo con hermanos
 *     duplicados que nadie sabe de dónde salen.
 *   · Una que se vacía y NO se copia se pierde entera, en silencio.
 *
 * Las dos se rompen añadiendo una tabla nueva y tocando solo un fichero, que es
 * lo que va a pasar. Por eso esto está aquí.
 */
import { antesQue } from './fuentes.mjs'
// `sql` se importa con otro nombre: en esta prueba `sql` ya es el TEXTO de
// `restaurar-copia.sql`, y la importación lo tapaba.
import { PUERTO, hayPostgres, sql as preguntar, baseLimpia } from './postgres.mjs'
export default async function ({ cargar, caso }) {
  const { readFile } = await import('node:fs/promises')
  const sql = await readFile('supabase/restaurar-copia.sql', 'utf8')
  const backup = await readFile('src/lib/backup.ts', 'utf8')

  // --- LAS DOS LISTAS ---
  const listaDeLaCopia = (backup.match(/export const TABLAS_COPIA = \[([\s\S]*?)\] as const/) ?? [])[1] ?? ''
  const listaDelVaciado = (sql.match(/tablas text\[\] := array\[([\s\S]*?)\];/) ?? [])[1] ?? ''
  const nombres = (texto) => [...texto.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort()

  const copiadas = nombres(listaDeLaCopia)
  const vaciadas = nombres(listaDelVaciado)

  caso('hay tablas que copiar (si no, esta prueba no vigila nada)', true, copiadas.length >= 15)
  caso('todo lo que se copia se vacía', [], copiadas.filter((t) => !vaciadas.includes(t)))
  caso('y todo lo que se vacía se copia', [], vaciadas.filter((t) => !copiadas.includes(t)))

  /*
   * --- EL ORDEN DE LA LISTA, QUE ES PARTE DE LA LISTA ---
   *
   * `restaurar.ts` INSERTA en el orden de `TABLAS_COPIA` y el SQL de arriba
   * BORRA en el orden inverso. Las dos cosas piden lo mismo: que una tabla vaya
   * DESPUÉS de aquellas de las que cuelga. Una línea de venta antes que su
   * venta no entra — la clave ajena la rechaza— y la restauración se queda sin
   * la tienda, diciéndolo tabla a tabla pero ya con las tablas vacías.
   *
   * Y esto hay que medirlo CONTRA EL CATÁLOGO DE POSTGRES, no leyendo el SQL:
   * se probó sacar las claves ajenas del texto de `TODO-EN-UNO.sql` y se
   * perdían 16 de las 77, porque muchas se añaden con `alter table` en una
   * forma que la expresión regular no veía. Un guardia que ve el 79 % de lo
   * que vigila da una tranquilidad falsa.
   *
   * Solo cuentan las claves ajenas entre tablas que estén LAS DOS en la lista:
   * casi todas apuntan además a `hermandades`, que no se copia, y esa no
   * condiciona ningún orden.
   */
  if (!(await hayPostgres())) {
    caso(`sin Postgres en el puerto ${PUERTO}: el orden de la lista no se ha comprobado`, true, true)
  } else {
    await baseLimpia()
    await preguntar(await readFile('supabase/TODO-EN-UNO.sql', 'utf8'))
    const salida = await preguntar(
      "select r.relname || '>' || cl.relname"
      + ' from pg_constraint c'
      + ' join pg_class r on r.oid = c.conrelid'
      + ' join pg_class cl on cl.oid = c.confrelid'
      + " where c.contype = 'f' and r.relname <> cl.relname"
      + " and r.relnamespace = 'public'::regnamespace"
      + " and cl.relnamespace = 'public'::regnamespace",
    )
    const enOrden = [...(listaDeLaCopia.matchAll(/'([a-z_]+)'/g))].map((m) => m[1])
    const sitio = new Map(enOrden.map((t, i) => [t, i]))
    const alReves = salida.trim().split('\n').map((l) => l.trim()).filter((l) => l.includes('>'))
      .map((l) => l.split('>'))
      .filter(([hijo, padre]) => sitio.has(hijo) && sitio.has(padre))
      .filter(([hijo, padre]) => sitio.get(hijo) < sitio.get(padre))
      .map(([hijo, padre]) => `${hijo} va antes que ${padre}, del que cuelga`)

    caso('hay claves ajenas entre tablas de la lista (si no, esto no vigila nada)', true,
      salida.trim().split('\n').map((l) => l.trim()).filter((l) => l.includes('>'))
        .map((l) => l.split('>')).filter(([h, pa]) => sitio.has(h) && sitio.has(pa)).length >= 5)
    caso('cada tabla va después de aquellas de las que cuelga', [], alReves)

    /*
     * --- Y QUE CADA TABLA DE LA LISTA SE PUEDA LEER Y ACOTAR ---
     *
     * Dos requisitos, y los dos tienen una consecuencia desagradable si
     * fallan:
     *
     *   · `hermandad_id`. El bucle del SQL hace
     *     `delete from %I where hermandad_id = $1` y SE SALTA la tabla que no
     *     la tenga. O sea: se copiaría y no se vaciaría, y al restaurar las
     *     filas viejas se mezclarían con las de la copia chocando por la clave.
     *     (El SQL se la salta por prudencia, para no reventar con una base
     *     atrasada; eso hace que el problema sea silencioso, no que no exista.)
     *
     *   · UNA POLÍTICA QUE DEJE LEER. Es el caso grave. Si una tabla de la
     *     lista no tiene política de lectura, `crearCopia` apunta el error en
     *     `fallos`, y `copiaAutomatica` se NIEGA a subir una copia con fallos.
     *     Resultado: la hermandad se queda SIN NINGUNA COPIA, cada semana y
     *     sin que nada avise. Medido: `intentos_acceso` y
     *     `recuperaciones_hermano` están así hoy, y por eso no entran.
     */
    const sinHermandadId = []
    const sinLectura = []
    for (const tabla of enOrden) {
      const tiene = (await preguntar(
        'select count(*) from information_schema.columns'
        + ` where table_schema = 'public' and table_name = '${tabla}'`
        + " and column_name = 'hermandad_id'",
      )).trim()
      if (tiene !== '1') sinHermandadId.push(tabla)
      const lee = (await preguntar(
        `select count(*) from pg_policies where tablename = '${tabla}'`
        + " and permissive = 'PERMISSIVE' and cmd in ('SELECT', 'ALL')",
      )).trim()
      if (lee === '0') sinLectura.push(tabla)
    }
    caso('todas las tablas de la copia se pueden acotar por hermandad', [], sinHermandadId)
    caso('y todas tienen alguna política que deje leerlas', [], sinLectura)
  }

  // --- LAS CUATRO CERRADURAS ---
  /* 1. Solo el titular. Ni el tesorero, ni el secretario, ni un hermano. */
  caso('solo el titular puede', true, /from titulares x\s*\n\s*where x\.auth_user_id = auth\.uid\(\)/.test(sql))
  /* 2. Hay que decir a quién: una llamada suelta no puede alcanzar nada. */
  caso('hay que confirmar a qué hermandad', true, /confirmacion is distinct from mia/.test(sql))
  /* 3. Y aunque el argumento viniera mal, el borrado va acotado igualmente. */
  caso('cada borrado va acotado a la hermandad', true,
    /delete from %I where hermandad_id = \$1/.test(sql))
  /* 4. La caja negra: se escribe ANTES de borrar, y en una tabla que no se vacía. */
  caso('queda escrito en el registro', true, /insert into registro_actividad/.test(sql))
  caso('y antes de borrar nada', true,
    antesQue(sql, 'insert into registro_actividad', 'delete from %I'))
  caso('en una tabla que la restauración no se lleva por delante', false,
    vaciadas.includes('registro_actividad'))

  /*
   * `security invoker` Y NO `definer`. Es una decisión, no un descuido: así RLS
   * sigue aplicándose sobre quien llama, y quedan DOS cerraduras independientes
   * entre este `delete` y el censo de las demás hermandades. Con `definer` se
   * saltaría RLS y quedaría una sola.
   */
  caso('no se salta las políticas de la base', true,
    /vaciar_hermandad_para_restaurar[\s\S]{0,400}security invoker/.test(sql))

  // --- EL LADO DEL NAVEGADOR ---
  const r = await readFile('src/lib/restaurar.ts', 'utf8')
  /*
   * UNA COPIA CON FALLOS NO SE VUELCA NUNCA. `crearCopia` apunta en `fallos` lo
   * que no pudo traer; volcarla borraría el censo entero para meter una parte.
   * Es el escenario que convierte la red de seguridad en la causa de la pérdida.
   */
  caso('una copia incompleta no se vuelca', true, /copia\.fallos \?\? \[\]\)\.length > 0/.test(r))
  // Una copia hecha sin base de datos no trae tablas: no hay nada que volcar.
  caso('ni una copia sin tablas', true, /!tablas \|\| Object\.keys\(tablas\)\.length === 0/.test(r))
  /*
   * SE QUITA `hermandad_id` DE CADA FILA. El destino lo decide la base a partir
   * de quién está pidiendo, no el contenido de un archivo abierto de un disco
   * duro. Además, así una copia se puede volcar aunque la hermandad haya
   * rehecho su proyecto y su identificador sea otro.
   */
  caso('el archivo no decide en qué hermandad se escribe', true, /delete copia\.hermandad_id/.test(r))

  // --- Y LA PANTALLA GUARDA ANTES LO QUE HAY ---
  /*
   * ESTE ES EL PASO QUE NO SE PUEDE SALTAR. Restaurar es justo el momento en
   * que alguien puede haberse equivocado de archivo; sin esto no habría marcha
   * atrás de la marcha atrás.
   */
  const conf = await (await import('./fuentes.mjs')).fuenteDeLosAjustes()
  caso('antes de volcar se descarga lo que hay ahora', true,
    /antes-de-restaurar-\$\{marca\}\.json/.test(conf))
  caso('y se descarga ANTES de volcar', true,
    antesQue(conf, 'antes-de-restaurar', 'volcarCopiaEnLaBase(obj)'))

  // Y el botón ya no está apagado con base de datos conectada, que era lo honesto antes y ya no.
  const b = await cargar('src/lib/restaurar.ts')
  caso('sin base de datos no se vuelca nada', false, b.sePuedeVolcarEnLaBase())


  /*
   * ==========================================================================
   * QUE SE COMPRUEBE ANTES DE VACIAR, NO DESPUÉS
   * ==========================================================================
   *
   * El orden es: vaciar y luego llenar. Si las filas no encajan —una columna
   * que la copia trae y esta base todavía no tiene— eso se descubría DESPUÉS de
   * haber vaciado: las tablas vacías, los `insert` rechazados uno a uno, y la
   * hermandad con menos datos que antes de «restaurar».
   *
   * Y es EL caso, no uno raro: la base la actualiza cada hermandad a mano, así
   * que «aplicación nueva, base vieja» es el estado normal durante semanas.
   */
  const restaurar = await readFile('src/lib/restaurar.ts', 'utf8')

  caso('se comprueba si la copia encaja', true, /export async function loQueNoEncaja/.test(restaurar))
  /*
   * Y VA ANTES DEL VACIADO. Es lo único que importa de toda esta comprobación:
   * hecha después no serviría absolutamente de nada.
   */
  const posComprobar = restaurar.indexOf('const noEncaja = await loQueNoEncaja(copia)')
  const posVaciar = restaurar.indexOf("rpc('vaciar_hermandad_para_restaurar'")
  caso('la comprobación existe en el volcado', true, posComprobar > 0)
  caso('y va ANTES de vaciar', true, posComprobar < posVaciar)

  // Y se dice qué falta y qué hacer, no «error al restaurar».
  caso('se dice que no se ha tocado nada', true, /NO se ha tocado nada/.test(restaurar))
  caso('y qué hacer para arreglarlo', true, /ACTUALIZAR\.sql/.test(restaurar))
  caso('nombrando las columnas que faltan', true, /noEncaja\.slice\(0, 6\)/.test(restaurar))

  /*
   * SE MANDAN LOS NOMBRES, NO EL ARCHIVO. Mandar la copia entera para que el
   * servidor la probara sería mandar megas por la red — y es justamente por eso
   * por lo que esto no puede ser atómico de entrada.
   */
  caso('se mandan solo los nombres de las columnas', true, /Object\.keys\(primera/.test(restaurar))
  caso('y de una fila por tabla, no de todas', true, /const primera = \(filas as unknown\[\]\)\[0\]/.test(restaurar))
  /*
   * Y `hermandad_id` NO CUENTA: se quita antes de insertar (`filaLimpia`), así
   * que avisar de él sería avisar de algo que no se manda nunca. Un aviso falso
   * en la pantalla más delicada de la aplicación enseña a saltárselos todos.
   */
  caso('hermandad_id no cuenta, porque no se manda', true, /c !== 'hermandad_id'/.test(restaurar))

  /*
   * SI NO SE PUEDE PREGUNTAR, SE DEJA PASAR — y esto cuesta pensarlo.
   *
   * La comprobación existe para evitar una pérdida de datos, así que lo
   * instintivo es bloquear ante la duda. Pero una base que aún no tiene ESTA
   * función es exactamente una base atrasada: bloquear dejaría sin restaurar
   * justo a quien más lo necesita, y sin ninguna otra manera de hacerlo.
   *
   * Lo que protege en ese caso es el paso 1, la copia de resguardo, que no es
   * opcional. Esto es un cinturón de más, no el único.
   */
  caso('si no se puede preguntar, no se bloquea', true,
    /if \(error \|\| !Array\.isArray\(data\)\) return \[\]/.test(restaurar))
}
