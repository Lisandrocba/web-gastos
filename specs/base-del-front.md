# Base del front

> Estado: en curso
> HUs: LIS-12 (app web con Vite, React 19, millo-ui, TanStack Query y ruteo), LIS-13 (cliente
> HTTP hacia la API con manejo de errores), LIS-15 (CI del front: lint, typecheck, tests y build)

## Objetivo

Dejar la app web del monorepo (`apps/web`) lista para empezar a construir pantallas: que levante
en local, que use la librería de componentes y los design tokens de millo-ui, que tenga ruteo y
TanStack Query configurados y que comparta tipos y esquemas con la API a través del paquete
compartido. Igual que [base del back](base-del-back.md), esta spec junta los comportamientos
transversales del front que no son de ninguna funcionalidad de negocio; las HUs que siguen
(cliente HTTP, layout y tema, CI del front) suman acá sus criterios.

Desde LIS-13, todas las pantallas hablan con la API de la misma forma (mismo cliente, misma
sesión, mismos reintentos) y muestran los errores de manera uniforme, con mensajes en español
pensados para la persona usuaria y no para quien programa.

Desde LIS-15, la integración continua de GitHub Actions (la de LIS-10) valida también la web en
cada PR: un cambio que rompe el lint, el formato, los tipos, los tests, el coverage o el build de
la web deja la CI en rojo. No cambia ninguna pantalla.

## Reglas de negocio

### Levantar la web

- La web corre en `http://localhost:5173`, el mismo origen que la API acepta por defecto en
  `WEB_ORIGIN` para CORS y para Better Auth.
- Si el puerto 5173 está ocupado, la web **no arranca** y lo dice, en vez de levantar en otro
  puerto donde la API rechazaría sus requests por CORS.
- `yarn dev` en la raíz levanta la API y la web juntas, con los logs de las dos en la misma
  terminal y cada línea marcada con el workspace que la escribió. `yarn dev:api` y
  `yarn dev:web` levantan una sola.
- La web no necesita la base de datos, el `.env` de la API ni la API levantada para mostrar la
  página de inicio: si la API no arranca (por ejemplo, Postgres caído), la web sigue funcionando.
  Desde LIS-13 la página de inicio muestra, además, que no pudo consultar el estado de la API.

### Páginas

- Las páginas son de prueba, sin datos de negocio. Desde LIS-13 la de inicio consulta el estado
  de la API (ver "Pantallas"):

  | Ruta                | Qué muestra                                                                                                                                                                   |
  | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `/`                 | Título principal "Web Gastos", el texto "La app web está lista para empezar a construir pantallas." y una tarjeta "Monto de ejemplo" con 150000 centavos en ARS: `$ 1.500,00` |
  | `/login`            | (LIS-13) Lugar reservado para la pantalla de inicio de sesión de LIS-22 (ver "Pantallas")                                                                                     |
  | Cualquier otra ruta | Título principal "Página no encontrada", el texto "La dirección que abriste no existe." y un link "Volver al inicio" que lleva a `/`                                          |

- El título, el texto y la tarjeta están hechos con componentes de millo-ui.
- El monto de ejemplo se formatea con la función de formato de montos del paquete compartido
  (no con una copia propia del front), en pesos argentinos, que es la moneda por defecto. El
  espacio entre `$` y el número es un espacio duro, tal como lo devuelve el formato `es-AR`.
- La navegación entre páginas no recarga el documento (ruteo del lado del cliente).
- El documento HTML está en español (`lang="es-AR"`) y la pestaña del navegador dice
  "Web Gastos".

### Estilos y tema

- La web carga una sola vez los estilos de millo-ui, que incluyen sus design tokens (colores,
  espaciados, tipografía) y los estilos de todos sus componentes. No hay otra herramienta de
  estilos (ni Tailwind ni CSS-in-JS).
- Toda la app queda dentro del sistema de temas de millo-ui con el tema `system`, que sigue la
  preferencia de claro u oscuro del sistema operativo. Elegir el tema a mano queda para otra HU (ver [layout base](layout-base.md)).
- Las fuentes de los design tokens las sirve la propia web, sin pedir nada a otros dominios:
  - **Inter** (títulos y casi todos los componentes de millo-ui) en los pesos 400, 500 y 600,
    que son los que usan los componentes.
  - **Roboto** (fuente de texto de los tokens) en los pesos 400 y 700, los de texto normal y
    negrita de los tokens.
  - Solo estilo normal (sin itálicas) y solo caracteres latinos, que cubren el español (tildes,
    ñ, ¿, ¡).
  - Mientras cargan se ve la fuente de respaldo del sistema y después se reemplaza: el texto
    nunca queda invisible.

### Datos remotos

- TanStack Query queda configurado una sola vez para toda la app: cualquier componente puede
  usar consultas sin crear su propio cliente.
- (LIS-13) Las pantallas no llaman a la API por su cuenta: todas usan el mismo cliente HTTP, que
  vive en un paquete del monorepo pensado para reusarse en una futura app mobile.

### Conexión con la API (LIS-13)

- **Dirección de la API.** Por defecto la web llama a la API en su **mismo origen**, con rutas
  relativas (`/api/...`):
  - En desarrollo, el servidor de la web (`http://localhost:5173`) reenvía todo lo que empieza
    con `/api` a la API en `http://localhost:3000`. El navegador nunca habla directo con el
    puerto 3000.
  - En producción, el hosting de la web tiene que reenviar `/api/*` a la API de la misma forma
    (configurarlo es parte del despliegue, fuera de esta HU).
  - Si se define la variable de entorno `VITE_API_URL` (por ejemplo
    `https://api.ejemplo.com`), la web llama a esa dirección en vez de usar rutas relativas.
    Vacía o sin definir equivale a "mismo origen".
- **Sesión.** Todo pedido a la API viaja con las cookies de sesión del navegador, sin que cada
  pantalla tenga que pedirlo.
- **Tiempo máximo.** Si la API no responde en **15 segundos**, el pedido se corta y se trata
  como error de "tardó demasiado".
- **Respuestas que se validan.** La web comprueba que cada respuesta exitosa tenga la forma que
  la API documenta. Si no la tiene (o no es JSON), se trata como "respuesta inesperada" y nunca
  se muestran datos a medias.
- **Reintentos automáticos de consultas** (pedidos que solo leen datos):
  - Ante un fallo de red, un corte por tiempo o un error del servidor (status 5xx), la web
    reintenta sola **hasta 2 veces** (3 intentos en total), esperando 1 y 2 segundos entre
    intentos, antes de mostrar el error. Mientras tanto se sigue viendo "cargando".
  - Ante un error 4xx o una respuesta inesperada, **no reintenta**: muestra el error enseguida.
  - Las acciones que modifican datos (crear, editar, borrar) **nunca** se reintentan solas.
