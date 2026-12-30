# Íconos

> Estado: implementada
> HUs: LIS-110 (elegir una librería de íconos y unificar los íconos de la web)

## Objetivo

Que todos los íconos de la web salgan de una sola librería, **Lucide**, con el mismo estilo, que
tomen el color del texto que acompañan (así se ven bien en tema claro y en oscuro) y que sumar uno
nuevo sea elegirlo de [lucide.dev/icons](https://lucide.dev/icons), sin dibujar ni copiar un SVG a
mano.

Con eso se completan los íconos que el [layout base](layout-base.md) (LIS-14) había dejado
pendientes porque millo-ui no los tenía: el de menú, el de notificaciones y el de "Inicio".

## Reglas de negocio

### De dónde salen los íconos

- Todos los íconos de la web son de **Lucide**, y se dibujan con los componentes de **millo-ui**
  (desde la versión 2.0.0, millo-ui usa Lucide para todos sus íconos, incluidos los propios: la X
  de cerrar, la flecha del selector, los de las notificaciones flotantes).
- La web no tiene íconos dibujados a mano (SVG propios) ni componentes de íconos propios.
- Sumar un ícono nuevo es elegir uno de Lucide por su nombre. Si Lucide no tiene el ícono que pide
  un diseño, se consulta antes de dibujarlo (como cualquier cosa que no resuelva millo-ui).
- Solo llegan al navegador los íconos que la web usa (los de sus pantallas y los de los
  componentes de millo-ui que usa), no el catálogo completo de Lucide.
- El chequeo de código del repo (lint) rechaza los usos que rompen estas reglas: un ícono escrito
  como texto (por ejemplo `icon="envelope"`, que se mostraría como la palabra "envelope"),
  importar todo Lucide de una vez, sus rutas internas y su versión dinámica (que carga los íconos
  aparte). El error aparece al commitear y en la integración continua.

### Cómo se ven

- Un ícono toma el **color del texto** del control que lo contiene: en un ítem del menú activo,
  el color primario del ítem; en uno inactivo, el del texto del ítem; en un botón, el del texto
  del botón; en un control deshabilitado, el atenuado del control. Por eso se ve igual de bien en
  tema claro y en oscuro, sin una versión por tema.
- El tamaño lo da millo-ui según el control (chico, mediano o grande), igual en toda la web.

### Accesibilidad

- Un ícono que acompaña un texto es **decorativo**: el lector de pantalla no lo anuncia y el
  nombre del control es su texto (por ejemplo, el link se llama "Inicio", no "casa Inicio").
- Un botón que **solo** tiene un ícono tiene nombre accesible, que es el texto que se anuncia (por
  ejemplo, "Notificaciones").
- Ningún ícono de las pantallas actuales se anuncia como imagen.

### Íconos de las pantallas actuales

| Lugar                                          | Ícono (Lucide)             | Antes (LIS-14)                       |
| ---------------------------------------------- | -------------------------- | ------------------------------------ |
| Ítem "Inicio" del menú principal               | Casa (`House`)             | Sin ícono                            |
| Botón "Notificaciones" del encabezado          | Campana (`Bell`)           | Sobre (`envelope` de millo-ui 1.5.1) |
| Botón "Menú" del encabezado (tablet y celular) | Menú, tres líneas (`Menu`) | Solo texto "Menú"                    |

- El botón "Notificaciones" pasa del sobre a la campana porque la HU pide el ícono de
  notificaciones (el sobre era el único que había en millo-ui 1.5.1).
- El botón "Menú" pasa a ser **solo el ícono**, sin texto visible, igual que "Notificaciones".

### Permisos

No aplica: los íconos no dependen de la sesión ni del rol. Todavía no hay sesión ni espacios en
la web (ver [layout base](layout-base.md), "Permisos").

## Pantallas

Solo cambia el **layout privado** (ruta `/`). Ningún texto visible cambia. El layout no pide
datos a la API: no tiene estados de cargando, vacío ni error propios, y los de la página de
inicio siguen como en la [base del front](base-del-front.md).

### Layout privado (ruta `/`)

Escritorio (1024 px o más):

- **Menú lateral:** el ítem "Inicio" muestra la casa a la izquierda del texto. En `/` (activo),
  la casa se ve en el color primario, igual que el texto. El nombre del link sigue siendo
  "Inicio". Hoy el layout privado tiene una sola pantalla, así que un ítem inactivo no se ve en
  ninguna; su ícono toma el color del texto del ítem y se revisa con la primera pantalla nueva
  del menú.
- **Encabezado:** a la derecha, el botón "Notificaciones" muestra la campana, sigue deshabilitado
  y sin texto visible; se anuncia como "Notificaciones".
- El selector "Espacio" del pie del menú (deshabilitado, "Elegí una opción") muestra la flecha de
  Lucide que trae millo-ui. Sin otros cambios.

Tablet y celular (menos de 1024 px):

- El encabezado muestra, a la izquierda, el botón "Menú": solo el ícono de menú (tres líneas),
  cuadrado y del mismo tamaño que "Notificaciones", sin texto visible. Sigue anunciándose como
  "Menú", indica si el menú está abierto y lo abre al tocarlo, como en LIS-14.
- Con el menú abierto: el ítem "Inicio" muestra la casa (igual que en escritorio) y el botón
  "Cerrar" muestra la X de Lucide que trae millo-ui; se sigue llamando "Cerrar".
- En celular (menos de 600 px) no cambia nada más: mismos márgenes que en LIS-14.

### Notificación de error (cualquier pantalla)

La notificación flotante de error de la base del front muestra el ícono de alerta y la X de
"Cerrar" de Lucide (los trae millo-ui). Textos, posición y comportamiento sin cambios.

### Pantallas sin cambios

El layout público (`/login`), la página de inicio (`/`, dentro del layout) y la página no
encontrada no tienen íconos y siguen igual.

### Errores de la API

No aplica: los íconos no llaman a la API. Los errores se siguen mostrando como en la base del
front.

## Criterios de aceptación

Librería y decisión:

- [x] (LIS-110) Dado el repo, cuando se revisa `docs/adr/`, entonces hay un ADR que registra
      Lucide como la librería de íconos, el motivo, por qué los íconos se pasan como componente y
      no por nombre, las alternativas descartadas y sus consecuencias _(verificación manual, en el
      review)_.
- [x] (LIS-110) Dado el código de `apps/web`, cuando se revisa, entonces todos los íconos salen de
      Lucide a través de millo-ui, importados uno por uno por su nombre, sin SVG de íconos
      dibujados a mano, sin componentes de íconos propios y sin íconos elegidos por un texto
      (`"envelope"`) _(verificación con comando y en el review)_.
- [x] (LIS-110) Dado un archivo de `apps/web` con un texto en `icon` o `actionIcon` (por ejemplo
      `icon="bell"` o `icon={'bell'}`, o un template), cuando se corre `yarn lint`, entonces
      falla con un mensaje en español que explica que el ícono se pasa como componente de Lucide
      _(verificación con comando)_.
- [x] (LIS-110) Dado un archivo de `apps/web` que importa todo Lucide (`import * as`), una ruta
      interna (`lucide-react/...`, incluida `lucide-react/dynamic`) o `DynamicIcon`, `icons` o
      `dynamicIconImports` de `lucide-react`, cuando se corre `yarn lint`, entonces falla con un
      mensaje en español que pide importar cada ícono por su nombre _(verificación con comando)_.
- [x] (LIS-110) Dado `apps/web`, cuando se revisan sus dependencias, entonces usa millo-ui 2.0.0
      o superior y Lucide 1.x, y el lockfile está actualizado _(verificación con comando)_.

Layout privado:

- [x] (LIS-110) Dada la ruta `/`, cuando se abre la web, entonces el menú principal tiene el link
      "Inicio" con nombre accesible exactamente "Inicio" (la casa no se anuncia).
- [x] (LIS-110) Dada la ruta `/`, cuando se abre la web, entonces el encabezado tiene el botón
      "Notificaciones", deshabilitado y sin texto visible.
- [x] (LIS-110) Dada la ruta `/`, cuando se abre la web, entonces el botón del menú de tablet y
      celular se llama "Menú" y no muestra texto visible.
- [x] (LIS-110) Dada la ruta `/`, cuando se abre la web, entonces ningún elemento se anuncia como
      imagen (los íconos son decorativos).
- [x] (LIS-110) Dado el menú de tablet y celular abierto, cuando se mira su contenido, entonces el
      link "Inicio" tiene nombre accesible exactamente "Inicio", el botón "Cerrar" se llama
      "Cerrar" y ningún elemento se anuncia como imagen.
- [x] (LIS-110) Dada la web en escritorio (1440 px), en tema claro y en oscuro, cuando se abre `/`,
      entonces "Inicio" muestra la casa a la izquierda del texto, en el color primario (activo), y
      "Notificaciones" muestra la campana, con el aspecto atenuado de un botón deshabilitado
      _(verificación manual)_.
- [x] (LIS-110) Dada la web en tablet (768 px) y celular (360 px), en tema claro y en oscuro,
      cuando se abre `/`, entonces el botón "Menú" muestra solo el ícono de menú, cuadrado y del
      mismo tamaño que "Notificaciones", se ve entero, se puede tocar con el dedo y abre el menú; con el menú abierto, "Inicio" muestra la casa y "Cerrar" la
      X _(verificación manual)_.
- [x] (LIS-110) Dados los íconos que trae millo-ui (X de "Cerrar" del menú, flecha del selector
      "Espacio" deshabilitado, alerta y X de la notificación de error), en tema claro y en oscuro,
      cuando se miran, entonces se ven enteros, del tamaño del control y con el color de su texto
      _(verificación manual)_.

Tamaño del bundle:

- [x] (LIS-110) Dado el build de la web (`yarn build`), cuando se revisa su JS, entonces contiene
      los íconos que usa la web (casa, campana, menú) y los de los componentes de millo-ui que usa,
      y no contiene íconos que no se usan (por ejemplo, el tacho `trash-2`, el rayo `zap` o el
      calendario `calendar`) _(verificación con comando sobre el build)_.

Pantallas existentes:

- [x] (LIS-110) Dados los tests de la web (base del front, inicio de sesión y layout base), cuando
      se corren con millo-ui 2.0.0, entonces pasan sin cambiar lo que comprueban.
- [x] (LIS-110) Dada la web con millo-ui 2.0.0, cuando se corren `yarn lint`, `yarn typecheck`,
      `yarn test:coverage`, `yarn format:check` y `yarn build`, entonces pasan _(verificación con
      comando)_.
- [ ] (LIS-110) Dadas `/`, `/login` y la página no encontrada, en tema claro y en oscuro, en
      escritorio, tablet y celular, cuando se recorren, entonces se ven como antes de esta HU salvo
      los íconos de esta spec, y se pueden usar con teclado con el foco visible _(verificación
      manual)_.

## API

Sin endpoints nuevos ni cambios.

### Errores

No aplica.

## Modelo de datos

Sin cambios.

## Fuera de alcance

- Selector de ícono por categoría (LIS-42, LIS-44).
- Logos de marcas (Google, bancos, etc.).
- Las imágenes de la carpeta `public/` de la raíz del repo (`taclarita-mascota.svg`,
  `logogastos.png`, `Gemini_Generated_Image.png`): son ilustraciones y logos de la marca, no
  íconos, y la web no las usa. Se dejan como están.
- Favicon de la pestaña: la web no tiene y esta HU no lo suma (sería el logo de la marca).
- Íconos en lugares que la HU no pide (por ejemplo, "Reintentar" o "Volver al inicio").
- Íconos en el encabezado de sección "General" del menú.
- Actualizar el diseño de Penpot (archivo "Web gastos" y la librería "Millo ui") para que use los
  íconos de Lucide: queda pendiente, fuera de esta HU.
- Los cambios de millo-ui 2.0.0 (ya hechos en esa librería).

## Dudas abiertas

Sin dudas abiertas.

## Decisiones

- LIS-110: la librería de íconos es **Lucide** (elegida por el usuario). El detalle y las
  alternativas van en el ADR de esta HU.
- LIS-110: el botón "Notificaciones" pasa del sobre a la campana (`Bell`), el ítem "Inicio" usa la
  casa (`House`) y el botón "Menú" el ícono de menú (`Menu`), como lo pide la HU. El diseño de
  Penpot (que usaba el sobre y un globo de relleno) se actualiza aparte.
- LIS-110: las reglas de los íconos y los criterios de esta HU viven en esta spec; en
  [`layout-base.md`](layout-base.md) se corrigieron solo las frases que dejaban de ser ciertas
  (sobre → campana, "Inicio" y "Menú" con ícono), se sumó LIS-110 a sus HUs y un link a esta spec.
  Se descartaron dejar `layout-base.md` desactualizado con una nota y poner todo en la spec del
  layout.
- LIS-110: el botón "Menú" del encabezado es **solo el ícono** (`Menu`), con nombre accesible
  "Menú" y sin texto visible, igual que "Notificaciones". Se descartaron ícono con texto y dejarlo
  solo con texto.
- LIS-110: el lint de la web rechaza un texto en `icon` / `actionIcon`, `import * as` de Lucide,
  sus rutas internas y su versión dinámica (`lucide-react/dynamic`, `DynamicIcon`, `icons`,
  `dynamicIconImports`), con mensajes en español. Se descartó dejarlo solo como regla escrita y
  búsqueda en el review.
