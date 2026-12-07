# Tercera ronda de interfaz — las siete cosas, por fases

Lo que me pediste el 5 de diciembre, apuntado entero y partido en seis fases.
Cada fase se cierra sola: se mide, se hace, se rompen sus guardas con
`scripts/romper.sh`, se pasa la suite entera y se hace un commit. Si paras a
mitad, lo cerrado está cerrado.

---

## Fase 1 · Las dos bandas que ocupan demasiado

**Lo que dijiste:** «esto es demasiado enorme, botón pequeño aquí» (la banda de
*Primeros pasos* en Inicio) y «en el menú de web, lo de cosas por hacer igual
que el de inicio, más pequeño, ocupa mucho» (la barra del 44 %).

**Lo que hay, medido:**

| | escritorio | móvil |
|---|---|---|
| `.cms-progreso` (Web pública) | 44 px | **107 px** |
| `.guia--plegada` (Inicio) | ~70 px | dos líneas |
| `.guia` sin plegar (Inicio) | **768 px** | más |

Los 107 px del móvil son el texto largo partiéndose en tres renglones. Y los
768 px de la guía sin plegar son la pantalla entera: quien entra por primera
vez no ve ni una cifra de su hermandad.

**Lo que voy a hacer:** una sola franja compacta, la misma en los dos sitios —
barra fina, texto de una línea que se recorta si no cabe, y el botón de acción
pequeño. En Inicio, además, la guía nace plegada cuando ya hay cosas hechas:
abierta de par en par solo tiene sentido el primer día.

---

## Fase 2 · El orden de Papeletas, que no ordena nada

**Lo que dijiste:** «no tiene sentido filtrar por antigüedad o número ya que el
número es la antigüedad».

**Tienes razón, y es exacto:** `numero` es el puesto en el escalafón y el
escalafón se lleva por antigüedad, así que las dos opciones del desplegable dan
la misma lista. En tus datos se ve: los cinco primeros ponen «1 años · 2026».

**Lo que voy a hacer:** quitar el desplegable y ordenar siempre por número.

**El matiz, para que conste:** no son el mismo dato *siempre*. `antiguedad` es
el año de alta y `numero` el puesto; quien no tiene número —un hermano civil, o
uno de baja— se va al final en los dos casos, que es lo que ya hacía. Donde se
separan es en una hermandad que renumera mal, y ahí la lista por número sigue
siendo la buena: es la que se usa para repartir el cortejo.

---

## Fase 3 · La ficha del hermano, coherente con lo nuevo

**Lo que dijiste:** «lo del hermano, ya que hemos cambiado la interfaz,
cámbialo para que sea coherente».

**Lo que hay:** el panel lateral abre con una tarjeta verde a sangre, seis
pastillas apiladas y los apartados debajo sin jerarquía. Es del diseño de
antes: el resto del panel ya va con cifras sin caja y separadores finos.

**Lo que voy a hacer:** la misma gramática que el resto — cabecera sobria,
las pastillas que de verdad dicen algo distinto, y los apartados con el
tratamiento nuevo.

---

## Fase 4 · Gráficas y recuadro de cristal en Inicio

**Lo que dijiste:** «aquí pon gráficas también y recuadro liquid glass».

**Lo que hay:** cuatro cifras, cuatro botones y tres listas. Ni una gráfica.

**Lo que voy a hacer:** las gráficas que contestan a algo que se pregunta de
verdad —cómo va entrando el dinero de las cuotas mes a mes, y en qué estado
están las papeletas— reusando `GraficasTienda.tsx`, que ya es SVG a mano, con
los colores comprobados para daltonismo y su tabla de números al lado. Meter
una librería de gráficas añadiría cien kilobytes al paquete que se baja quien
abre esto en el móvil de la casa de hermandad.

Y el recuadro de cristal: el proyecto ya tiene `--glass-surface` y
`backdrop-filter`; es darle el tratamiento al bloque de las gráficas.

---

## Fase 5 · Gráficas en Campañas y proyectos

**Lo que dijiste:** «añade en campaña y proyecto gráficas».

**Lo que hay:** una barra de progreso y el total. Nada que diga si la campaña
va rápida o parada.

**Lo que voy a hacer:** cómo ha ido entrando el dinero en el tiempo, que es lo
que dice si hay que empujar, y el reparto entre campañas cuando hay varias.

---

## Fase 6 · La representación visual del cortejo

**Lo que dijiste:** «en cortejo haz una pequeña representación de cómo
quedarían, para que sea visual y se actualice según se creen cortejos».

**Lo que hay:** tarjetas de tramo con una barra y unos avatares. No se ve la
forma del cortejo.

**Lo que voy a hacer:** un esquema del desfile, de arriba abajo, en el orden
real: la cruz de guía, cada tramo con su aforo y lo que lleva cubierto, y el
paso al final de cada cuerpo. Dibujado a partir de los tramos y las
asignaciones, así que se actualiza solo según se crean.

---