- **Sesión vencida.** Si cualquier pedido a la API (consulta o acción) responde
  `401 UNAUTHORIZED` (la respuesta de la API cuando no hay sesión o venció):
  - la web lleva a la persona a `/login` sin recargar el documento;
  - descarta los datos de la API que tenía en memoria, para que nada de la sesión anterior quede
    a la vista;
  - no reintenta el pedido;
  - no muestra la notificación de error (ver "Notificaciones de error") y cierra la que hubiera
    abierta.
  - Un 401 con otro código (por ejemplo, un error de login de Better Auth) **no** redirige: se
    muestra la notificación de error con su mensaje, como cualquier otro error.
- **Mensajes de error.** Ningún error muestra textos técnicos de la API ni en inglés: el mensaje
  sale siempre de la tabla de "Mensajes de error" según el tipo de error.
- **Código del error.** Cada respuesta de la API trae un identificador único (`x-request-id`).
  Ante un error del servidor (5xx) o una respuesta inesperada, la notificación de error lo muestra
  como "Código del error: <identificador>", para poder buscarlo en los logs al reportar el
  problema. En los errores 4xx, de red o de tiempo no se muestra.

### Notificaciones de error (LIS-13)

Los errores de la API no se muestran dentro del contenido de la página: aparecen en una
notificación flotante, abajo de la pantalla.

