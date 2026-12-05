# La mudanza: dejar la base, el dominio, GitHub y Vercel en una sola cuenta

Hoy Gobergo vive repartido: el repositorio en una cuenta, Vercel en otra, el
proyecto de Supabase en otra y el dominio donde se compró. Funciona, pero cada
cosa se administra en un sitio distinto, y el día que haya que tocar algo con
prisa —en Semana Santa— eso se paga.

Este documento es el orden exacto para juntarlo todo, qué se queda atrás si no
se copia a mano, y la única cadena de texto que **no se puede tocar nunca**.

---

## Lo primero, porque decide todo lo demás: hazlo AHORA

La mudanza de hoy y la de dentro de tres meses no se parecen en nada.

**Hoy** la base de datos solo tiene la hermandad de prueba. O sea que no hay
nada que mover: se crea un proyecto nuevo, se le pega `TODO-EN-UNO.sql` y queda
exactamente igual que el de ahora. Media tarde, y si algo sale mal no se ha
perdido nada porque no había nada.

**Con una hermandad de verdad dentro** la cosa cambia de categoría, y no por el
tamaño de los datos: por lo que NO viaja con ellos. Está medido más abajo, en
«Si algún día la mudanza es con una hermandad dentro», y el resumen es que las
contraseñas de todos los hermanos no se pueden copiar de un proyecto a otro con
las herramientas de la aplicación. Se puede hacer, pero ya no es media tarde.

**Así que el momento es este.** Es la razón por la que merece la pena pararse a
hacerlo antes de lanzar, en vez de dejarlo para después.

---

## Paso 0 — El correo que va a ser el dueño de todo

Antes de crear una sola cuenta hay que decidir con qué dirección se crean. Esa
dirección es **la llave maestra**: con ella se recupera la contraseña de
Supabase, de Vercel, de GitHub y del dominio. Quien tenga ese buzón lo tiene
todo, y quien lo pierda lo pierde todo.

### La regla, que es una sola

**Que sea una dirección de tu propio dominio** —`admin@gobergo.com`— y no una
dirección de un proveedor cualquiera.

El motivo no es la imagen. Es que una dirección de Gmail, de iCloud o de
Hotmail es un buzón **prestado**: si esa cuenta se bloquea, por lo que sea y
sin aviso, se queda fuera de alcance la recuperación de contraseña de la base
de datos donde están los hermanos de todas las hermandades. Una dirección de
tu dominio no te la puede quitar el proveedor de correo: si mañana no te gusta
el proveedor, te llevas la dirección a otro y las cuentas no se enteran.

Y **de rol, no con tu nombre**: `admin@gobergo.com` o `tecnico@gobergo.com`,
no `jose@gobergo.com`. El día que haya alguien más, o el día que te pase algo,
una dirección de rol se pasa y una personal hay que desmontarla entera.

### Dónde darla de alta, si no quiere ser Google

El dominio ya lo tienes, así que lo único que hace falta es un proveedor que te
dé buzones **en tu dominio**. Los que tienen sentido aquí, por orden de lo que
yo recomendaría:

1. **El sitio donde compraste el dominio.** Míralo antes que nada: casi todos
   los registradores venden buzones en el dominio por muy poco, y es una
   factura menos y un sitio menos. Si es Infomaniak, además, al registrar o
   trasladar el dominio incluyen una dirección sin coste aparte.
2. **mailbox.org** (alemán) o **Proton Mail** (suizo). Son los dos de
   privacidad, servidores en Europa, y los dos admiten dominio propio en sus
   planes de pago. Para ti tiene un sentido extra: las hermandades te van a
   escribir con datos de sus hermanos dentro del correo, y tener ese buzón en
   Europa encaja con lo que firma el contrato de encargo. Proton cifra de punta
   a punta, con una pega práctica que conviene saber: eso impide buscar dentro
   del texto de los mensajes.
3. **Zoho Mail** es la opción más barata y tiene plan gratuito con dominio
   propio, con límites (número de buzones, y el gratuito suele ser solo por
   web, sin aplicación de móvil). Si quieres gastar cero, es esta — pero
   mírale la letra pequeña y elige centro de datos europeo (`zoho.eu`) al
   darte de alta, porque luego no se cambia.

No te doy precios: los he buscado y las comparativas de este año se
contradicen entre ellas, así que el precio bueno es el de la página del
proveedor el día que lo mires.

### Tres cosas que se olvidan y cuestan mucho

