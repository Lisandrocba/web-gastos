# Layout base

> Estado: implementada
> HUs: LIS-14 (layout base responsive con tema claro y oscuro), LIS-110 (íconos del menú y del
> encabezado, ver [íconos](iconos.md))

## Objetivo

Darle a la web una estructura visual común (menú, encabezado y contenido) que usan todas las
pantallas privadas, y una estructura aparte para las pantallas públicas (inicio de sesión y, con
LIS-22, registro). Funciona en escritorio, tablet y celular, en tema claro y en oscuro, siguiendo
el tema del sistema operativo.

Completa la [base del front](base-del-front.md), que dejaba el layout para esta HU.

## Reglas de negocio

### Tamaños de pantalla

| Tamaño     | Ancho de la ventana | Menú                                                            |
| ---------- | ------------------- | --------------------------------------------------------------- |
| Escritorio | 1024 px o más       | Menú lateral siempre visible, a la izquierda (260 px de ancho)  |
| Tablet     | De 600 px a 1023 px | Menú lateral oculto. Se abre con el botón "Menú" del encabezado |
| Celular    | Menos de 600 px     | Igual que tablet, con márgenes más chicos                       |

- El corte de 600 px es el mismo que usa millo-ui para pasar sus modales a la versión mobile.
- En ningún tamaño hay scroll horizontal: el contenido se adapta al ancho disponible.

### Tema

- Toda la app (layout privado, layout público, página no encontrada y notificaciones de error)
  sigue el tema del sistema operativo, como en la base del front: claro u oscuro según la
  preferencia del sistema, y cambia sola si el sistema cambia.