- **Cuándo aparece.** Sola, sin que cada pantalla tenga que pedirla:
  - cuando una consulta falla, después de los reintentos automáticos (mientras reintenta se
    sigue viendo "cargando" y no aparece nada). También cuando falla una consulta que la página
    repite en segundo plano, por ejemplo al volver a la pestaña;
  - cuando una acción que modifica datos falla.
  - **Excepción:** un `401 UNAUTHORIZED` no muestra notificación: lleva a `/login` (ver "Sesión
    vencida"). Un `401` con otro código sí la muestra, con el mensaje "Tenés que iniciar sesión
    para continuar.".
- **Qué muestra.**
  - Como título, el mensaje de la tabla "Mensajes de error".
  - Debajo, "Código del error: <identificador>" cuando corresponde (ver "Código del error").
  - Un botón "Reintentar", solo si el error es de una consulta. Las acciones no lo tienen.
  - Un botón para cerrarla, cuyo nombre accesible es "Cerrar".
  - Se anuncia a los lectores de pantalla en cuanto aparece, y está dentro de una región llamada
    "Notificaciones".
- **Dónde.** Abajo al centro de la pantalla, flotando sobre el contenido, sin desplazarlo.
- **Cuánto dura.** No se cierra sola con el tiempo. Se cierra:
  - al tocar "Cerrar";
  - al tocar su "Reintentar", que vuelve a hacer la consulta (con sus reintentos automáticos). Si
    vuelve a fallar, aparece de nuevo;
  - cuando la consulta que la provocó vuelve a responder bien (por ejemplo, con el "Reintentar"
    de la pantalla);
  - cuando la sesión vence y la web lleva a `/login`.
- **Una a la vez.** Si aparece otro error mientras hay una notificación abierta, la nueva
  reemplaza a la anterior.

### Mensajes de error (LIS-13)

El mensaje se elige con la primera fila que corresponda, de arriba hacia abajo:

| Caso                                                                       | Mensaje                                                                              |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| No se pudo conectar con la API (sin conexión, DNS, CORS, servidor apagado) | "No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo."     |
| La API no respondió en 15 segundos                                         | "El servidor tardó demasiado en responder. Intentá de nuevo."                        |
| Respuesta exitosa que no es JSON o no tiene la forma esperada              | "Recibimos una respuesta inesperada del servidor. Intentá de nuevo en unos minutos." |
| Código `VALIDATION_ERROR` (400)                                            | "Algunos datos no son válidos. Revisalos e intentá de nuevo."                        |
| Status 400 con otro código o sin código                                    | "No pudimos procesar el pedido. Revisá los datos e intentá de nuevo."                |
| Status 401                                                                 | "Tenés que iniciar sesión para continuar."                                           |
| Status 403                                                                 | "No tenés permiso para hacer esto."                                                  |
| Status 404                                                                 | "No encontramos lo que buscabas."                                                    |
| Status 409                                                                 | "Los datos cambiaron mientras tanto. Actualizá la página e intentá de nuevo."        |
| Cualquier otro status 4xx                                                  | "No pudimos completar el pedido. Intentá de nuevo."                                  |
| Status 5xx (con o sin cuerpo JSON, incluido `503` con la base caída)       | "Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos."              |
| Cualquier otro error (un error de la propia web)                           | "Ocurrió un error inesperado. Intentá de nuevo."                                     |

- Los códigos de negocio que agreguen otras HUs (por ejemplo `SPACE_NOT_FOUND`) suman su fila
  propia acá cuando una pantalla los muestre. Mientras no la tengan, se usa el mensaje de su
  status.
- Con el servidor de desarrollo, si la API está apagada, el reenvío de `/api` responde un `500`
  sin cuerpo: la notificación muestra el mensaje de 5xx (no el de "no pudimos conectarnos").

### Paquete compartido

- La web importa tipos, constantes, funciones y esquemas de `@web-gastos/shared` igual que la
  API: el mismo esquema de montos (`specs/montos.md`) valida igual y con los mismos mensajes en
  la web.
- (LIS-13) La forma de las respuestas de la API que usa la web (por ahora, el estado de la API y
  la forma de los errores) se define una sola vez en ese paquete y la usan la API y la web.

### Calidad

- Los chequeos de la raíz (`yarn lint`, `yarn typecheck`, `yarn test`, `yarn test:coverage`,
  `yarn build` y `yarn format:check`) incluyen la web sin pasos extra, y los tres que pide la HU
  (lint, tipos y tests) pasan.
- El lint de la web aplica las reglas de hooks de React.
- Los tests de la web tienen el umbral de coverage del resto del repo, **80 % global**, y
  90 % en la lógica pura (ver [ADR 0012](../docs/adr/0012-estructura-del-front.md)).
  Si no se alcanza, `yarn test:coverage` falla.
- La estructura de carpetas del front y cómo se escriben sus tests quedan documentadas en
  `apps/web/CLAUDE.md`.
- (LIS-13) Los tests de la web y del cliente HTTP no necesitan la API levantada: simulan sus
  respuestas.

### Entorno

- Ninguna dependencia nueva del front usa binarios nativos que Smart App Control bloquee en
  Windows; donde la opción habitual es nativa, se usa una alternativa en JavaScript o
  WebAssembly.
- Sumar la web al monorepo no rompe el entorno de Docker: `yarn docker:up`,
  `yarn docker:migrate` y `yarn docker:migrate:new` siguen funcionando. (LIS-13) Tampoco lo
  rompe el paquete nuevo del cliente HTTP.

### Integración continua (LIS-15)

- **Cuándo corre.** En cada pull request (contra cualquier rama) y en cada push a `dev` y `main`,
  igual que hoy. Corre completa aunque el PR solo toque la web, solo la API o solo
  documentación: no se saltea según qué archivos cambiaron.
- **Qué valida de la web.** Los mismos chequeos de la raíz que se corren en la PC (ver
  "Calidad"), sin una definición aparte de "está bien" para la CI:

  | Paso en GitHub       | Qué comprueba de la web                                                                                                                       |
  | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
  | "Lint"               | Las reglas de ESLint del repo más las de hooks de React y Fast Refresh, sobre todos los `.ts` y `.tsx` de la web, sin errores ni advertencias |
  | "Formato"            | Que todos los archivos de la web (incluidos sus CSS) tengan el formato de Prettier                                                            |
  | "Tipos"              | Que la web compile sin errores de TypeScript, incluida su configuración de Vite                                                               |
  | "Build"              | Que se genere el build de producción de la web                                                                                                |
  | "Tests con coverage" | Que pasen todos los tests de la web y que lleguen sus umbrales: 80 % global y 90 % en la lógica pura (`domain/`, `machines/`, `utils/`)       |

- **Cuándo falla.** Si cualquiera de esos chequeos falla en la web, la CI queda en rojo y el
  paso que falló dice cuál fue. La CI nunca queda en verde sin haber corrido los chequeos de la
  web.
- **Advertencias de lint.** Una advertencia de ESLint cuenta como falla, igual que un error (por
  ejemplo, un efecto de React al que le falta una dependencia, o un `console.log` olvidado). Vale
  para todo el repo, también la API, y también para `yarn lint` en la PC.
- **Un solo check.** La web se valida en el mismo job de siempre, "Lint, tipos, build y tests",
  con los mismos pasos: en el PR se ve un único check, que cubre la API, la web y los paquetes.
- **Obligatorio para mergear.** `dev` y `main` exigen ese check en verde para mergear un PR. Es
  configuración del repo en GitHub: la revisa (y la activa si falta) la persona dueña del repo.
- **Tests sin base ni API.** Los tests de la web no usan la base de datos ni la API levantada:
  simulan sus respuestas (ver "Calidad"). Corren una sola vez por corrida, sin repetirse en otro
  paso.
- **Reporte.** El reporte de coverage de la web queda en el artefacto "coverage" de la corrida,
  junto con el de la API y los paquetes, durante 7 días.
- **Instalación.** La CI instala exactamente las versiones del `yarn.lock` (millo-ui incluida) y
  falla si el lock no está al día con los `package.json`. La espera mínima de Yarn para versiones
  recién publicadas no la frena, porque la CI no resuelve versiones nuevas: usa las del lock.
- **Entorno.** La CI corre en Linux, donde Smart App Control no existe; igual usa el mismo
  empaquetador en WebAssembly que la PC, para que el build no dependa de dónde corre.

### Permisos

No aplica: no hay espacios ni roles en juego. El estado de la API se consulta sin sesión. La
redirección a `/login` por sesión vencida vale para cualquier persona, tenga o no cuenta.

## Pantallas

### `/` — Inicio (LIS-13 suma la tarjeta "Estado de la API")

Debajo de la tarjeta "Monto de ejemplo" (que no cambia), la página consulta el estado de la API
al abrirse:

| Estado                                       | Qué se ve                                                                                                                                                                                                                                                                         |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cargando (incluye los reintentos)            | Tarjeta "Estado de la API" con un indicador de carga cuyo nombre accesible es "Consultando el estado de la API".                                                                                                                                                                  |
| Con datos (la API responde `200`)            | Tarjeta "Estado de la API" con el texto "La API y la base de datos están funcionando."                                                                                                                                                                                            |
| Error (cualquier error, tras los reintentos) | Tarjeta "Estado de la API" con el texto "No pudimos consultar el estado de la API." y un botón "Reintentar". Además aparece la notificación de error (ver "Notificaciones de error") con el mensaje de la tabla "Mensajes de error" y, cuando corresponde, el "Código del error". |
| Vacío                                        | No aplica: la API siempre devuelve un estado.                                                                                                                                                                                                                                     |

- La página mantiene su estructura en todos los estados: título, texto, tarjeta "Monto de
  ejemplo" y tarjeta "Estado de la API". No hay alertas dentro de la página: el detalle del error
  está en la notificación.
- Al tocar "Reintentar" (en la tarjeta o en la notificación) se vuelve a ver la tarjeta en
  "Cargando" (incluidos los reintentos automáticos) y después el resultado nuevo. Si sale bien, la
  notificación se cierra.
- Si la API responde `503` (la API funciona pero la base de datos no), se ve el estado de error
  con el mensaje de 5xx: no hay un estado intermedio de "funciona a medias".
- Si la página vuelve a consultar en segundo plano (por ejemplo, al volver a la pestaña) y esa
  consulta falla, se pasa al estado de error y aparece la notificación: la tarjeta nunca dice
  "funcionando" con una respuesta vieja después de una falla.
- **Mobile:** las tarjetas ocupan el ancho disponible. La notificación queda abajo al centro,
  ocupa el ancho de la pantalla menos un margen a cada lado y el código del error parte de línea
  si no entra, sin scroll horizontal. Los botones "Reintentar" (tarjeta y notificación) y
  "Cerrar" se pueden usar con el dedo y con teclado.

### `/login` — Inicio de sesión (lugar reservado, LIS-13)

- Encabezado principal "Iniciar sesión" y el texto "La pantalla para iniciar sesión todavía está
  en construcción.". Sin formulario ni links.
- Es adonde lleva la sesión vencida. LIS-22 reemplaza su contenido por la pantalla real.
- **Mobile:** sin cambios.
- (LIS-14) Se muestra dentro del layout público (ver [layout base](layout-base.md)).

## Criterios de aceptación

Levantar la web:

- [x] (LIS-12) Dado el repo recién instalado (`yarn install`), cuando se corre `yarn dev`,
      entonces `http://localhost:5173` muestra la página de inicio con el título "Web Gastos"
      hecho con un componente de millo-ui _(verificación manual)_.
- [x] (LIS-12) Dado `yarn dev` corriendo, entonces la API también responde en
      `http://localhost:3000/api/health` y los logs de las dos aparecen en la terminal
      _(verificación manual)_.
- [x] (LIS-12) Dado que la API no puede arrancar (Postgres caído o sin `apps/api/.env`), cuando
      se corre `yarn dev`, entonces la web igual levanta en `http://localhost:5173`
      _(verificación manual)_.
- [x] (LIS-12) Dado el puerto 5173 ocupado, cuando se levanta la web, entonces termina con un
      error que indica que el puerto está en uso y no levanta en otro puerto
      _(verificación manual)_.

Páginas:

- [x] (LIS-12) Dada la ruta `/`, cuando se abre la web, entonces se ve un encabezado de nivel 1
      "Web Gastos" y el texto "La app web está lista para empezar a construir pantallas.".
- [x] (LIS-12) Dada la ruta `/`, cuando se abre la web, entonces se ve la tarjeta "Monto de
      ejemplo" con el monto `$ 1.500,00` (150000 centavos en ARS, formateado con la función del
      paquete compartido).