**1. El correo, antes de tocar los DNS.** Monta el buzón y comprueba que recibe
y envía ANTES de empezar el paso 4. El correo del dominio va por registros
`MX`, que son distintos de los que apunta Vercel, pero estás a punto de ponerte
a cambiar registros de `gobergo.com`: si te equivocas en uno y el buzón se
queda sin recibir, lo que no te llega es justo el correo de recuperación de las
cuentas que estás mudando.

**2. Una segunda dirección de rescate, que no dependa de `gobergo.com`.**
En cada cuenta (Supabase, Vercel, GitHub) pon un correo alternativo que esté
en otro dominio y en otro proveedor. Tu dirección de siempre sirve. Es
exactamente para el caso del punto anterior.

**3. No entres a Supabase y a Vercel «con GitHub».** Las dos te lo van a
ofrecer en la pantalla de alta, y es un clic menos. Pero deja las tres cuentas
colgando de una sola: si la de GitHub se bloquea, pierdes a la vez el código,
el despliegue y la base de datos. Dalas de alta con correo y contraseña, cada
una por su lado.

Y en las tres: activa la verificación en dos pasos y **guarda los códigos de
recuperación** donde no sea el móvil. Son la única salida si pierdes el
teléfono.

---

## El orden, y por qué es ese y no otro

Cada pieza apunta a la anterior:

    el dominio  →  apunta a Vercel
    Vercel      →  lee el código de GitHub
    el código   →  apunta a Supabase (por variables de entorno, puestas en Vercel)

Si se empieza por el dominio, se le hace apuntar a un Vercel que vas a
abandonar. Si se empieza por el final de la cadena, cada paso se apoya en algo
que ya está en su sitio.

Y hay una consecuencia que importa más que el orden: **mientras no se toque el
dominio, no se cae nada.** Lo viejo sigue sirviendo `gobergo.com` tal cual,
mientras lo nuevo se monta y se prueba en su propia dirección de Vercel. El
dominio se mueve el último, cuando lo nuevo ya funciona. No hay ningún momento
en que la web esté caída.

---

## Paso 1 — El proyecto de Supabase nuevo

Todavía no afecta a nada: el proyecto viejo sigue funcionando y la web sigue
hablando con él.

1. En la cuenta buena, **New project**. Elige región de Europa (Fráncfort o
   París): los datos son de hermanos, y es lo que dice el contrato de encargo.
2. Guarda la contraseña de la base de datos donde la guardes todo. Supabase no
   la vuelve a enseñar.
3. **SQL Editor** → pega `supabase/TODO-EN-UNO.sql` entero y ejecútalo. Eso crea
   las 51 tablas, las políticas de acceso, las funciones y los tres cubos de
   archivos (`documentos`, `imagenes`, `copias`). No hace falta nada más: los
   cubos los crea el propio SQL.
4. **Database → Extensions** → enciende `pg_cron`. Después pega
   `supabase/tareas-programadas.sql`: deja las cinco tareas automáticas. (Están
   medidas: ese fichero no lleva ninguna clave ni ninguna dirección dentro, así
   que se recrean idénticas sin tocar nada.)
5. **Authentication → Emails → Templates** → pega las cuatro plantillas de
   `docs/PLANTILLAS-CORREO.md`. **Esto no viaja con el código.** Vive solo
   dentro del proyecto de Supabase, y un proyecto nuevo viene con las de
   fábrica, en inglés y firmadas por Supabase.
6. **Authentication → URL Configuration** → `Site URL` y `Redirect URLs`
   apuntando a `https://gobergo.com`. Si se queda lo de fábrica, los enlaces de
   «recuperar contraseña» y de confirmación llevan a otro sitio y no entra
   nadie.
7. Tu cuenta de soporte: `supabase/soporte.sql` lleva la instrucción comentada
   al final, con tu correo. Es a mano, y se olvida.

Y al acabar, para no fiarte de que salió bien: pega
`supabase/COMPROBACION-CORTA.sql`. Son seis cuentas en una pantalla, cada una
con su «bien» o su «MAL», y lo que tiene que salir en una instalación nueva es
esto (medido aquí sobre el instalador de hoy):

| Qué | Lo que sale | La comprobación exige |
|---|---|---|
| versión del esquema | 75 | exactamente 75 |
| tablas de la hermandad | 51 | ≥ 40 |
| tablas sin RLS | 0 | exactamente 0 |
| funciones | 95, y unas pocas más tras el punto 4 | ≥ 55 |
| cubos de archivos | 3 | 3 |
| tareas programadas | 5 | exactamente 5 |

