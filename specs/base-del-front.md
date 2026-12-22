# Base del front

> Estado: en curso
> HUs: LIS-12 (app web con Vite, React 19, millo-ui, TanStack Query y ruteo)

## Objetivo

Dejar la app web del monorepo (`apps/web`) lista para empezar a construir pantallas: que levante
en local, que use la librería de componentes y los design tokens de millo-ui, que tenga ruteo y
TanStack Query configurados y que comparta tipos y esquemas con la API a través del paquete
compartido. Igual que [base del back](base-del-back.md), esta spec junta los comportamientos
transversales del front que no son de ninguna funcionalidad de negocio; las HUs que siguen
(cliente HTTP, layout y tema, CI del front) suman acá sus criterios.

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

### Páginas

- Hay dos páginas, solo de prueba, sin datos reales ni llamadas a la API:

  | Ruta                | Qué muestra                                                                                                                                                                   |
  | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `/`                 | Título principal "Web Gastos", el texto "La app web está lista para empezar a construir pantallas." y una tarjeta "Monto de ejemplo" con 150000 centavos en ARS: `$ 1.500,00` |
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
  preferencia de claro u oscuro del sistema operativo. Elegir el tema a mano es de LIS-14.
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
  usar consultas sin crear su propio cliente. En esta HU no hay ninguna consulta real y se usan
  las opciones por defecto de la librería; reintentos y manejo de errores llegan con el cliente
  HTTP (LIS-13).

### Paquete compartido

- La web importa tipos, constantes, funciones y esquemas de `@web-gastos/shared` igual que la
  API: el mismo esquema de montos (`specs/montos.md`) valida igual y con los mismos mensajes en
  la web.

### Calidad

- Los chequeos de la raíz (`yarn lint`, `yarn typecheck`, `yarn test`, `yarn test:coverage`,
  `yarn build` y `yarn format:check`) incluyen la web sin pasos extra, y los tres que pide la HU
  (lint, tipos y tests) pasan.
- El lint de la web aplica las reglas de hooks de React.
- Los tests de la web tienen el mismo umbral de coverage que el resto del repo: **80 % global**.
  Si no se alcanza, `yarn test:coverage` falla.
- La estructura de carpetas del front y cómo se escriben sus tests quedan documentadas en el
  `CLAUDE.md`.

### Entorno

- Ninguna dependencia nueva del front usa binarios nativos que Smart App Control bloquee en
  Windows; donde la opción habitual es nativa, se usa una alternativa en JavaScript o
  WebAssembly.
- Sumar la web al monorepo no rompe el entorno de Docker: `yarn docker:up`,
  `yarn docker:migrate` y `yarn docker:migrate:new` siguen funcionando.

### Permisos

No aplica: no hay usuarios, espacios ni roles en juego.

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

Paquete compartido:

- [x] (LIS-12) Dado el esquema de montos importado desde `@web-gastos/shared` en la web, cuando
      valida `{ amountCents: 150000, currency: "ARS" }`, entonces es válido.
- [x] (LIS-12) Dado el esquema de montos importado desde `@web-gastos/shared` en la web, cuando
      valida `amountCents: 1500.5`, entonces lo rechaza con el mensaje "El monto tiene que ser un
      número entero de centavos".
- [x] (LIS-12) Dado el código de la web que usa tipos del paquete compartido (por ejemplo el tipo
      `Money`), cuando se corre `yarn typecheck`, entonces pasa.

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
- [x] (LIS-12) Dado el `CLAUDE.md`, cuando se busca cómo se organiza el front, entonces están
      documentados el stack, la estructura de carpetas de `apps/web/src`, dónde y cómo se escriben
      sus tests y los comandos para levantarla.

Entorno:

- [x] (LIS-12) Dada una PC Windows con Smart App Control, cuando se corren `yarn install`,
      `yarn dev`, `yarn test:coverage` y `yarn build`, entonces ningún binario queda bloqueado
      _(verificación manual)_.
- [x] (LIS-12) Dado el workspace nuevo, cuando se corren `yarn docker:up` y `yarn docker:migrate`,
      entonces la imagen de la API se construye y los dos comandos terminan bien
      _(verificación manual)_.

## API

Sin endpoints nuevos ni cambios en los existentes. La web todavía no llama a la API.

| Método | Ruta | Rol mínimo | Request | Respuesta exitosa |
| ------ | ---- | ---------- | ------- | ----------------- |

### Errores

Sin errores nuevos.

| Endpoint | Status | Code | Cuándo |
| -------- | ------ | ---- | ------ |

## Modelo de datos

Sin cambios.

## Fuera de alcance

- Pantallas reales, login, sesión y cualquier llamada a la API.
- Cliente HTTP, proxy de desarrollo hacia la API, reintentos y manejo de errores de red (LIS-13).
- Layout base, navegación general, responsive y selector de tema claro/oscuro (LIS-14).
- Ajustes propios de la CI del front (LIS-15). Ver "Decisiones" sobre lo que ya entra solo.
- Usar Roboto como fuente base del documento: hoy ningún componente de millo-ui la usa; queda
  declarada para cuando el layout (LIS-14) la aplique.
- Actualizar los agentes de `/implementacion-hu` (implementador y tester) para que conozcan el
  front: pendiente para LIS-13.
- Herramientas de desarrollo de TanStack Query y del router.
- Notificaciones (`Toaster` de millo-ui): se monta cuando la primera pantalla las use.
- Variables de entorno del front.
- Despliegue de la web y su imagen de Docker.
- Recarga automática de la web cuando cambia el paquete compartido: como hoy en la API, hay que
  volver a correr `yarn dev`.

## Dudas abiertas

Ninguna.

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
- LIS-12: los agentes de `/implementacion-hu` no se tocan en esta HU; se actualizan en LIS-13.
- LIS-12: la imagen Docker de la API compila solo su workspace
  (`yarn workspace @web-gastos/api build`) y no el `build` de la raíz, porque ese ahora también
  compila la web y la imagen de la API no tiene su código.
- LIS-12: la web tiene `passWithNoTests` en Vitest para que `yarn test` no falle mientras no haya
  tests; el umbral de coverage del 80 % igual hace fallar `yarn test:coverage` si la web se queda
  sin tests.
- LIS-12: verificación manual en Chrome con `yarn dev`: la web carga en 5173 con el tema del
  sistema (oscuro), el título se dibuja con Inter servida desde `localhost:5173`, no hay pedidos a
  otros dominios y "Volver al inicio" navega desde `/no-existe` a `/` sin recargar.