- No hay forma de elegir el tema a mano ni se guarda nada en el navegador (ver "Desvío respecto
  de la HU" y "Fuera de alcance").
- Los dos layouts se leen bien en tema claro y en oscuro.

### Tipografía

- El texto de la web que no es de un componente de millo-ui (por ejemplo, el link "Volver al
  inicio" de la página no encontrada) usa **Roboto**, la fuente de texto de los design tokens.
  Los componentes de millo-ui siguen con su fuente (Inter).

### Menú

- El menú principal muestra, en esta HU, una sola sección, **General**, con el ítem **Inicio**,
  que lleva a `/`. Cada HU que agregue una pantalla suma su ítem. La sección del espacio ("Mi
  hogar" / "Mi empresa") llega con el selector de espacios.
- Cada ítem lleva su ícono a la izquierda del texto ("Inicio": una casa), que toma el color del
  ítem y no se anuncia (LIS-110, ver [íconos](iconos.md)).
- Cada ítem es un **link** a su pantalla: se puede abrir en otra pestaña, con el clic del medio o
  con "copiar dirección", y los lectores de pantalla lo anuncian como link.
- El ítem de la pantalla actual se ve resaltado y se anuncia como la página actual. Solo ese
  (por ejemplo, "Inicio" no queda marcado en otras pantallas).
- Navegar desde el menú no recarga el documento.

### Lugares reservados

- **Selector de espacios:** al pie del menú (como en el diseño), deshabilitado, con el texto
  "Elegí una opción". Se vuelve funcional con la HU de espacios.
- **Notificaciones:** botón con el ícono de una campana en el encabezado, deshabilitado.
- Buscador, avatar y "Nuevo movimiento" (que están en el diseño) no se muestran todavía.

### Qué pantallas usan cada layout

| Layout  | Rutas                                                               |
| ------- | ------------------------------------------------------------------- |
| Privado | `/`                                                                 |
| Público | `/login`                                                            |
| Ninguno | Página no encontrada (cualquier ruta inexistente), como hasta ahora |

### Permisos

No aplica: todavía no hay sesión, espacios ni roles en la web. El layout privado se ve sin haber
iniciado sesión hasta que exista el login (LIS-22) y la protección de rutas privadas. Las acciones
reservadas están deshabilitadas para todas las personas.

## Desvío respecto de la HU

- El criterio de Linear **"El tema elegido se mantiene al recargar"** queda **fuera de esta HU**.
  A pedido del usuario (2026-12-28), el tema lo define el sistema operativo y no hay selector; el
  selector (y recordar la elección) se suma en otra HU.
- El alcance "Cambio entre tema claro y oscuro con los tokens de millo-ui" se cumple solo
  siguiendo al sistema: la app se ve en claro y en oscuro con los tokens de millo-ui, pero la
  persona no lo elige.

## Pantallas

### Layout privado (ruta `/`)

Escritorio (1024 px o más), como el board "Inicio · Hogar" de Penpot:

- **Menú lateral**, a la izquierda, de alto completo, con borde a la derecha:
  - Arriba, la marca "Web Gastos" (no es un título de la página).
  - El menú principal, cuyo nombre accesible es "Menú principal":
    - Encabezado de sección "General", que se ve en mayúsculas ("GENERAL"), chico y en gris.
    - Ítem "Inicio", link a `/`, con el ícono de una casa. En `/` se ve activo: fondo celeste
      claro, texto en el color primario y una barra vertical a la izquierda.
  - Al pie, empujado hacia abajo, el selector de espacios deshabilitado, con nombre accesible
    "Espacio" y el texto "Elegí una opción".
- **Encabezado**, arriba del contenido, de 64 px de alto y con borde abajo:
  - El nombre de la sección actual, sin el espacio: "Inicio". En una ruta que no está en el
    menú no se muestra ningún nombre.
  - A la derecha, el botón "Notificaciones" (solo ícono de campana), deshabilitado.
- **Contenido**: la pantalla (hoy, la página de inicio de la base del front, sin cambios), con
  fondo gris claro para que las tarjetas blancas se distingan, y 24 px de margen interno.

Tablet (600 px a 1023 px):

- El menú lateral no se ve. El encabezado suma, a la izquierda, el botón "Menú" (solo el ícono de
  menú, sin texto visible).
- Al tocar "Menú" se abre el menú, que ocupa toda la pantalla, con el título "Menú", el mismo
  contenido que el menú lateral (marca, menú principal y selector de espacios) y un botón
  "Cerrar".
- El menú se cierra:
  - al tocar "Cerrar";
  - al apretar Escape;
  - al tocar un ítem del menú, que además navega a su pantalla.
- Mientras está abierto, el foco del teclado queda dentro del menú. Al cerrarlo, vuelve al botón
  "Menú".

Celular (menos de 600 px): igual que tablet, con 16 px de margen interno en el encabezado y en el
contenido.

Estados: el layout no pide datos a la API, así que no tiene estados de cargando, vacío ni error
propios. Cada pantalla resuelve los suyos dentro del contenido. Las notificaciones de error de la
base del front siguen apareciendo abajo al centro, por encima del layout.

### Layout público (ruta `/login`)

Escritorio (1024 px o más), como los boards "Iniciar sesión" y "Crear cuenta" de Penpot:

- **Panel de marca**, a la izquierda, con fondo celeste claro:
  - Arriba, "Web Gastos" en el color primario.
  - En el medio, el titular "Los gastos de tu hogar, claros y en un solo lugar." y la bajada
    "Cargá tus movimientos, armá presupuestos y compartí el espacio con quienes viven con vos.".
  - Dos tarjetas de ejemplo: "Dinero disponible" con `$ 412.350,00` y "Gastos" con
    `$ 412.350,00`. Los montos llevan centavos, como todos los de la web (el diseño los muestra
    sin centavos).
  - Al pie, "© <año actual> Web Gastos" (hoy, "© 2026 Web Gastos").
  - Ninguno de estos textos es el título principal de la página: el título es el de la pantalla
    (hoy, "Iniciar sesión").
- **Área de contenido**, a la derecha, con fondo blanco: la pantalla, centrada y con un ancho
  máximo de 400 px.
- Sin menú ni encabezado.

Tablet y celular (menos de 1024 px): el panel de marca no se ve. Arriba del contenido se ve "Web
Gastos", y el contenido ocupa el ancho disponible (hasta 400 px) con 16 px de margen a los lados.

La pantalla `/login` sigue mostrando su lugar reservado ("Iniciar sesión" y "La pantalla para
iniciar sesión todavía está en construcción.", ver base del front) dentro del área de contenido.
LIS-22 la reemplaza por el formulario real.

### Accesibilidad (los dos layouts)

- Regiones: el menú principal es una región de navegación llamada "Menú principal", el
  encabezado del layout privado es el encabezado de la página y el contenido de la pantalla está
  en la región principal (una sola por página).
- Los ítems del menú son links; el de la pantalla actual se anuncia como página actual.
- Los botones que son solo un ícono tienen nombre accesible: "Notificaciones" y "Menú". El
  "Cerrar" del menú también.
- Todo lo que se puede usar se alcanza con Tab, en el orden en que se ve, y tiene el foco visible
  de millo-ui.

## Criterios de aceptación

Layout privado:

- [x] (LIS-14) Dada la ruta `/`, cuando se abre la web, entonces se ven una región de navegación
      "Menú principal", un encabezado de página y una región principal que contiene el título
      "Web Gastos" de la página de inicio.
- [x] (LIS-14) Dada la ruta `/`, cuando se abre la web, entonces el menú principal tiene la
      sección "General" con el link "Inicio", que apunta a `/` y es el único marcado como la
      página actual.
- [x] (LIS-14) Dada la ruta `/`, cuando se abre la web, entonces el encabezado muestra "Inicio"
      y un botón "Notificaciones" deshabilitado.
- [x] (LIS-14) Dada la ruta `/`, cuando se abre la web, entonces al pie del menú hay un selector
      "Espacio" deshabilitado que dice "Elegí una opción".
- [x] (LIS-14) Dada la ruta `/`, cuando se abre la web, entonces no hay buscador, avatar, botón
      "Nuevo movimiento" ni control para elegir el tema.
- [x] (LIS-14) Dada la ruta `/`, cuando se abre la web, entonces la marca "Web Gastos" del menú no
      es un título y el único título de nivel 1 es el de la página.
- [x] (LIS-14) Dada una pantalla privada, cuando se toca un link del menú, entonces se ve su
      pantalla sin recargar el documento y el link marcado como página actual es el suyo.
- [ ] (LIS-14) Dado el link "Inicio" del menú, cuando se abre en otra pestaña (clic del medio o
      menú contextual del navegador), entonces la pestaña nueva abre `/` _(verificación
      manual)_.
- [x] (LIS-14) Dada una pantalla privada, cuando se toca "Menú", entonces se abre un diálogo
      "Menú" con el menú principal y el selector "Espacio".
- [x] (LIS-14) Dado el menú abierto, cuando se toca "Cerrar", entonces se cierra.
- [x] (LIS-14) Dado el menú abierto, cuando se aprieta Escape, entonces se cierra.
- [x] (LIS-14) Dado el menú abierto, cuando se toca "Inicio", entonces se cierra y se ve la página
      de inicio.
- [ ] (LIS-14) Dado el menú abierto con el teclado, cuando se cierra, entonces el foco vuelve al
      botón "Menú" _(verificación manual)_.
- [ ] (LIS-14) Dada la web en escritorio (1280 px y 1440 px), cuando se abre `/`, entonces el menú
      lateral se ve a la izquierda, el botón "Menú" no se ve y el diseño coincide con el board
      "Inicio · Hogar" de Penpot en lo que pide esta HU _(verificación manual)_.
- [x] (LIS-14) Dada la web en tablet (768 px) y en celular (360 px), cuando se abre `/`, entonces
      el menú lateral no se ve, el encabezado muestra el botón "Menú", no hay scroll horizontal y
      las tarjetas de la página ocupan el ancho disponible _(verificación manual)_.
- [ ] (LIS-14) Dada la web en celular (360 px), cuando se abre el menú, entonces ocupa toda la
      pantalla, se lee completo y se puede usar con el dedo y con teclado _(verificación
      manual)_.
- [ ] (LIS-14) Dado cualquier tamaño de pantalla, en tema claro y oscuro, cuando se recorre el
      layout con Tab, entonces cada elemento que se puede usar recibe el foco en el orden en que
      se ve y con el foco visible _(verificación manual)_.

Tema:

- [x] (LIS-14) Dada cualquier pantalla (layout privado, layout público o página no encontrada),
      cuando se renderiza, entonces su contenido y la región "Notificaciones" están dentro del
      sistema de temas de millo-ui en modo "según el sistema" (un ancestro con `data-theme`
      resuelto a `light` o `dark`).
- [ ] (LIS-14) Dada la web abierta en `/` y en `/login`, cuando el sistema operativo pasa de claro
      a oscuro (y al revés), entonces los dos layouts y una notificación de error abierta cambian
      solos de tema, sin recargar _(verificación manual)_.
- [ ] (LIS-14) Dados los dos layouts en tema claro y en oscuro, en escritorio, tablet y celular,
      cuando se miran, entonces los textos, bordes, el ítem activo y los controles deshabilitados
      se leen bien y los colores salen de los tokens de millo-ui _(verificación manual)_.

Tipografía:

- [ ] (LIS-14) Dada la página no encontrada abierta en el navegador, cuando se inspecciona el link
      "Volver al inicio", entonces se dibuja con Roboto, servida desde la propia web; los
      componentes de millo-ui siguen en Inter _(verificación manual)_.

Layout público:

- [x] (LIS-14) Dada la ruta `/login`, cuando se abre la web, entonces se ven "Web Gastos", el
      titular "Los gastos de tu hogar, claros y en un solo lugar.", la bajada "Cargá tus
      movimientos, armá presupuestos y compartí el espacio con quienes viven con vos.", las
      tarjetas "Dinero disponible" y "Gastos" con `$ 412.350,00` y "© <año actual> Web Gastos".
- [x] (LIS-14) Dada la ruta `/login`, cuando se abre la web, entonces la región principal contiene
      el título "Iniciar sesión" y no hay menú principal ni encabezado de página.
- [x] (LIS-14) Dada la ruta `/login`, cuando se abre la web, entonces el único título de nivel 1 es
      "Iniciar sesión".
- [ ] (LIS-14) Dada la web en escritorio (1440 px), cuando se abre `/login`, entonces el panel de
      marca se ve a la izquierda y el contenido centrado a la derecha, como el board "Iniciar
      sesión" de Penpot _(verificación manual)_.
- [ ] (LIS-14) Dada la web en tablet (768 px) y celular (360 px), cuando se abre `/login`, entonces
      el panel de marca no se ve, "Web Gastos" está arriba del contenido y no hay scroll
      horizontal _(verificación manual)_.

Página no encontrada:

- [x] (LIS-14) Dada una ruta inexistente, cuando se abre la web, entonces se ve la página "Página
      no encontrada" sin el menú principal ni el panel de marca.

Componentes:

- [ ] (LIS-14) Dado el código de los dos layouts, cuando se revisa, entonces cada control y texto
      es un componente de millo-ui o un componente de este repo hecho con componentes y design
      tokens de millo-ui, sin colores, tipografías ni espaciados fijos _(verificación manual, en el
      review)_.

## API

Sin endpoints nuevos ni cambios. Los layouts no llaman a la API.

### Errores

No aplica: los layouts no reciben respuestas de la API. Los errores de cada pantalla se siguen
mostrando como en la base del front (notificación abajo al centro).

## Modelo de datos

Sin cambios.

## Fuera de alcance

- **Elegir el tema a mano (claro u oscuro) y recordarlo al recargar**, incluido el criterio de
  Linear "El tema elegido se mantiene al recargar" (ver "Desvío respecto de la HU"). Se suma en
  otra HU.
- Selector de espacios funcional, sección del espacio en el menú ("Mi hogar" / "Mi empresa") y
  nombre del espacio en el encabezado: llegan con la HU de espacios.
- Notificaciones reales.
- Buscador, avatar de la persona y botón "Nuevo movimiento".
- Pantallas de inicio de sesión y registro (LIS-22) y la ruta de registro.
- Proteger las rutas privadas (llevar a `/login` si no hay sesión).
- Menú lateral colapsable en escritorio y menú de tablet/celular deslizable desde el costado.

## Dudas abiertas

Sin dudas abiertas.

## Decisiones

- LIS-14: spec propia (`layout-base.md`) en vez de sumar a la base del front: el layout es lo que
  ve la persona en todas las pantallas, tiene pantallas y estados propios, y LIS-22 la va a
  referenciar para el layout público.
- LIS-14: la web pasa de millo-ui 1.1.0 a **1.5.1**, que trae `NavItemLink` (el ítem del menú como
  link). Lo que ya usa la web (`Card`, `CardFooter`, `Spinner`, `Text`, `ThemeSystem`, `Toaster` y
  `toast`) no cambia su API ni sus textos ("Notificaciones", "Cerrar", "Cargando").
- LIS-14: los ítems del menú son links reales, con el `NavItemLink` de millo-ui. Se descartaron
  usar el `NavItem` (que es un botón: sin pestaña nueva ni clic del medio, y anunciado como botón)
  y un link propio que copie sus estilos.
- LIS-14: cortes en 600 px (el mismo del `Modal` de millo-ui) y 1024 px. Tablet y celular tienen
  el mismo menú, que se abre con el botón "Menú"; cambian solo los márgenes. Se descartaron una
  barra angosta de íconos en tablet y un único corte.
- LIS-14: el menú de tablet y celular es el modal de millo-ui a pantalla completa, con título
  "Menú": Escape, foco atrapado y "Cerrar" ya vienen resueltos. No se desliza desde el costado
  (millo-ui no tiene ese componente).
- LIS-14: sin íconos en los ítems ni en el botón "Menú" (que lleva texto); "Notificaciones" usa el
  sobre de millo-ui. Los íconos que faltan (menú, secciones) se piden a millo-ui para otra HU: los
  de hoy no toman el color del ítem activo y el de placeholder ("globe") no se ve en tema claro.
- LIS-14 (2026-12-28): **sin control de tema**; la app sigue siempre al tema del sistema
  operativo, como en la base del front, y no guarda nada en el navegador. Por ahora el tema lo
  define el sistema; el selector se suma en otra HU. Reemplaza la decisión anterior (selector
  "Tema" con Claro / Oscuro / Según el sistema al pie del menú, guardado en el navegador).
- LIS-14: el menú tiene solo "Inicio" en "General"; cada HU suma el ítem de su pantalla. Se
  descartaron los ítems del diseño deshabilitados o con pantallas "en construcción".
- LIS-14: de lo reservado se muestran solo el selector de espacios (al pie del menú, como en
  Penpot, aunque la HU dice "encabezado") y "Notificaciones", los dos deshabilitados. Buscador,
  avatar y "Nuevo movimiento" llegan con sus HUs.
- LIS-14: el encabezado muestra solo el nombre de la sección ("Inicio"), sin "Hogar /": todavía no
  hay espacio elegido.
- LIS-14: el layout público, por debajo de 1024 px, oculta el panel de marca y deja "Web Gastos"
  arriba del contenido. Se descartó apilar el panel, que empujaba el formulario hacia abajo en el
  celular.
- LIS-14: las tarjetas del panel de marca son tarjetas de millo-ui con los montos formateados como
  en el resto de la web (`$ 412.350,00`, con centavos). `MetricCard` no está en millo-ui.
- LIS-14: la página no encontrada sigue sin layout.
- LIS-14: Roboto pasa a ser la fuente base del documento (pendiente que había dejado la base del
  front para el layout). Los componentes de millo-ui siguen en Inter.
- LIS-14: en escritorio, el contenido del layout público queda centrado vertical y horizontalmente
  en el área de la derecha, como en el board "Iniciar sesión". Salió de la revisión en el
  navegador, igual que el ajuste para que el menú lateral no supere el alto de la ventana.
- LIS-110: los ítems del menú y el botón "Menú" llevan ícono y "Notificaciones" pasa del sobre a
  la campana, todos de Lucide. El botón "Menú" queda solo con el ícono. Reemplaza la decisión de
  LIS-14 sobre los íconos. Las reglas y los criterios están en [íconos](iconos.md).