**No compares el número de funciones con el del proyecto viejo, y esto es
importante porque asusta.** El proyecto de ahora no se instaló de golpe: ha
crecido por 74 actualizaciones, y `ACTUALIZAR.sql` va dejando atrás funciones
que la instalación de hoy ya no crea. Así que el proyecto viejo dice **97** y
uno nuevo dice **95**, y las dos cosas están bien. Por eso la comprobación pide
«≥ 55» y no un número exacto: lo que vigila es que no falte la mitad, no que
coincidan. Las que sí tienen que coincidir exactamente son la versión, las
tablas sin RLS, los cubos y las tareas.

---

## Paso 2 — GitHub

**Settings → General → Transfer ownership.** Se lleva el historial, las ramas y
las acciones; no hay que copiar nada a mano.

Lo único que hay que mirar después: en **Actions**, que el flujo de pruebas
(`.github/workflows/pruebas.yml`) siga en verde. Una cuenta nueva a veces viene
con las acciones desactivadas, y entonces las pruebas dejan de correr **sin que
nada avise** — que es la peor manera de perder una red de seguridad.

---

## Paso 3 — Vercel, en la cuenta nueva

No transfieras el proyecto viejo: haz uno nuevo. Es igual de rápido, y permite
tenerlo funcionando y probado antes de tocar el dominio.

1. **Add New → Project** → importa el repositorio ya transferido.
2. Las variables de entorno. **Esto es lo que más se olvida, porque no está en
   el código**: las variables viven solo en el panel de Vercel, así que no
   viajan con el repositorio. Hacen falta **tres** (medido: lo que se sirve
   desde el servidor, `api/w.ts` y `api/seo.ts`, usa estas mismas si no
   encuentra las suyas sin el prefijo, así que no hay que duplicarlas):

   | Variable | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | la del proyecto **nuevo** |
   | `VITE_SUPABASE_ANON_KEY` | la `anon public` del proyecto **nuevo** |
   | `VITE_DOMINIO_APP` | `gobergo.com` |

   De Supabase solo va la clave **anon public**. La `service_role` no se pone
   aquí ni en ningún sitio del navegador: se salta todas las protecciones de
   una vez. `npm run prelanzamiento` lo comprueba.

   `VITE_MODO_LOCAL` **no se pone.** Encendida, si Supabase no responde la
   aplicación sigue con los datos del navegador sin decirlo, y la secretaría
   pasaría la tarde dando altas contra un censo de mentira.

   Las ocho `VITE_STRIPE_PRECIO_*` solo cuando haya cobro. Mientras estén
   vacías, la pantalla de suscripción activa la cuenta sin cobrar y lo dice.

3. Deja que despliegue y **pruébalo en la dirección que te dé Vercel**
   (`algo.vercel.app`), sin tocar el dominio todavía. Cuatro cosas, que son las
   que se rompen:
   - entrar con una cuenta de junta;
   - `…vercel.app/w/<slug-de-la-hermandad-de-prueba>` → tiene que verse su web;
   - `…vercel.app/sitemap.xml` → tiene que devolver XML, no un error;
   - imprimir una papeleta → una sola hoja A4.

---

## Paso 4 — El dominio, el último

Cuando los cuatro puntos de arriba estén bien:

1. En el Vercel **viejo**: Settings → Domains → quita `gobergo.com` y
   `www.gobergo.com`. Hasta que no se quite de ahí, el nuevo no lo acepta.
2. En el Vercel **nuevo**: añade los dos, `gobergo.com` y `www.gobergo.com`.
   Los dos siempre: media España escribe el `www` y la otra media no.
3. Vercel te enseña los registros DNS exactos. **Cópialos de ahí, no de
   memoria**: esos valores cambian, y un registro mal copiado son tres días de
   «no me funciona».
4. Ponlos donde esté comprado el dominio. Si además quieres el dominio en la
   misma cuenta, el traspaso de registrador es aparte y tarda días — y no hace
   falta para esto: con cambiar los DNS ya apunta al Vercel nuevo. El traspaso
   del dominio se puede dejar para otro día sin que nada dependa de él.

Date una hora de margen: los DNS tardan en propagarse y durante un rato unos
verán lo nuevo y otros lo viejo. Por eso el proyecto viejo de Supabase todavía
no se toca.

---

## Paso 5 — Tirar lo viejo, y no antes

Cuando `gobergo.com` lleve un día entero sirviendo desde el Vercel nuevo:
borra el proyecto viejo de Vercel y **después** el proyecto viejo de Supabase.

En ese orden. Si se borra primero la base, el Vercel viejo —que puede seguir
contestando a quien tenga el DNS antiguo en caché— empieza a dar errores en vez
de servir una web vieja pero entera.

---

## La única cadena que no se puede tocar nunca

    @acceso.gobergo.com

Está en dos sitios, y **tienen que decir exactamente lo mismo**:

