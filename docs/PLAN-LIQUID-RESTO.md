# Papeletas, la web y Comunicados, con la interfaz nueva

Plan a partir de los tres mockups. Como en el de Hermanos: cada punto dice QUÉ
HAY HOY, medido en el navegador, y qué pide el dibujo. Lo que el dibujo quita,
se mueve; no se borra ninguna función.

Orden: primero lo que reutiliza lo ya hecho en Hermanos (barato y seguro),
después lo nuevo de verdad (el panel lateral), al final la web.

---

## A · La capa común: la miga de pan en la barra

Los tres mockups enseñan lo mismo arriba a la izquierda:
`GOBERGO │ Secretaría / Papeletas de sitio`.

Hoy la barra pone el nombre de la hermandad. Las dos cosas caben y las dos
hacen falta, pero no en el mismo hueco: el nombre de la hermandad dice EN QUÉ
CASA estás y la miga dice EN QUÉ PANTALLA. La miga es la que falta: con la
navegación abajo y «Más» escondiendo media aplicación, hay pantallas a las que
se llega sin saber de qué grupo son.

Cambia en las veinte pantallas.

## B · Papeletas

| | Hoy | Mockup |
| --- | --- | --- |
| Cifras | Cuatro celdas sueltas sobre el fondo, etiqueta arriba en versalitas | Una tarjeta, con un ICONO por cifra y la etiqueta debajo |
| Tabla | Suelta sobre el fondo, sin cabecera ni pie | En tarjeta, con cabecera y pie |
| Estado | Pastilla rellena | Punto de color + texto normal |
| Botones | «Más ▾» y «Imprimir papeletas» | «Ajustes de campaña» e «Imprimir papeletas», los dos con icono |
| Filtros | Buscador + seis pastillas en fila | Igual, más «Más filtros» para las que no quepan |
| Fila | Ojo al final | Galón `>` y la fila elegida resaltada |

Lo que ya coincide y no se toca: el buscador y las pastillas de filtro en una
fila sobre el fondo, el avatar con iniciales y el subtítulo «N.º 45 · Activo»
debajo del nombre.

### B.1 · Los iconos de las cifras

Es lo único de los tres mockups que no existe en ninguna parte de la
aplicación: un cuadradito redondeado teñido con el color del estado y un
dibujo dentro. Cuatro iconos nuevos (papeleta, monedas, visto, aviso).

Hay que decidir si se lleva también a Hermanos y al resto. Se hace aquí
primero y se mira.

## C · El panel lateral de la papeleta

Es la pieza grande, y la única que no es «la misma cara en otra pantalla».

Hoy, al pulsar una fila se abre una ficha. El mockup la saca a un panel fijo a
la derecha, con la lista a la izquierda, que es otra forma de trabajar: se va
bajando por la lista y el panel cambia, sin abrir y cerrar.

Dentro del panel: el hermano y su estado, tres pestañas (Papeleta, Cobros,
Datos), el formato de papeleta (Móvil con QR / Física sin QR / Las dos), una
miniatura de la papeleta, los datos del sitio, el cobro con su forma de pago y
«Registrar pago», y «Anular papeleta» abajo.

**Antes de montarlo hay que mirar qué tiene hoy la ficha**, porque el mockup
puede estar pidiendo cosas que ya existen con otro nombre y otras que no
existen. Eso se mide, no se supone.

## D · Comunicados, en la línea de los demás

Hoy: cabecera de 106 px, cifras sueltas (79), barra de herramientas (41),
tabla suelta (969) y luego tres cajas más (`redes-panel` ×2 y una
`settings-card`), 2.553 px en total.

Lo mismo que Hermanos: cifras en tarjeta, tabla en tarjeta con cabecera y pie,
pastillas llanas.

## E · La web pública (`/app/web`)

El mockup no cambia la idea —raíl a la izquierda, editor en medio, vista
previa a la derecha— sino las proporciones y los remates:

1. **El raíl estrena cabecera**: el nombre de la hermandad y «Panel de
   gestión» encima de «Buscar sección…». Hoy el raíl empieza directamente por
   el buscador.
2. **El editor es más ancho.** Hoy son `13rem · 27rem · 1fr`: en una ventana de
   1.440 el editor se queda en 432 px y la vista previa en 600 y pico. En el
   mockup el editor manda y la previa es un teléfono. Hay que repartir de
   nuevo, y medir qué le hace eso a las ocho miniaturas de estilo.