- [x] (LIS-12) Dada una ruta inexistente (por ejemplo `/no-existe`), cuando se abre la web,
      entonces se ve un encabezado de nivel 1 "Página no encontrada", el texto "La dirección que
      abriste no existe." y un link "Volver al inicio" que apunta a `/`.
- [x] (LIS-12) Dada la página de "no encontrada", cuando se hace clic en "Volver al inicio",
      entonces se muestra la página de inicio sin recargar el documento.
- [x] (LIS-12) Dado el `index.html` de la web, entonces el documento tiene `lang="es-AR"` y el
      título "Web Gastos".
- [x] (LIS-13) Dada la ruta `/login`, cuando se abre la web, entonces se ve un encabezado de
      nivel 1 "Iniciar sesión" y el texto "La pantalla para iniciar sesión todavía está en
      construcción.".

Estilos y tema:

- [x] (LIS-12) Dada cualquier página, cuando se renderiza, entonces su contenido está dentro del
      sistema de temas de millo-ui (un ancestro con el atributo `data-theme` resuelto a `light` o
      `dark`).
- [x] (LIS-12) Dada la web abierta en el navegador, entonces los componentes de millo-ui se ven
      con sus estilos (colores, tipografía y espaciados de los design tokens) y, con el sistema
      operativo en modo oscuro, la página se ve en tema oscuro _(verificación manual)_.
- [x] (LIS-12) Dado el build de la web (`yarn build`), entonces su CSS declara las fuentes Inter
      (pesos 400, 500 y 600) y Roboto (pesos 400 y 700) en estilo normal, sin itálicas ni otros
      pesos, y los archivos de fuente están dentro de `apps/web/dist` (ninguna URL de fuente
      apunta a otro dominio) _(verificación con comando sobre el build)_.
- [x] (LIS-12) Dada la página de inicio abierta en el navegador, cuando se inspecciona el título
      "Web Gastos", entonces la fuente que se dibuja es Inter, descargada desde
      `http://localhost:5173` y sin pedidos a otros dominios _(verificación manual)_.

Datos remotos:

- [x] (LIS-12) Dado un componente renderizado dentro de la app, cuando pide el cliente de
      TanStack Query, entonces lo obtiene sin configurar nada más, y es el mismo cliente para
      toda la app.

Conexión con la API:

- [x] (LIS-13) Dado `yarn dev` con la API y la base levantadas, cuando se abre `/`, entonces la
      tarjeta "Estado de la API" dice "La API y la base de datos están funcionando." y el pedido
      sale a `http://localhost:5173/api/health` (mismo origen), sin pedidos directos al puerto
      3000 _(verificación manual)_.
- [x] (LIS-13) Dada la web sin `VITE_API_URL` (o vacía), cuando pide el estado de la API,
      entonces llama a la ruta relativa `/api/health`.
- [x] (LIS-13) Dada `VITE_API_URL=https://api.ejemplo.com`, cuando la web pide el estado de la
      API, entonces llama a `https://api.ejemplo.com/api/health`.
- [x] (LIS-13) Dado cualquier pedido de la web a la API, cuando sale, entonces viaja con las
      cookies de sesión del navegador (también hacia otro origen definido en `VITE_API_URL`).
- [x] (LIS-13) Dado un pedido a la API que no responde en 15 segundos, cuando se cumple el
      plazo, entonces se corta y se trata como "tardó demasiado".
- [x] (LIS-13) Dada una respuesta exitosa que no tiene la forma documentada (por ejemplo, el
      estado de la API sin el campo `database`), cuando llega, entonces se trata como "respuesta
      inesperada" y no se muestran sus datos.

Inicio: estado de la API:

- [x] (LIS-13) Dado que la API todavía no respondió, cuando se abre `/`, entonces se ve la
      tarjeta "Estado de la API" con un indicador de carga llamado "Consultando el estado de la
      API".
- [x] (LIS-13) Dado que la API responde `200` con `{ "status": "ok", "database": "up" }`, cuando
      se abre `/`, entonces la tarjeta "Estado de la API" dice "La API y la base de datos están
      funcionando.".
- [x] (LIS-13) Dado que la API responde `500` con `INTERNAL_SERVER_ERROR` y un `x-request-id`
      en los 3 intentos, cuando se abre `/`, entonces la tarjeta "Estado de la API" dice "No
      pudimos consultar el estado de la API." con un botón "Reintentar", y aparece la
      notificación de error con "Tuvimos un problema en el servidor. Intentá de nuevo en unos
      minutos.", "Código del error: <ese identificador>" y su propio botón "Reintentar".
- [x] (LIS-13) Dado que la API falla en los 3 intentos, cuando se abre `/`, entonces se siguen
      viendo el título "Web Gastos", el texto de bienvenida y la tarjeta "Monto de ejemplo", y el
      único aviso de error es la notificación (no hay alertas dentro de la página).
- [x] (LIS-13) Dado que la API responde `503` con `{ "status": "degraded", "database": "down" }`
      en los 3 intentos, cuando se abre `/`, entonces la notificación muestra el mensaje de 5xx.
- [x] (LIS-13) Dado que la respuesta es un `500` sin cuerpo JSON (el reenvío de desarrollo con
      la API apagada), cuando se abre `/`, entonces la notificación muestra el mensaje de 5xx.
- [x] (LIS-13) Dado que el pedido falla por red en los 3 intentos, cuando se abre `/`, entonces
      la notificación dice "No pudimos conectarnos con el servidor. Revisá tu conexión e intentá
      de nuevo." y no muestra código del error.
- [x] (LIS-13) Dado que la API no responde en 15 segundos en los 3 intentos, cuando se abre `/`,
      entonces la notificación dice "El servidor tardó demasiado en responder. Intentá de
      nuevo.".
- [x] (LIS-13) Dado que la API responde `200` con un cuerpo que no es JSON, cuando se abre `/`,
      entonces la notificación dice "Recibimos una respuesta inesperada del servidor. Intentá de
      nuevo en unos minutos.", muestra el código del error y se hizo **un solo** pedido.
- [x] (LIS-13) Dado que la API responde `404` con `ROUTE_NOT_FOUND`, cuando se abre `/`,
      entonces la notificación dice "No encontramos lo que buscabas.", no muestra código del error
      y se hizo **un solo** pedido (sin reintentos).
- [x] (LIS-13) Dado que el primer intento responde `500` y el segundo `200`, cuando se abre `/`,
      entonces se termina viendo "La API y la base de datos están funcionando." sin que aparezca
      la notificación de error.