- `src/lib/accesos.ts`, en `correoDeAcceso()`
- `supabase/cuenta-por-hermandad.sql`, en `correo_de_acceso()`

Una la escribe al crear la cuenta de un hermano y la otra la lee al iniciar
sesión. No es un dominio de verdad y no recibe correo nunca: es solo el nombre
interno de la cuenta, porque Supabase identifica las cuentas por correo y el
correo tiene que ser único en todo el sistema. Se hizo así para que una persona
pueda ser hermano de dos hermandades, que en Andalucía es lo normal.

**Si el dominio de Gobergo cambiara algún día, esta cadena NO cambia.**
Cambiarla no rompe nada visible, no da ningún error y las pruebas siguen en
verde: simplemente, a partir de ese momento ningún hermano que ya tenga cuenta
puede volver a entrar, porque se le busca por un nombre de cuenta que no es el
suyo. Y el que lo descubre es él.

---

## Si algún día la mudanza es con una hermandad dentro

Entonces el botón de «Descargar copia» **no sirve** para mudarse, y conviene
saber por qué antes de necesitarlo. Medido hoy sobre el código:

**1. Las contraseñas no viajan.** Las cuentas viven en `auth.users`, que es de
Supabase y no de la aplicación. La copia no las toca (ni puede: son resúmenes
cifrados). En un proyecto nuevo, cada hermano y cada miembro de la junta
tendría que volver a darse contraseña.

**2. La copia lleva 39 tablas de las 51.** Lo era de 20 hasta hoy, y eso sí
era un problema: la lista se escribió cuando el esquema tenía veinte tablas y
desde entonces entraron la tienda, los proyectos, los certificados, los
mandatos SEPA y los pagos con tarjeta sin que ninguna se añadiera. Ya están
todas las que son datos de la hermandad.

Las doce que quedan fuera, quedan fuera a propósito:

> `esquema_gobergo` y `novedades` no son de ninguna hermandad (sello de versión
> y tablón común) · `hermandades` es la fila de la propia hermandad, que la crea
> el alta · `soporte_cuentas` y `soporte_sesion` son del soporte ·
> `intentos_acceso` y `recuperaciones_hermano` **no tienen ninguna política de
> acceso**, así que leerlas fallaría y la copia automática se niega a subir una
> copia con fallos — la hermandad se quedaría sin copia, cada semana y en
> silencio · `errores_cliente` y `visitas_web` son registros técnicos ·
> `titulares` y `suscripciones` son de quién es la cuenta y qué tiene pagado, y
> restaurar una copia de hace un mes no puede cambiar el titular ni reactivar
> una suscripción caducada · `registro_actividad` es el caso bonito: debería
> entrar, pero lo que se copia tiene que vaciarse al restaurar, y la función que
> vacía escribe ahí su propia anotación de «he vaciado la hermandad» antes de
> borrar nada. Vaciarla sería borrar la caja negra del destrozo justo después de
> escribirla.

**Y cuatro de las 39 entran en la copia pero no vuelven a entrar solas.**
`mandatos_sepa` y `solicitudes_papeleta` solo las puede crear el propio hermano;
`pagos_tarjeta` y `suscriptores_web` solo las escribe el servidor. Están en el
archivo —que es lo que importa, porque son firmas y consentimientos— pero
volcarlas necesita ayuda del soporte. La restauración lo dice con esas
palabras, no con un error de la base.

**3. Las fotos de la web pública tampoco viajan.** La copia se lleva los
adjuntos del archivo documental (cubo `documentos`), pero no el cubo
`imagenes`, que es donde viven los escudos y las fotos de la web. Las
direcciones de esas fotos sí van en la copia, dentro de `web_publica`. O sea
que al restaurar en otro proyecto la web se ve entera **con todas las fotos
rotas**, y nada avisa.

**El camino bueno, entonces, no es la copia de la aplicación**: es un volcado
completo de la base (`pg_dump`, que se lleva también `auth.users` y por tanto
las contraseñas) más una copia de los cubos de archivos. Y antes de eso, mirar
en el panel si Supabase deja **traspasar el proyecto** de una organización a
otra, que es lo que lo convierte en un trámite de dos clics en vez de en una
operación. Mira eso primero: si se puede traspasar, todo el paso 1 de este
documento se cae.

---

## Al terminar

    npm run prelanzamiento

Y en el SQL Editor del proyecto nuevo, `supabase/COMPROBACION-CORTA.sql`, para
comparar con la tabla de números del paso 1.

Lo que queda pendiente de la tarde de Supabase sigue pendiente después de la
mudanza, y ahora toca hacerlo en el proyecto nuevo: las copias automáticas
(plan de pago) y borrar la hermandad de prueba.
