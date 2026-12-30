# Front: `apps/web`

Reglas del front. Completan el [`CLAUDE.md`](../../CLAUDE.md) de la raíz (reglas de código, del
dominio y de Git), que también vale acá. Si las dos se contradicen, para `apps/web` manda este.

**Referencia:** `src/pages/HomePage` muestra la forma de una unidad. Copiarla al crear una nueva.

## Estructura de `src`

```text
src/
├── index.tsx       Punto de entrada: fuentes, estilos de millo-ui, QueryClient, router y render
├── App.tsx         Componente raíz (providers + router)
├── routing/        Definición de rutas y router de la app
├── pages/          Pantallas (una carpeta por página/ruta)
├── components/     Componentes reutilizables dentro de la app
├── modals/         Modales y drawers
├── hooks/          Hooks de aplicación compartidos por varias páginas
├── domain/         Lógica de negocio PURA (sin React)
├── machines/       Máquinas de estado (XState), puras
├── store/          Estado global (atoms de Jotai)
├── helpers/        Helpers con efectos de UI (notificaciones, etc.)
├── utils/          Funciones utilitarias puras sin reglas de negocio
├── constants/      Constantes tipadas de la app
├── types/          Tipos e interfaces compartidos de la app
├── translation/    Textos de la app (ES.ts)
├── mocks/          Mocks y soporte compartidos por los tests (renderApp, setupTests)
└── __test__/       Tests de lo que no es una unidad (index.html, paquete compartido)
```

Las carpetas se crean cuando la primera HU las necesita, no antes.

## Estructura de una unidad (página, componente, modal o hook)

Toda unidad sigue el mismo esqueleto. **Solo se crean las subcarpetas que hagan falta.**

```text
<NombreUnidad>/
├── <NombreUnidad>.tsx          Implementación (PascalCase; hooks en camelCase: useX.ts)
├── index.ts                    Barrel: re-exporta la API pública de la unidad
├── __test__/
│   └── <NombreUnidad>.test.tsx
├── components/                 Subcomponentes privados (misma estructura, recursiva)
├── hooks/                      Hooks privados de la unidad
├── utils/                      Utilidades privadas
├── constants/
│   └── index.ts
├── types/
│   └── index.ts
└── mocks/
    ├── index.ts
    └── <nombreUnidad>.mocks.ts
```

Ejemplo:

```text
pages/
└── ExpensesPage/
    ├── ExpensesPage.tsx
    ├── index.ts
    ├── __test__/ExpensesPage.test.tsx
    ├── components/
    │   └── ExpenseSummary/
    │       ├── ExpenseSummary.tsx
    │       ├── index.ts
    │       └── __test__/ExpenseSummary.test.tsx
    ├── hooks/
    │   └── useExpenseSubmission/
    │       ├── useExpenseSubmission.ts
    │       ├── index.ts
    │       └── __test__/useExpenseSubmission.test.tsx
    └── mocks/
        ├── index.ts
        └── expensesPage.mocks.ts
```

## Reglas para cada carpeta

| Carpeta        | Qué va                                                                                           | Qué NO va                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `routing/`     | Router, definición de rutas, guards de ruta                                                      | Lógica de pantalla                                                                    |
| `pages/`       | Una carpeta por ruta; orquesta componentes y hooks                                               | Lógica de negocio, llamadas HTTP                                                      |
| `components/`  | Componentes "tontos" reutilizados por 2+ páginas (y los que arman la app, como `AppProviders`)   | Componentes usados en una sola página                                                 |
| `modals/`      | Modales/drawers + su config de registro                                                          | Componentes que no son modales                                                        |
| `hooks/`       | Hooks reutilizados por 2+ páginas (orquestación, wrappers de machines)                           | Hooks de una sola página                                                              |
| `domain/`      | Reglas de negocio, `build<X>Payload`, `assert<X>Payload`, mapeos API→dominio, errores tipados    | `react`, `@tanstack/react-router`, `@tanstack/react-query`, `millo-ui`, `jotai`, HTTP |
| `machines/`    | `<flow>Machine.ts` con `setup().createMachine()`                                                 | React, router, TanStack Query, `jotai`                                                |
| `store/`       | Atoms de Jotai (`<nombre>Atom.ts`)                                                               | Lógica de negocio, datos del servidor                                                 |
| `helpers/`     | Helpers con efectos de UI (ej. `showNotification`)                                               | Funciones puras (van en `utils/`)                                                     |
| `utils/`       | Formateo, conversiones, mapeos 1:1 sin reglas de negocio, fábricas simples (`createQueryClient`) | Builders/validators de payload                                                        |
| `constants/`   | Constantes tipadas, sin valores mágicos                                                          | Datos mock                                                                            |
| `types/`       | Tipos/interfaces compartidos                                                                     | Tipos privados de una unidad                                                          |
| `translation/` | `ES.ts`, un objeto tipado con los textos agrupados por unidad (`ES.homePage.title`)              | Textos hardcodeados en componentes                                                    |
| `mocks/`       | Datos mock tipados y soporte de tests                                                            | Código productivo                                                                     |

