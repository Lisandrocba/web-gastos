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
7. **Acceso a datos:** la app no hace `fetch`; los datos se consumen con los hooks de TanStack
   Query del paquete API compartido del monorepo. **Ese paquete todavía no existe**: lo define la
   HU del cliente HTTP (LIS-13). Hasta entonces, una HU que necesite datos de la API está
   bloqueada por esa.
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

- Se arma con **millo-ui**. Antes de crear un componente o escribir CSS, buscar si ya existe el
  componente, la prop o el token.
- **Prohibido escribir un valor literal** de color, tamaño de fuente, peso, interlineado, radio,
  sombra o espaciado: siempre la custom property correspondiente (`--color-*`, `--font-size-*`,
  `--font-weight-*`, `--line-height-*`, `--border-radius-*`, `--shadow-*`, `--spacing-*`). También
  hay tokens `--opacity-*` y `--duration-*`.
- **Prohibido un `<button>`, `<input>`, `<select>`, `<textarea>` o `<dialog>` nativo**: va el
  componente de millo-ui. Todavía no hay uno para `<textarea>`: si una HU lo necesita, primero se
  agrega a millo-ui.
- El tema claro/oscuro lo resuelve `ThemeSystem` con el CSS `[data-theme=dark]` del paquete: no se
  duplican componentes ni se agrega una prop de tema.
- Las tablas usan TanStack Table estilada con millo-ui; en mobile se muestran como lista de
  tarjetas. (TanStack Table se instala con la primera tabla.)
- Toda pantalla con datos resuelve sus cuatro estados: cargando, vacío, error y con datos.
- Tiene que funcionar en mobile, en tema claro y oscuro, y con teclado: etiquetas en los campos,
  nombre accesible en los botones de ícono y foco visible.
- Montos siempre con `formatMoney` de `@web-gastos/shared`; formularios validados con los schemas
  Zod del mismo paquete.
- Ocultar o deshabilitar acciones según el rol es comodidad, no seguridad: el permiso lo valida la
  API.

### Componentes de millo-ui

Inventario **cerrado** de la versión 1.1.0: son estos 15 y ninguno más. Si se actualiza el paquete,
se actualiza esta tabla en el mismo PR.

| Componente                                 | Variantes                                                                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Alert`                                    | `default`, `accent`, `success`, `warning`, `danger`                                                                                               |
| `Button`                                   | `primary`, `secondary`, `tertiary`, `outline`, `ghost`, `danger`, `dangerSoft` · tamaños `sm`, `md`, `lg` · props `iconOnly`, `icon`, `iconRight` |
| `Card` (+ `CardFooter`)                    | `basic`, `basicImg`, `side`, `item`, `basicFull`, `itemFull` · `CardFooter`: `link`, `cta`, `support`, `text`                                     |
| `Checkbox`                                 | `primary`, `secondary`                                                                                                                            |
| `Icon`                                     | Ver "Iconos"                                                                                                                                      |
| `Input`                                    | `primary`, `secondary`                                                                                                                            |
| `InputGroup` (+ `InputAffix`)              | —                                                                                                                                                 |
| `Modal` (+ `ModalFooter`)                  | tamaños `xs`, `sm`, `md`, `lg`, `cover`, `full`                                                                                                   |
| `RadioButton`                              | `primary`, `secondary`                                                                                                                            |
| `Select` (+ `SelectItem`, `SelectSection`) | `primary`, `secondary`                                                                                                                            |
| `Spinner`                                  | colores `accent`, `current`, `success`, `warning`, `danger`                                                                                       |
| `Switch`                                   | tamaños `sm`, `md`, `lg`                                                                                                                          |
| `Text`                                     | `h1` a `h6`, `bodyBase`, `bodyBaseMedium`, `bodySm`, `bodySmMedium`, `bodyXs`, `bodyXsMedium`                                                     |
| `ThemeSystem`                              | —                                                                                                                                                 |
| `Toaster`                                  | posiciones `bottom-left`, `bottom-center`, `bottom-right`                                                                                         |

### Iconos

Hay solo 9: `arrow-left`, `envelope`, `envelope-open-xmark`, `eye`, `eye-slash`, `globe`,
`person-plus`, `plus`, `trash-bin`. Si hace falta otro, se agrega a millo-ui: no se dibuja un SVG
suelto en la app.

### Componente nuevo: ¿millo-ui o `apps/web`?

- **A millo-ui** si sirve en cualquier app: Divider, Progress, Badge/Chip, Avatar, Link, Breadcrumb,
  primitivas de tabla, iconos.
- **A `src/components`** si sabe algo del dominio de Web Gastos: AppShell, Sidebar, NavItem, Topbar,
  MetricCard, MovementRow, DataTable (envuelve TanStack Table).
- **Regla de las tres veces:** nace en `apps/web` y se promueve a millo-ui recién cuando aparece por
  tercera vez.

El porqué y cómo iterar contra el repo local de millo-ui están en el
[ADR 0013](../../docs/adr/0013-donde-viven-los-componentes-de-ui.md).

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
- **Páginas:** con `renderApp(path)` de `src/mocks` (la app completa, con router en memoria y
  `QueryClient` propios).
- **Componentes y modales:** con `render`. **Hooks:** con `renderHook`.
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

Los tests del front no necesitan Postgres ni la API levantada.
