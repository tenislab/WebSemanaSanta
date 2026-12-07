# El nuevo apartado de Hermanos

Plan a partir de la propuesta de interfaz. Cada punto dice QUÉ HAY HOY, medido
en el navegador, y qué pide el mockup. Lo que el mockup quita, se mueve; no se
borra ninguna función.

## Lo que ya coincide y no se toca

La barra de navegación flotante de abajo (misma forma, mismo pastillazo
burdeos suave en lo seleccionado), los avatares con iniciales, la columna de
casillas, las seis columnas (N.º, Hermano, Tramo, Estado, Cuota, Antigüedad) y
el botón «+ Nuevo hermano» en burdeos. La paleta de comandos ya tiene acciones
además de navegación («Dar de alta un hermano», «Crear un evento»).

## Fase 1 · La cabecera de la pantalla

| Hoy | Mockup |
| --- | --- |
| Antetítulo «HERMANOS» + «Censo de la hermandad» + un lede de dos renglones que dice «datos de ejemplo mientras conectamos la base de datos» | «Hermanos» + un solo renglón: «Censo general de tu hermandad.» |
| Dos botones: «Exportar ▾» y «+ Nuevo hermano» | Uno: «+ Nuevo hermano» |

«Exportar» no se pierde: baja al icono de descarga de la cabecera de la tabla,
donde lo pone el mockup. La cuenta de hermanos tampoco: baja al pie de la
tarjeta. 130 px de cabecera → unos 90.

## Fase 2 · Las cifras, en una sola tarjeta

Hoy son cuatro celdas sueltas sobre el fondo de la página, con la etiqueta
ARRIBA en versalitas, el número, y un tercer renglón de color («Censo
completo», «De pleno derecho», «Por regularizar»), más una barra burdeos a la
izquierda de la primera.

El mockup: UNA tarjeta blanca redondeada con cuatro celdas separadas por
líneas finas, número grande y etiqueta pequeña DEBAJO. Sin tercer renglón y
sin barra.

Lo que no se puede perder: **las cuatro cifras son botones de filtro**
(`stat-tile--accion`, con `aria-pressed`). Siguen siéndolo, con el mismo
estado activo; lo que cambia es cómo se pintan.

## Fase 3 · La barra de herramientas, dentro de la tarjeta

Hoy, fuera de la tarjeta y sobre el fondo: un buscador de 990 px de ancho, el
chip «Baja», el chip «Cumplen en diciembre (3)», el chip «Sesgar» y un
desplegable «Todas las etiquetas».

El mockup la mete DENTRO de la tarjeta, como su cabecera, en un solo renglón:
«Todos los hermanos · 35» a la izquierda; a la derecha un buscador compacto,
un botón «Filtros» y el icono de descarga.

Los cuatro filtros de hoy se van dentro de «Filtros», que dice cuántos hay
puestos. Ninguno desaparece: un filtro que no se puede volver a encontrar es
un filtro que se queda puesto para siempre sin que nadie sepa por qué.

## Fase 4 · Las filas, más ligeras

| Hoy | Mockup |
| --- | --- |
| Nombre + correo en un segundo renglón | Solo el nombre |
| Flechas de ordenar en cuatro cabeceras | Sin flechas |
| Estado y cuota en pastilla de color rellena | Punto de color + texto normal |
| Un icono de ojo al final | Un menú «···» |
| Fila de 97 px | Fila de unos 60 |

El ojo abre la ficha; el «···» tiene que seguir abriéndola, y es donde caben
las demás acciones de una fila.

## Fase 5 · El pie de la tarjeta

«35 hermanos registrados» a la izquierda y el paginador «‹ 1 2 3 ›» a la
derecha, dentro de la tarjeta. Hoy la cuenta está arriba en el lede y el
paginador solo sale por encima de cien.

## Fase 6 · La barra de arriba, flotante

Esto es la capa común: **cambia en las veinte pantallas**, no solo en
Hermanos. Hoy va pegada al borde y a todo lo ancho, con el escudo, el nombre
de la hermandad, «Panel de gestión», y tres botones de texto ancho («Contar un
fallo», la luna, «Cerrar sesión»).

El mockup: una tarjeta flotante despegada de los bordes, con el logotipo
GOBERGO, un selector «Mi hermandad ⌄», el buscador, una campana y un avatar
redondo con iniciales.

Lo que se gana: la campana es por fin una puerta a `/app/notificaciones`, que
hoy no tiene ninguna en la barra. Lo que se mueve: «Mi área de hermano»,
«Contar un fallo», el tema y «Cerrar sesión» pasan al menú del avatar, que es
donde los busca todo el mundo.

## Fase 7 · La paleta

«Buscar en Gobergo…» de marcador de posición y «Emitir papeleta» entre las
acciones. Lo demás ya está.

## Lo que hay que decir

Las fases 2 a 5 dejan Hermanos distinto de Papeletas, Cuotas, Personal y las
demás pantallas con tabla. Se hace primero aquí, que es lo pedido, y después
se lleva igual a las otras; mientras tanto la aplicación va a dos caras.