## Reglas generales

1. **Colocación por alcance:** una pieza vive en la carpeta de la unidad que la usa. Si pasa a
   usarla una segunda unidad, se **promueve** a la carpeta compartida del nivel superior
   (`src/components`, `src/hooks`, `src/utils`, etc.).
2. **Nombres de carpetas fijos:** usar siempre `constants/` (no `const/`), `types/` (no
   `interfaces/`) y `__test__/` (singular; nunca `__tests__/` ni `test/`).
3. **Tests:** siempre dentro de `__test__/` junto a lo que testean, con el mismo nombre +
   `.test.ts(x)`. Sin constantes ni mocks inline: van en `mocks/` o `constants/`.
4. **Barrels:** cada unidad tiene un `index.ts` que define su API pública y solo re-exporta, sin
   lógica. Desde afuera se importa el barrel (`'../pages/HomePage/index.ts'`, con extensión, como
   en el resto del repo), nunca los archivos internos.
5. **Naming:** carpetas de componentes en `PascalCase`, hooks en `useCamelCase`, el resto de las
   carpetas en `camelCase`; las páginas llevan el sufijo `Page`. El archivo se llama igual que lo
   que exporta. Exports con nombre, sin `default`.
6. **Dependencias entre capas:** `pages/components/modals` → `hooks/store/machines` → `domain`.
   `domain/` y `machines/` no importan nada de UI ni de infraestructura.
7. **Acceso a datos:** la app no hace `fetch`; los datos se consumen con los hooks de
   `@web-gastos/api-client` (`packages/api-client`), el cliente HTTP único hacia la API (pensado
   para reusarse en una futura app mobile). Para consumir un endpoint nuevo desde una pantalla:
   - La forma de su respuesta exitosa es un esquema Zod en `@web-gastos/shared`: lo usan la API
     (para documentar `/docs`) y el cliente (para validarla al recibirla; si no coincide, se trata
     como "respuesta inesperada").
   - La consulta (o mutación) va en `@web-gastos/api-client`, como un hook que toma el cliente por
     contexto con `useApiClient` (ver `health.queries.ts` y `useHealth` como ejemplo).
   - La pantalla **no muestra el error**: solo resuelve sus propios estados de cargando, con datos
     y error (por ejemplo, "No pudimos consultar el estado de la API." y un botón "Reintentar" en
     la tarjeta). El detalle del error aparece solo en la notificación flotante (`toast` de
     millo-ui), que dispara sola `helpers/apiErrorToast` desde `createQueryClient` ante cualquier
     consulta o acción que falla. El mensaje sale de `utils/describeApiError`, que nunca muestra
     el mensaje técnico de la API (ver `specs/base-del-front.md`, "Mensajes de error" y
     "Notificaciones de error").
   - En los tests, se simula la API con un `fetch` falso de `@web-gastos/api-client/testing`
     (`createFetchMock`, `jsonResponse`, `textResponse`, `networkFailure`, `pendingResponse`),
     pasado a `renderApp(path, { fetch })`. Sin MSW: el cliente recibe `fetch` por parámetro.
8. **Profundidad máxima:** hasta 3 niveles de `components/` anidados. Si hace falta más, extraer a
   `src/components/`.

## Qué herramienta usar para cada estado

Empezar por la primera que alcance:

1. **Datos del servidor:** TanStack Query. No copiarlos a `useState` ni a un atom.
2. **Filtros, página, mes elegido:** la URL, con los search params de TanStack Router.
3. **Estado de una pantalla:** `useState` / `useReducer`.
4. **Estado de UI compartido entre páginas:** atom de Jotai en `store/`.
5. **Flujo de varios pasos con transiciones que se pueden romper** (ej. subir comprobante →
   revisar → confirmar): máquina de XState en `machines/`.

Jotai y XState no están instalados: los suma la primera HU que los necesite, justificándolo en su
plan. No se agregan "por las dudas".