- [x] (LIS-13) Dada la tarjeta "Estado de la API" en error, cuando se toca su "Reintentar" y la
      API ya responde `200`, entonces se ve el indicador de carga, después "La API y la base de
      datos están funcionando." y la notificación de error se cerró.
- [x] (LIS-13) Dada la notificación de error de la consulta del estado de la API, cuando se toca
      su "Reintentar" y la API ya responde `200`, entonces la notificación se cierra, la tarjeta
      muestra el indicador de carga y después "La API y la base de datos están funcionando.".
- [ ] (LIS-13) Dado `yarn dev:web` sin la API levantada, cuando se abre `/`, entonces, después
      de los reintentos, aparece la notificación con el mensaje de 5xx abajo al centro y el resto
      de la página sigue funcionando _(verificación manual)_.
- [ ] (LIS-13) Dado `yarn dev` con Postgres apagado, cuando se abre `/`, entonces la notificación
      muestra el mensaje de 5xx y un "Código del error" que aparece en los logs de la API
      _(verificación manual)_.

Notificaciones de error:

- [x] (LIS-13) Dada una consulta que falla, cuando aparece la notificación de error, entonces se
      anuncia a los lectores de pantalla y está dentro de la región "Notificaciones".
- [x] (LIS-13) Dada la notificación de error abierta, cuando pasan más de 5 segundos sin
      tocarla, entonces sigue en pantalla.
- [x] (LIS-13) Dada la notificación de error abierta, cuando se toca "Cerrar", entonces se cierra.
- [x] (LIS-13) Dada la notificación de error de una consulta, cuando la página vuelve a consultar
      en segundo plano y esa consulta falla otra vez, entonces la notificación vuelve a aparecer.
- [x] (LIS-13) Dada cualquier pantalla, cuando una acción que modifica datos falla (por ejemplo
      con `500`), entonces aparece la notificación con el mensaje de la tabla y sin botón
      "Reintentar".
- [x] (LIS-13) Dada una notificación de error abierta, cuando falla otro pedido, entonces se ve
      solo la notificación nueva.
- [x] (LIS-13) Dada una notificación de error en un celular (360 px de ancho), en tema claro y
      oscuro, entonces aparece abajo al centro, se lee completa (con el código del error partido
      de línea si no entra), sin scroll horizontal, y "Reintentar" y "Cerrar" se pueden usar con
      teclado con foco visible _(verificación manual)_.

Mensajes de error:

- [x] (LIS-13) Dado cada caso de la tabla "Mensajes de error", cuando una pantalla muestra ese
      error, entonces el mensaje es exactamente el de la tabla (y para un código que la web no
      conoce, el de su status).
- [x] (LIS-13) Dado un error de la API con un mensaje técnico (por ejemplo `ROUTE_NOT_FOUND` con
      "No existe la ruta GET /api/x"), cuando se muestra, entonces se ve el mensaje de la tabla y
      no el de la API.

Sesión vencida:

- [x] (LIS-13) Dada cualquier pantalla, cuando una consulta a la API responde
      `401 UNAUTHORIZED`, entonces se muestra la página `/login` ("Iniciar sesión") sin recargar
      el documento.
- [x] (LIS-13) Dada cualquier pantalla, cuando una acción que modifica datos responde
      `401 UNAUTHORIZED`, entonces se muestra la página `/login`.
- [x] (LIS-13) Dada una respuesta `401 UNAUTHORIZED`, cuando la web redirige a `/login`,
      entonces descartó los datos de la API que tenía en memoria, no reintentó el pedido y no hay
      ninguna notificación de error a la vista.
- [x] (LIS-13) Dada una respuesta `401` con un código distinto de `UNAUTHORIZED`, cuando llega,
      entonces la web no redirige y aparece la notificación de error con "Tenés que iniciar sesión
      para continuar.".

Paquete compartido:

- [x] (LIS-12) Dado el esquema de montos importado desde `@web-gastos/shared` en la web, cuando
      valida `{ amountCents: 150000, currency: "ARS" }`, entonces es válido.
- [x] (LIS-12) Dado el esquema de montos importado desde `@web-gastos/shared` en la web, cuando
      valida `amountCents: 1500.5`, entonces lo rechaza con el mensaje "El monto tiene que ser un
      número entero de centavos".
- [x] (LIS-12) Dado el código de la web que usa tipos del paquete compartido (por ejemplo el tipo
      `Money`), cuando se corre `yarn typecheck`, entonces pasa.
- [x] (LIS-13) Dado el esquema del estado de la API en `@web-gastos/shared`, cuando la API
      documenta `GET /api/health` en `/docs` y la web valida su respuesta, entonces los dos usan
      ese mismo esquema y `/docs` sigue mostrando la misma respuesta que antes.

Calidad:

- [x] (LIS-12) Dado el repo, cuando se corren `yarn lint`, `yarn typecheck`, `yarn test:coverage`
      y `yarn format:check` desde la raíz, entonces incluyen los archivos de `apps/web` y pasan.
- [x] (LIS-12) Dado el repo, cuando se corre `yarn build` desde la raíz, entonces genera el build
      de la web en `apps/web/dist` (con su `index.html`) además del de la API y el paquete
      compartido.
- [x] (LIS-12) Dado un componente de la web que llama a un hook de React dentro de un `if`,
      cuando se corre `yarn lint`, entonces falla con la regla de hooks _(verificación manual)_.
- [x] (LIS-12) Dado que el coverage de la web baja del 80 %, cuando se corre `yarn test:coverage`,
      entonces falla.
- [x] (LIS-12) Dado `apps/web/CLAUDE.md` (y el `CLAUDE.md` de la raíz), cuando se busca cómo se organiza el front, entonces están
      documentados el stack, la estructura de carpetas de `apps/web/src`, dónde y cómo se escriben
      sus tests y los comandos para levantarla.
- [x] (LIS-13) Dado el repo, cuando se corren `yarn lint`, `yarn typecheck`, `yarn test:coverage`,
      `yarn build` y `yarn format:check` desde la raíz, entonces incluyen el paquete del cliente
      HTTP y pasan, con los tests corriendo sin la API levantada.
- [x] (LIS-13) Dado `apps/web/CLAUDE.md`, cuando se busca cómo consumir un endpoint nuevo desde
      una pantalla, entonces está documentado dónde se define la forma de la respuesta, dónde va
      la consulta y cómo se simulan las respuestas en los tests.
- [x] (LIS-13) Dado el README, cuando se busca cómo apuntar la web a otra API, entonces están
      documentados `VITE_API_URL` y el reenvío de `/api` en desarrollo.

Integración continua _(salvo los marcados "verificación con comando", verificación manual en
GitHub, con un PR de prueba que no se mergea y en el que cada rotura se prueba sola, con las
anteriores revertidas)_:

- [x] (LIS-15) Dado un PR con un componente de la web que llama a un hook de React dentro de un
      `if`, cuando corre la CI, entonces falla en el paso "Lint" con la regla de hooks.