3. **Las pestañas de dispositivo llevan su palabra**: «Móvil», «Tablet»,
   «Ordenador». Hoy son tres iconos sin texto.
4. **Los botones de arriba llevan icono**: «Copiar enlace» y «Ver mi web».
5. El teléfono de la previa sale con marco de móvil de verdad. Hoy ya hay
   marco; hay que comparar cuánto se parece.

Esto es lo que ha pedido despacio y bien, así que va al final: cuando lo de
antes esté cerrado y medido, y con sus propias fotos antes y después.

---

## F · Tesorería (y lo mismo en Inventario)

Llegó un cuarto mockup. Lo que enseña, y que no estaba en los otros tres:

1. **Seis cifras con su cuadradito de icono** en una sola tarjeta. Confirma
   que los iconos de B.1 son el patrón y no un adorno de Papeletas.
2. **Un subtítulo con datos, no con prosa**: «19 movimientos · Ejercicio
   2026 ⌄», con el ejercicio como desplegable.
3. **Las pastillas de filtro llevan icono** (↗ Ingresos, ↘ Gastos, ⚖ Por
   conciliar, ✓ Conciliados) y «Más filtros» se va al extremo derecho.
4. **El pie de la tabla trae un selector de cuántas filas por página** («10
   por página ⌄») junto al paginador. Eso no existe hoy en ninguna pantalla:
   `POR_PAGINA` es 100 y es fijo.
5. Dos botones por fila (ver y conciliar), no uno.

El mensaje decía «inventario así» con este dibujo, que es el de Tesorería.
Se hacen las dos en la misma línea; si lo que querías era solo Inventario,
dímelo y dejo Tesorería como está.

---

# El sistema completo (diez mockups)

Con los diez dibujos delante ya no son pantallas sueltas: es un lenguaje. Lo
que se repite en todos, y que hay que construir UNA vez:

1. **La miga de pan** en la barra. Hecho.
2. **La cabecera de pantalla**: antetítulo en versalitas doradas, título en
   serif grande, un subtítulo CON DATOS y no con prosa («19 movimientos ·
   Ejercicio 2026 ⌄», «6 informes · Calculados en vivo»), y los botones de
   acción arriba a la derecha **con icono**.
3. **La fila de cifras**: un icono en cuadradito teñido, y etiqueta / número /
   pie debajo.
4. **Las pastillas de filtro CON ICONO**, y «Más filtros» al extremo derecho.
5. **Las pestañas en pastilla**, también con icono: Informes/Documentos,
   Campañas/Proyectos, Recibos/Por hermano, Vender/Artículos/Reservas…
6. **La tabla en tarjeta** con cabecera y pie, y en el pie un selector de
   filas por página.
7. **El panel de detalle a la derecha**, con la lista a la izquierda:
   Informes, Campañas, Tienda, Eventos y Papeletas lo usan.
8. **El vacío con cara**: icono, titular, una frase que explica POR QUÉ está
   vacío y un botón que lo arregla (se ve en Cuotas).

## Una diferencia entre los dibujos que hay que resolver

La fila de cifras viene de DOS maneras:

  · En Hermanos y Papeletas —los dos primeros dibujos— es **una tarjeta** con
    líneas finas entre las celdas.
  · En los ocho de después —Informes, Tesorería, Cuotas, Cortejo, Eventos,
    Personal, Tienda— son **tarjetas sueltas con hueco entre ellas**, cada
    una con su icono.

Son ocho contra dos, y los ocho son los últimos, así que se toma la segunda
como la buena y se lleva TAMBIÉN a Hermanos y a Papeletas: un lenguaje, no
dos. Si lo que querías era lo contrario, es un cambio de una clase.

## Las pantallas, una a una

| Pantalla | Lo que pide, además de lo común |
| --- | --- |
| **Informes** | Dos pestañas (Informes / Documentos del ejercicio), lista o rejilla, y panel derecho con las opciones de exportación (año, formato Excel/PDF/Imprimir, descargar) |
| **Tesorería** | Seis cifras, filtros con icono, columna de importe con signo y color, dos botones por fila (ver y conciliar), y selector de filas por página |
| **Campañas y proyectos** | Dos pestañas, ficha de la campaña elegida a la IZQUIERDA y lista a la derecha, con barra de progreso por fila |
| **Cuotas y recibos** | Banda de aviso con acción, cuatro cifras, «Cobrar a un hermano» plegable, dos pestañas, filtros con icono y un VACÍO CON CARA |
| **Tienda** | Tres cifras arriba a la derecha del título, cinco pestañas, rejilla de artículos con foto y contador, y la cesta como panel derecho |
| **Cortejo** | Cuatro cifras, filtros, interruptor de «modo día de salida», el esquema del cortejo (ya hecho) y las tarjetas de tramo |
| **Personal y permisos** | Tres cifras, dos tarjetas con cabecera de icono, y la tabla de permisos con los módulos en columnas con su icono |
| **Eventos y tareas** | Tres cifras, calendario a la izquierda con pestañas Mes/Semana/Agenda, y dos paneles a la derecha |
| **Papeletas** | El panel lateral (pendiente) |
| **Web pública** | Lo de la sección E |