## Fase 7 · De-encajar `.assign-box` en toda la aplicación

**De dónde sale:** no lo pediste tú de entrada; salió midiendo la fase 3. Al
quitar la tarjeta de color de la cabecera, dentro de la ficha del hermano
quedan **siete losas beige rellenas** —«Corregir la ficha», etiquetas, cobro,
administración— con las secciones de al lado ya sin marco. La mezcla es lo que
canta.

**Por qué no entró en la fase 3:** `.assign-box` está en **47 ficheros**.
De-encajarla toca toda la aplicación y merece su propia pasada medida, no
colarla al final de otra fase.

**El cuidado que hay que tener, y por qué no es un `background: none` y ya:**
estas cajas son **grupos de formulario**. Quitarles el marco sin más pierde el
agrupado —se deja de ver dónde empieza y acaba cada bloque de campos— y además
los campos de dentro van rellenos de `--bg-raised` sobre un fondo hundido: si
se quita el fondo de la caja, los campos pasan a ser del mismo color que lo que
tienen detrás y se quedan en un borde fino. O sea que hay que darle la vuelta:
la caja se queda sin relleno y el relleno se lo llevan los campos.

**Lo que voy a hacer:** el cambio, y después medir una por una las pantallas
que más la usan —la ficha del hermano, Papeletas, Cuotas, Cortejo,
Configuración y el área del hermano— para ver que ningún formulario se queda
sin agrupar y que ningún campo desaparece sobre su fondo.

---

## Lo que NO entra en esta ronda

- `/entrar` sigue en granate oscuro mientras la portada ya está en claro. Lo
  señalaste y sigue pendiente.
- Informes: medido, no está sobrecargado.

---

## Fase 8 · `/app/web`, la pantalla más larga

Medida antes de tocar nada: **4.613 px** a 1440. No estaba llena de cajas —de
eso ya se la vació en la primera ronda— sino de tres cosas que ocupaban sitio
todo el rato para algo que se hace una vez.

| Lo que ocupaba | Antes | Ahora |
| --- | --- | --- |
| La lista de secciones (17 filas) | 1.802 px | 906 px |
| El elegidor de estilo (8 miniaturas) | 1.011 px | 45 px plegado |
| La banda de avisos, abierta sola | 467 px | 201 px |

**A · El campo de renombrar, cuando se pide.** Estaba ABIERTO en las diecisiete
filas a la vez: cada fila medía 100 px en vez de 47 por un campo que una
hermandad usa dos o tres veces en su vida, y dejaba diecisiete cajas de texto
vacías seguidas en el recorrido del tabulador. Ahora lo abre un lápiz por fila,
y se queda abierto solo en las que YA tienen nombre a medida —si está puesto hay
que verlo, no esconderlo—. Comprobado en el navegador: al escribir un nombre esa
fila pierde su lápiz y al recargar el campo sigue abierto con su valor.

De paso, una fila se partía en dos renglones: «Donativos y colaboración» mide
229 px escrito y en una lista de 385 ya no cabían las flechas, que se iban solas
abajo. Era `flex: 1 1 auto` en el nombre —entra en la línea midiendo lo que mide
escrito— en vez de `1 1 0`. Y se parte en dos renglones en vez de cortarse con
puntos suspensivos: un «Donativos y co…» no distingue una sección de otra, que
es justo para lo que se lee esta lista.

**B · El elegidor de estilo, plegado en cuanto hay web publicada.** Las ocho
miniaturas se quedan: elegir un estilo por su nombre escrito no es elegir. Lo
que cambia es cuándo se ven. `publicada` es la frontera entre montar la web y
escribir en ella; sin publicar sigue abierto, que es cuando hace falta, y
plegado dice qué estilo hay puesto.

**C · La banda, abierta sola, enseña lo que la abrió.** Se abre por sí misma
cuando hay algo grave —bien— y entonces escribía la lista COMPLETA: dos cosas
graves y siete detalles. Ahora lista las graves y una línea para ver el resto.
Quien la abre a mano los ve todos: si has pulsado para mirar, quieres mirarlo
todo. La cuenta entera («2 cosas importantes y 6 detalles») se sigue leyendo en
la barra sin abrir nada.

Ninguna de las tres esconde nada: es la diferencia entre acortar y quitar.

### La pantalla entera

| | Antes | Ahora | |
| --- | --- | --- | --- |
| 1440, sin publicar | 4.613 px | 3.416 px | −26 % |
| 1440, publicada | 4.546 px | **2.488 px** | −45 % |
| 390, sin publicar | 7.113 px | 5.400 px | −24 % |
| 390, publicada | 7.033 px | **3.752 px** | −47 % |

Guardia: `pruebas/webmascorta.prueba.mjs`, 21 comprobaciones. Rota a mano cuatro
veces con `scripts/romper.sh` —el campo abierto en las 17 filas, el elegidor
siempre abierto, la banda listándolo todo, el nombre con base automática— y
salta en las cuatro.