- [x] (LIS-15) Dado un PR con una advertencia de lint en la web y ningún error (por ejemplo, un
      efecto de React al que le falta una dependencia), cuando corre la CI, entonces falla en el
      paso "Lint".
- [x] (LIS-15) Dado un PR con un archivo de la web sin el formato de Prettier (y el lint en
      orden), cuando corre la CI, entonces falla en el paso "Formato" y "Lint" pasa.
- [x] (LIS-15) Dado un PR con un error de tipos en la web (por ejemplo, un número donde un
      componente espera un texto) y el lint y el formato en orden, cuando corre la CI, entonces
      falla en el paso "Tipos" y los pasos anteriores pasan.
- [x] (LIS-15) Dado un PR con un error que solo aparece al armar el build de la web (por ejemplo,
      el punto de entrada importa un archivo de estilos que no existe), cuando corre la CI,
      entonces falla en el paso "Build" y "Lint", "Formato" y "Tipos" pasan.
- [x] (LIS-15) Dado un PR con un test de la web que falla (por ejemplo, un texto de la página de
      inicio cambiado sin actualizar su test), cuando corre la CI, entonces falla en el paso
      "Tests con coverage" y los pasos anteriores pasan.
- [x] (LIS-15) Dado un PR que suma lógica pura a la web sin tests, suficiente para dejar esa
      lógica por debajo del 90 % con todos los tests en verde, cuando corre la CI, entonces falla
      en el paso "Tests con coverage" con el aviso de umbral no alcanzado.
- [x] (LIS-15) Dado un PR que solo cambia archivos de la web, cuando se abre, entonces la CI
      corre completa.
- [ ] (LIS-15) Dado el merge de LIS-15 en `dev`, cuando corre la CI del push, entonces termina en
      verde y su paso "Build" generó el build de la web.
- [x] (LIS-15) Dada cualquier corrida de la CI, cuando se mira el log de "Tests con coverage",
      entonces los tests de la web aparecen una sola vez, y el artefacto "coverage" trae el
      reporte de la web.
- [ ] (LIS-15) Dado un PR contra `dev` o `main` que no está en borrador, con el check "Lint,
      tipos, build y tests" en rojo o todavía corriendo, cuando se mira la sección de merge del
      PR, entonces el check figura como obligatorio ("Required") y GitHub no habilita el merge
      normal _(verificación manual en GitHub, con el PR real de LIS-15 mientras corre su CI)_.
- [x] (LIS-15) Dada una máquina sin Postgres levantado y sin variables de base de datos, cuando se
      corren los tests de la web con coverage, entonces pasan _(verificación con comando)_.
- [x] (LIS-15) Dado el repo sin advertencias de lint, cuando se corre `yarn lint` desde la raíz,
      entonces pasa; y con una advertencia en cualquier workspace, falla _(verificación con
      comando)_.

Entorno:

- [x] (LIS-12) Dada una PC Windows con Smart App Control, cuando se corren `yarn install`,
      `yarn dev`, `yarn test:coverage` y `yarn build`, entonces ningún binario queda bloqueado
      _(verificación manual)_.
- [x] (LIS-12) Dado el workspace nuevo, cuando se corren `yarn docker:up` y `yarn docker:migrate`,
      entonces la imagen de la API se construye y los dos comandos terminan bien
      _(verificación manual)_.
- [ ] (LIS-13) Dado el paquete nuevo del cliente HTTP, cuando se corren `yarn docker:up` y
      `yarn docker:migrate`, entonces la imagen de la API se construye y los dos comandos terminan
      bien _(verificación manual)_.

## API

Sin endpoints nuevos ni cambios de comportamiento. LIS-13 consume estos:

| Método | Ruta          | Rol mínimo | Request | Respuesta exitosa                                                 |
| ------ | ------------- | ---------- | ------- | ----------------------------------------------------------------- |
| GET    | `/api/health` | Sin sesión | —       | `200 { status: "ok", database: "up" }` (`503` si la base no anda) |

El esquema de la respuesta de `/api/health` y el de la forma de los errores
(`{ error: { code, message, details? } }`) pasan a definirse en `@web-gastos/shared`; la API los
importa de ahí y su documentación en `/docs` no cambia.

### Errores

Sin errores nuevos. Lo que la web hace con cada respuesta que puede recibir:

| Endpoint      | Status | Code                    | Qué hace la web                                                                 |
| ------------- | ------ | ----------------------- | ------------------------------------------------------------------------------- |
| `/api/health` | 503    | — (cuerpo de estado)    | Reintenta y después muestra la notificación de 5xx con su código del error      |
| Cualquiera    | 401    | `UNAUTHORIZED`          | Lleva a `/login`, descarta los datos en memoria, no reintenta, sin notificación |
| Cualquiera    | 404    | `ROUTE_NOT_FOUND`       | Notificación "No encontramos lo que buscabas.", no reintenta                    |
| Cualquiera    | 400    | `VALIDATION_ERROR`      | Notificación con su mensaje de la tabla, no reintenta                           |
| Cualquiera    | 500    | `INTERNAL_SERVER_ERROR` | Reintenta y después muestra la notificación de 5xx con su código del error      |

## Modelo de datos

Sin cambios.

## Fuera de alcance

- Pantallas reales de negocio, login y registro (LIS-22) y cualquier endpoint de negocio.
- Volver a la pantalla donde estaba la persona después de iniciar sesión, y avisarle en `/login`
  que su sesión venció: lo define LIS-22.
- Errores de los endpoints de Better Auth (`/api/auth/*`), que tienen otra forma de cuerpo: los
  resuelve LIS-22 al armar el login.
- Configurar el despliegue (reenvío `/api/*` en el hosting de la web, dominios, variables de
  producción).
- Detectar si el navegador está sin conexión antes de pedir, o pausar las consultas sin
  conexión.
- Layout base, navegación general y responsive (LIS-14, ver
  [layout base](layout-base.md)).
- Ajustes propios de la CI del front: los resuelve LIS-15 (ver "Integración continua").
- (LIS-15) Deploy de la web, entornos de vista previa por PR y la imagen de Docker de la web.
- (LIS-15) Tests de punta a punta en un navegador real, auditorías de accesibilidad o rendimiento
  y un límite de tamaño para el build de la web.
- (LIS-15) Cambios en cómo la CI valida la API (base de test, migraciones, umbrales del back).
- (LIS-15) Cachear el build o los resultados de tests entre corridas: la corrida completa tarda
  menos de dos minutos.
- (LIS-15) Pendiente: los avisos "Not implemented: Window's scrollTo() method" que llenan el log
  de los tests de la web (el entorno de tests no implementa el scroll que usa el router). No hacen
  fallar nada; se resuelven en otra HU.