Se hace por capas: primero las piezas comunes (2 a 6), que se construyen una
vez y se notan en todas; después los paneles de detalle, que son trabajo de
pantalla; al final la web, despacio.

## Ajustes de la hermandad (mockup 11)

El raíl de la izquierda con sus grupos en versalitas (LA HERMANDAD / CÓMO
TRABAJÁIS / MANTENIMIENTO) ya está. Lo que añade el dibujo:

1. **Cada tarjeta estrena cabecera con icono**: un cuadradito teñido y el
   título al lado («Escudo o logotipo», «Colores de la hermandad», «Datos
   fiscales y legales»). Esto sale también en Personal, Campañas, Eventos,
   Tienda y Cuotas: es pieza común, no de esta pantalla.
2. **Los botones llevan icono**: «Subir imagen», «Quitar».
3. **Los campos de contacto llevan icono dentro**: sobre para el correo,
   teléfono, enlace para la web.
4. **Los colores, con su muestra grande** al lado del campo y un cuentagotas.

## Y al final, la revisión

Cuando esté todo, un repaso de las interfaces buscando fallos: el barrido de
28 pantallas × 4 temas ya corre en cada commit, pero hay que mirarlas una a
una además, que es como han salido los fallos de verdad de esta ronda (el
avatar invisible, la fila partida de «Donativos», la pastilla rellena de las
filas en baja).

## Archivo documental (mockup 13)

«Actas, reglas y expedientes». Lo que añade sobre lo común:

1. **Un icono grande y redondo a la izquierda del título de pantalla.** Es lo
   primero de los trece dibujos que pone icono en la CABECERA DE PANTALLA, no
   en una tarjeta. Si se adopta, va a las veintiocho.
2. **Un raíl a la derecha** con dos paneles: «Próximos vencimientos» y
   «Documentos recientes», con su enlace al archivo entero. Es el mismo patrón
   de panel lateral de Informes, Campañas, Tienda y Eventos, así que entra con
   esos (punto 5).
3. En la fila: icono de documento, el tipo en pastilla, el acceso en pastilla
   llana, quién lo archivó con su iconito, y menú «···».
4. «Subir PDF» con icono, al extremo derecho de los filtros.

## Mockups 34 a 37: la cabecera de pantalla con icono

Área del hermano, Comunicados, Tesorería e Inventario. Los cuatro —y el de
Archivo— traen lo mismo arriba a la izquierda: **un cuadradito grande y
teñido con el dibujo de la pantalla**, y a su derecha el antetítulo en
versalitas doradas, el título en serif y una frase de qué es esto.

Son CINCO dibujos de trece con la misma pieza, así que es común y va a las
veintiocho pantallas, no a cuatro.

Lo demás que traen, y que ya está en marcha o apuntado:

  · Las cifras en tarjetas con icono (hecho).
  · Los filtros con icono (punto 4, en marcha).
  · La tabla en tarjeta (punto 1, pendiente).
  · Dos botones de cabecera con icono, uno de línea y otro burdeos.

Lo nuevo de cada uno:

  · **TESORERÍA** — ocho cifras en dos filas, la del saldo RELLENA en
    burdeos (es la que manda), y un panel de gráfica «Evolución del saldo»
    al lado de las cifras. En la tabla, un iconito por celda de categoría y
    de cuenta.
  · **INVENTARIO** — el icono de pantalla en redondo en vez de cuadrado.
  · **COMUNICADOS** — filtros por canal con su dibujo (email, SMS,
    WhatsApp, push, redes) y un iconito de canal por fila.
  · **ÁREA DEL HERMANO** — pestañas con subrayado en vez de pastilla, el
    carné de hermano en tarjeta oscura, y raíl derecho con calendario y
    papeletas.