## UI

### Diseño y componentes

- **Las pantallas se diseñan en Penpot** (archivo "Web gastos"). De ahí salen la composición, los
  textos y los estados de cada pantalla.
- **La documentación de millo-ui sale siempre del paquete instalado** (`node_modules/millo-ui`:
  README y tipos de `dist`), nunca de Penpot. La librería "Millo ui" de Penpot puede ir atrasada o
  adelantada respecto del paquete. Si un componente, una prop o una variante difiere entre los
  dos, manda el paquete y se avisa la diferencia.
- **Siempre con componentes de millo-ui**, tanto en el código como al diseñar en Penpot. Antes de
  crear un componente o escribir CSS, buscar si ya existe el componente, la prop o el token. El
  CSS propio usa las custom properties de millo-ui, nunca valores fijos.
- **Si algo no se resuelve con millo-ui, se consulta antes de hacerlo**, con las dos opciones:
  sumarlo a millo-ui (y esperar la versión que lo publique) o crearlo en este repo. No se decide
  sin el usuario, ni siquiera "por ahora".
- **Las mejoras se proponen, no se aplican.** Si aparece una idea mejor que lo que pide la HU o el
  diseño, se plantea como pregunta con su porqué y se espera la respuesta.

### Íconos

- Todos los íconos son de **Lucide** (<https://lucide.dev/icons>) y se dibujan con millo-ui:
  `icon={Bell}` en las props `icon` / `actionIcon` de sus componentes, o `<Icon icon={Bell} />`
  suelto. Ver `docs/adr/0016-lucide-como-libreria-de-iconos.md`.
- Se importan **por nombre** desde `'lucide-react'` (`import { Bell } from 'lucide-react'`). Nunca
  `import *`, `icons`, `DynamicIcon` ni `lucide-react/dynamic`, ni elegir un ícono por un string:
  meten el catálogo entero en el bundle o lo cargan aparte.
- **Nunca un string en `icon` / `actionIcon`**: se muestra como texto y TypeScript no lo marca
  (un string también es un `ReactNode` válido).
- Para tipar un ícono (config de menú, props): `IconComponent` (solo componente) o `IconProp`
  (componente o elemento), de millo-ui.
- Color y tamaño: el ícono toma `currentColor`; no se le fija color con CSS. El tamaño sale de
  `size` (`sm` 12 px, `md` 16 px, `lg` 20 px) en `<Icon>`, y lo fija el componente en sus slots.
- Accesibilidad: un ícono junto a un texto es decorativo (sin `title` ni `aria-label`). Un botón
  `iconOnly` lleva `aria-label`. `title` / `aria-label` en `<Icon>` solo si el ícono transmite
  información que no está en un texto al lado.
- Sin SVG de íconos dibujados a mano ni componentes de íconos propios. Si Lucide no tiene el ícono
  que pide un diseño, se consulta (a millo-ui o a este repo), como cualquier cosa que no resuelva
  millo-ui.
- Penpot puede mostrar íconos viejos de millo-ui 1.x: en la web va el equivalente de Lucide.
- ESLint frena un texto en `icon` / `actionIcon`, `import * as` de `lucide-react`, sus rutas
  internas (`lucide-react/*`) y `DynamicIcon`, `icons` y `dynamicIconImports` (ver
  `eslint.config.js`).

### Reglas

- Las tablas usan TanStack Table estilada con millo-ui; en mobile se muestran como lista de
  tarjetas. (TanStack Table se instala con la primera tabla.)
- Toda pantalla con datos resuelve sus cuatro estados: cargando, vacío, error y con datos.
- Tiene que funcionar en mobile, en tema claro y oscuro, y con teclado: etiquetas en los campos,
  nombre accesible en los botones de ícono y foco visible.
- Montos siempre con `formatMoney` de `@web-gastos/shared`; formularios validados con los schemas
  Zod del mismo paquete.
- Ocultar o deshabilitar acciones según el rol es comodidad, no seguridad: el permiso lo valida la
  API.

### CSS propio

Casi todo sale de millo-ui sin escribir CSS. Cuando una unidad necesita acomodar sus piezas
(layouts, grillas, el panel de marca), usa **CSS Modules**:

- Un `<NombreUnidad>.module.css` por unidad que lo necesite, importado como `styles` y usado con
  `className={styles.algo}`. Vite y `vite/client` (en `tsconfig`) lo soportan sin configuración
  extra; en los tests, los módulos CSS devuelven nombres de clase pero no aplican estilos (jsdom
  no evalúa hojas de estilo externas), así que lo responsive y los colores se verifican a mano.
- Solo custom properties de millo-ui (`--color-*`, `--spacing-*`, `--border-width`,
  `--font-family-*`, etc., ver `node_modules/millo-ui/dist/millo-ui.css`): nunca un color, una
  tipografía o un espaciado fijo.
- Una medida sin token propio (el ancho del menú lateral, el ancho máximo del contenido público)
  se declara como una custom property con nombre al principio de la regla que la usa (por ejemplo
  `--layout-sidebar-width: 260px`), no como un número suelto repetido.
- Los dos cortes responsive de la app son **600 px** (el mismo que usa el `Modal` de millo-ui
  para pasar a su versión mobile) y **1024 px** (menú lateral fijo desde acá). CSS no admite
  `var()` dentro de una media query, así que los cortes van escritos como literales
  (`@media (width < 600px)`); cada archivo que los usa linkea a esta sección con un comentario.
- `src/index.css` es el único CSS global: hoy solo saca el margen por defecto del `body` y fija
  Roboto (`var(--font-family-body)`) como fuente del documento. Los componentes de millo-ui fijan
  su propia fuente (Inter) y no la heredan.

## Código legible

- El componente muestra y el hook orquesta. Si un componente mezcla JSX con varios `useState` y
  efectos, extraer un hook con un nombre que diga qué hace.
- `useEffect` solo para sincronizar con algo externo a React. Lo que se puede calcular al
  renderizar, se calcula al renderizar.
- Sin ternarios anidados en el JSX: early return o un subcomponente.
- Sin `useMemo` / `useCallback` / `memo` preventivos: solo con un problema medido o cuando una API
  exige una referencia estable.
- Props explícitas y pocas. Las dependencias llegan por props o providers: `App` recibe el router
  y el `QueryClient` para que los tests usen los suyos.
- Las rutas se declaran en código, en `routing/router.tsx` (sin generador de rutas por archivos).

## Tests

- Vitest + jsdom + Testing Library + `@testing-library/jest-dom`, con imports explícitos de
  `vitest` (sin globals).
- Se busca por rol y texto visible (`getByRole('heading', { name: ... })`), nunca por clases ni
  estructura del DOM.
- **Páginas:** con `renderApp(path, { fetch })` de `src/mocks` (la app completa, con router en
  memoria, cliente HTTP y `QueryClient` propios). `fetch` es opcional: por defecto responde que la
  API está funcionando; para otro caso, se pasa un `fetch` falso de
  `@web-gastos/api-client/testing`.
- **Componentes y modales:** con `render`. **Hooks:** con `renderHook`.
- **Notificaciones de error:** el `toast` de millo-ui vive en un store global de módulo que
  sobrevive entre tests del mismo archivo, y un toast cerrado no sale del DOM hasta que termina su
  animación de salida (jsdom no las corre). `setupTests.ts` limpia el store después de cada test
  con `resetToasts()` (de `src/mocks`), que necesita el `Toaster` todavía montado: como Vitest
  corre los `afterEach` en orden inverso al de registro, `resetToasts` se registra **después** de
  `cleanup` para correr **antes**. `finishToastAnimations()` dispara `animationend` y
  `webkitAnimationEnd` (jsdom no define `window.AnimationEvent`, así que React escucha el nombre
  con prefijo) para que millo-ui saque el toast del store. Un test que comprueba que un toast "se
  cerró" llama primero a `finishToastAnimations()`.
- **`domain/`, `machines/`, `utils/`:** tests unitarios directos, sin renderizar nada.
- El texto esperado se escribe literal en la aserción (`'Página no encontrada'`), como lo dice la
  spec: comparar contra `ES` no detecta un texto mal escrito. Los datos de prueba van en `mocks/`.
- Nombres en español que describan comportamiento y Arrange / Act / Assert separados por una línea
  en blanco.
- **Coverage mínimo: 80 % global y 90 % en `domain/`, `machines/` y `utils/`** (también los
  privados de una unidad). `yarn test:coverage` falla si no se llega. Quedan afuera del cálculo
  `index.tsx`, los barrels, `types/`, `mocks/` y los tests.

```bash
yarn workspace @web-gastos/shared build && yarn workspace @web-gastos/web test:coverage
```

Los tests del front no necesitan Postgres ni la API levantada. La CI corre ese mismo
`test:coverage` en cada PR, con los mismos umbrales.