- Usar Roboto como fuente base del documento: hoy ningún componente de millo-ui la usa; queda
  declarada para cuando el layout (LIS-14) la aplique. (LIS-14) La aplica: ver
  [layout base](layout-base.md), "Tipografía".
- Herramientas de desarrollo de TanStack Query y del router.
- Despliegue de la web y su imagen de Docker.
- Recarga automática de la web cuando cambia el paquete compartido: como hoy en la API, hay que
  volver a correr `yarn dev`.
- Ajustar los agentes de `/implementacion-hu` para HUs del front (pendiente que LIS-12 dejó para
  LIS-13): ya resuelto en el PR #10, que creó `/implementar-hu-front` con sus propios agentes.

## Dudas abiertas

Sin dudas abiertas.

## Decisiones

- LIS-12: la spec se llama `base-del-front.md` y no se usa una existente: ninguna habla del
  front, y es la contraparte de [base del back](base-del-back.md), donde van a sumar sus criterios
  LIS-13, LIS-14 y LIS-15.
- LIS-12: millo-ui se instala desde el registro de npm (`millo-ui`, versión 1.1.0, la última
  publicada, igual al tag `v1.1.0` de su repo). Pide React 19 y trae su CSS ya compilado: no
  necesita Tailwind ni otra herramienta de build.
- LIS-12: la web usa el puerto 5173 fijo, que es el `WEB_ORIGIN` por defecto de la API.
- LIS-12: el criterio pendiente de [montos](montos.md) ("un formulario del front usa el mismo
  esquema") sigue pendiente: esta HU prueba que la web importa y usa el esquema, pero no tiene
  formularios. Lo cierra la primera HU con un formulario de montos.
- LIS-12: los chequeos de la raíz recorren todos los workspaces y la CI corre esos mismos
  comandos, así que la web entra sola en lint, formato, tipos, build y tests con coverage de la
  CI desde este PR. LIS-15 queda para lo que falte específico del front.
- LIS-12: el ruteo es con **TanStack Router**, con las rutas declaradas en código (sin generador
  de rutas por archivos). Se eligió sobre React Router y wouter porque valida y tipa los
  parámetros y filtros de la URL con los mismos esquemas Zod del paquete compartido, y es de la
  misma familia que TanStack Query (ver ADR 0011).
- LIS-12: `yarn dev` levanta API y web en paralelo con los logs marcados por workspace; si la API
  no arranca, la web sigue. `yarn dev:api` y `yarn dev:web` levantan una sola.
- LIS-12: las fuentes Inter y Roboto se sirven desde la propia web (paquetes `@fontsource`), solo
  con los pesos que usan millo-ui y sus tokens, sin itálicas y solo con caracteres latinos. Los
  componentes de millo-ui 1.1.0 usan Inter (400, 500 y 600); Roboto es la fuente de texto de los
  tokens (400 y 700) pero ningún componente la usa todavía: el navegador solo descarga una fuente
  cuando hay texto que la usa, así que declararla no agrega descargas.
- LIS-12: los agentes de `/implementar-hu-back` no se tocan: el front tiene su propio comando,
  `/implementar-hu-front`, con sus agentes.
- LIS-12: la imagen Docker de la API compila solo su workspace
  (`yarn workspace @web-gastos/api build`) y no el `build` de la raíz, porque ese ahora también
  compila la web y la imagen de la API no tiene su código.
- LIS-12: verificación manual en Chrome con `yarn dev`: la web carga en 5173 con el tema del
  sistema (oscuro), el título se dibuja con Inter servida desde `localhost:5173`, no hay pedidos a
  otros dominios y "Volver al inicio" navega desde `/no-existe` a `/` sin recargar.
- LIS-13: los criterios del cliente HTTP se suman a esta spec y no a una propia: la propia
  spec ya lo anunciaba en su objetivo, y el cliente es transversal a todas las pantallas, como el
  resto de lo que hay acá.
- LIS-13: la "llamada de prueba al health check" de la HU se ve en la página de inicio, como
  tarjeta "Estado de la API" con sus estados de carga, error y con datos.
- LIS-13: la sesión vencida se reconoce por `401` **con** código `UNAUTHORIZED` (lo que responde
  la API cuando falta la sesión), no por cualquier `401`: así un login con contraseña incorrecta
  (401 de Better Auth, con otro código) no se confunde con una sesión vencida.
- LIS-13: el `503` del estado de la API se muestra como error y no como estado aparte: para la
  persona usuaria, "la base no anda" es "la app no anda".
- LIS-13: la web llama a la API en su **mismo origen** (reenvío de `/api` en desarrollo y en el
  hosting), con `VITE_API_URL` opcional para apuntar a otra dirección: la cookie de sesión es de
  primera parte, el navegador no hace pedidos CORS y el `x-request-id` se puede leer sin cambiar
  la API. Se descartó la API en un subdominio, que obligaba a exponer esa cabecera por CORS.
- LIS-13: la web define **todos** los mensajes de error (tabla "Mensajes de error") y nunca
  muestra el mensaje que manda la API: algunos son técnicos (por ejemplo "No existe la ruta
  GET /api/x"). Un código de negocio nuevo usa el mensaje de su status hasta que tenga su fila.
- LIS-13: mientras no exista el login (LIS-22), la sesión vencida lleva a `/login`, que queda como
  lugar reservado con "Iniciar sesión": el criterio de la HU se cumple de punta a punta y LIS-22
  solo reemplaza el contenido. Se descartaron redirigir a una ruta inexistente (se vería "Página
  no encontrada") y no redirigir hasta LIS-22.
- LIS-13: el "Código del error" se muestra solo en errores del servidor (5xx) y respuestas
  inesperadas, que es cuando sirve para buscarlo en los logs; en los errores 4xx, de red o de
  tiempo el mensaje se explica solo y el código sería ruido.
- LIS-13: **se revierte** la decisión de dejar las notificaciones emergentes para más adelante.
  A pedido del usuario, los errores de la API se muestran en una notificación flotante, abajo al
  centro de la pantalla, y no en una alerta que forma parte del contenido de la página. Aparece
  sola para cualquier consulta o acción que falla, menos el `401 UNAUTHORIZED`, que lleva a
  `/login`. Queda abierta hasta que la cierren, y lleva "Reintentar" cuando se puede reintentar.
  La tarjeta "Estado de la API" mantiene su lugar y su estructura en el error ("No pudimos
  consultar el estado de la API." y "Reintentar"). El detalle del error va en la notificación.
- LIS-13: el botón para cerrar la notificación se llama "Cerrar" y la región donde aparecen,
  "Notificaciones": son los nombres que ya trae millo-ui 1.1.0, en español, y no hace falta
  cambiarlos.
- LIS-13: la forma de las respuestas de la API se define una sola vez en `@web-gastos/shared`, la
  usan la API y la web, y la web la valida al recibirla: hay una sola fuente de verdad y un
  desajuste entre front y back se ve como "respuesta inesperada" en vez de datos rotos. Se
  descartaron generarla desde `/docs` (otra herramienta y un paso de generación) y escribirla
  aparte en la web sin validarla.
- LIS-13: el título de la notificación es el mensaje de la tabla "Mensajes de error", con el
  "Código del error" debajo cuando corresponde. No suma textos nuevos y es igual para todas las
  pantallas, y qué falló lo dice la pantalla (la tarjeta "No pudimos consultar el estado de la
  API."). Se descartaron un título propio por consulta y un título genérico fijo.
- LIS-13: la notificación se cierra con su "Reintentar", cuando la consulta que la provocó vuelve a
  responder bien (también si se reintentó desde la pantalla) y al ir a `/login` por sesión
  vencida. Así nunca queda un error a la vista con la pantalla ya funcionando. Se descartaron
  cerrarla apenas se toca "Reintentar" en la pantalla y cerrarla solo con "Cerrar".
- LIS-13: las consultas que fallan en segundo plano también muestran la notificación, porque la
  tarjeta pasa a error y el detalle solo está en la notificación, aunque pueda volver a aparecer
  cada vez que se vuelve a la pestaña con la API caída. Se descartó mostrarla solo en la primera
  carga.
- LIS-13: la notificación lleva "Reintentar" en toda consulta que falla, sea cual sea el error,
  igual que la tarjeta, y nunca en acciones: repetir una acción desde la notificación la haría
  por fuera de la pantalla que la pidió. Se descartaron ofrecerlo solo en errores que pueden
  pasar solos (red, tiempo, 5xx, respuesta inesperada) y ofrecerlo también en acciones.
- LIS-13: el "Código del error" se corta de línea en los guiones del identificador sin estilos
  propios: a 360 px de ancho, en tema claro y oscuro, la notificación de millo-ui 1.1.0 se lee
  completa y sin scroll horizontal. Por eso no se agregó el CSS que se había previsto para forzar
  el corte.
- LIS-15: los criterios de la CI del front se suman a esta spec y no a una propia: el objetivo de
  la spec y la decisión de LIS-12 ya anunciaban que LIS-15 sumaba acá sus criterios, la sección
  "Calidad" ya define qué chequeos incluyen la web, y LIS-10 no tiene spec propia (la CI está
  descrita en el ADR 0008 y en el workflow). Una spec aparte repetiría "Calidad".
- LIS-15: lo que pide la HU ya entra casi todo desde LIS-12 (ver la decisión de LIS-12 sobre los
  chequeos de la raíz). Comprobado el 2026-12-28: los scripts `lint`, `format:check`,
  `typecheck`, `build` y `test:coverage` de la raíz recorren `apps/web` (lint: 78 archivos de la
  web, 27 `.tsx`, sin errores; tests: 13 archivos y 107 tests con 100 % de coverage y sin
  variables de base de datos; build en `apps/web/dist`), y la CI del merge de LIS-14 en `dev`
  (corrida 52341288234) los corrió en verde en 1 minuto 20 segundos. Lo que agrega LIS-15 es
  demostrar en GitHub que cada rotura de la web pone la CI en rojo, dejarlo escrito como contrato
  y resolver las dudas que siguen.
- LIS-15: la web se valida en el **mismo job** de siempre ("Lint, tipos, build y tests"), sin
  pasos nuevos y sin ADR: ya la valida, tarda menos de dos minutos, no cambia el nombre del check
  obligatorio y sigue la regla del ADR 0008 (los mismos scripts que en la PC). Se aceptó que, si
  la base de test de la CI no levanta, los tests de la web no lleguen a correr, porque la CI queda
  en rojo igual. Se descartaron un job propio de la web (repite la instalación, suma comandos que
  no existen en la PC y cambia los checks obligatorios) y un job que corre solo si cambia la web
  (un check obligatorio que se saltea deja el PR esperando para siempre).
- LIS-15: una **advertencia de lint hace fallar** la CI y `yarn lint`, en todo el repo (también
  la API): hoy no hay ninguna, y una dependencia faltante en un efecto de React es un error real
  del front que la CI dejaba pasar. Se descartó dejar las advertencias solo como aviso.
- LIS-15: el check queda **obligatorio para mergear** en `dev` y `main`. Es configuración del repo
  en GitHub (protección de ramas o rulesets): la revisa y, si falta, la activa la persona dueña
  del repo; la HU deja los pasos y su criterio de verificación. Se descartó dejar la CI en rojo
  como simple aviso. Estado al 2026-12-28 según la API pública de GitHub: `dev` no tiene
  protección y `main` tiene una regla de protección sin checks obligatorios, así que hoy la CI en
  rojo no impide mergear en ninguna de las dos.
- LIS-15: los criterios se demuestran con un **PR de prueba en borrador** contra `dev`, desde una
  rama descartable, con un commit por rotura (advertencia de lint, error de lint, formato, tipos,
  build, test y coverage), cada uno revertido antes del siguiente. Se anota acá el link de cada
  corrida; el PR se cierra sin mergear y la rama se borra. Cada push y la apertura del PR se
  consultan antes de hacerlos. Se descartaron un solo commit con todas las roturas (solo
  demuestra el primer paso que falla) y probarlo solo en la PC (no demuestra la CI de GitHub).
  Resultado (2026-12-28, PR #14, cerrado sin mergear). Cada rotura falló en su paso y saltó los
  siguientes:
  1. Hook dentro de un `if`: falla "Lint" ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52347930386)).
  2. Advertencia de lint sin errores: falla "Lint" ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52348272529)).
  3. Archivo sin formato: "Lint" pasa y falla "Formato" ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52348557604)).
  4. Error de tipos: pasan "Lint" y "Formato" y falla "Tipos" ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52348834656)).
  5. Import de un CSS que no existe: pasan "Lint", "Formato" y "Tipos" y falla "Build"
     ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52349126143)).
  6. Texto cambiado sin actualizar su test: falla "Tests con coverage" con 2 tests en rojo
     ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52349443668)).
  7. Lógica pura sin tests: los 107 tests pasan y "Tests con coverage" falla por el umbral (líneas
     88,09 % y funciones 86,66 % en `domain`, `machines` y `utils`) ([corrida](https://github.com/Lisandrocba/web-gastos/actions/runs/52350584239)).
- LIS-15: los avisos "Not implemented: Window's scrollTo() method" del log de tests de la web
  quedan **fuera** de esta HU, anotados como pendientes en "Fuera de alcance": no cambian si la
  CI pasa o falla.
- LIS-15: la espera mínima de Yarn 4.19 para versiones recién publicadas (`npmMinimalAgeGate`,
  1440 minutos por defecto) no afecta a la CI: millo-ui 1.5.1 se publicó el 2026-12-28 a las
  16:00 UTC y la instalación de la corrida de `dev` de las 16:52 UTC terminó bien, porque con
  `--immutable` Yarn usa la versión del lock sin volver a resolverla.
