# CanastaVigía

**Caso 4 · Monitoreo estacional de precios y volatilidad de la canasta básica**

[![Sitio en vivo](https://img.shields.io/badge/sitio_en_vivo-GitHub_Pages-0E3B32?logo=github&logoColor=white)](https://angelchvz.github.io/canastavigia/)
[![Deploy a GitHub Pages](https://github.com/AngelChvz/canastavigia/actions/workflows/deploy.yml/badge.svg)](https://github.com/AngelChvz/canastavigia/actions/workflows/deploy.yml)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Vite 7](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Datos ODC-BY](https://img.shields.io/badge/datos-ODC--BY-E8A33D)](https://opendatacommons.org/licenses/by/)

Aplicación web estática e interactiva que convierte **7,464 precios** del Mercado Modelo de Piura en una tipología de volatilidad para **51 productos** de la canasta básica. Es un micro-LMS de siete capítulos, sin backend ni autenticación: todo el análisis corre en el navegador a partir de un pipeline reproducible en Node.js.

**[Abrir CanastaVigía en vivo](https://angelchvz.github.io/canastavigia/)** · **[Repositorio en GitHub](https://github.com/AngelChvz/canastavigia)**

![Portada de CanastaVigía](docs/preview.png)

## Contenido

- [El caso y la respuesta](#el-caso-y-la-respuesta)
- [Recorrido del sitio](#recorrido-del-sitio)
- [Metodología](#metodología)
  - [1. Datos y calidad](#1-datos-y-calidad)
  - [2. Features de volatilidad](#2-features-de-volatilidad)
  - [3. Escenarios de outliers](#3-escenarios-de-outliers)
  - [4. Algoritmos](#4-algoritmos)
- [Stack y estructura](#stack-y-estructura)
- [Reproducir localmente](#reproducir-localmente)
- [Despliegue y verificación](#despliegue-y-verificación)
- [Materiales descargables](#materiales-descargables)
- [Limitaciones](#limitaciones)
- [Fuente, licencia y autoría](#fuente-licencia-y-autoría)

## El caso y la respuesta

El caso pide agrupar e identificar productos agrícolas esenciales según sus patrones de volatilidad comercial, justificar el número de grupos **K**, comparar K-Means con AGNES y validar con KNN, y finalmente poner a prueba la robustez frente a valores atípicos.

- **K recomendado = 4.** El codo de inercia de K-Means se ubica en K=4 (inercia 97.2), K-Means obtiene una silueta de 0.369 —cerca del máximo de 0.377 en K=2— y AGNES Ward maximiza su silueta justamente en K=4 (0.358). Con K=4 se obtienen cuatro perfiles interpretables para el monitoreo.
- **Tipología base (K-Means, escenario A):**

  | Grupo | Nombre | Productos | Señal principal |
  | --- | --- | ---: | --- |
  | 0 | Canasta estable | 25 | Menor CV y volatilidad semanal; pocos picos. Es la canasta esencial de comportamiento más predecible. |
  | 1 | Volatilidad estacional | 14 | Componente estacional marcado (+46.9% en promedio). |
  | 2 | Volatilidad de corto plazo | 9 | Alta volatilidad semanal y mayorista, con picos frecuentes. |
  | 3 | Casos extremos | 3 | Leche fresca, Limón sutil bolsa y Mango edward: dispersión y rango extremos. |

- **Validación entre modelos (K=4, escenario base):** K-Means y AGNES Ward coinciden con ARI 0.827 y NMI 0.834; KNN (supervisado, validación leave-one-out con 1 vecino) alcanza 94.1% de accuracy y macro-F1 0.940 sobre las etiquetas de K-Means.
- **La advertencia de robustez:** la estructura gruesa de **K=2** sobrevive al tratamiento de outliers (ARI 0.918 al winsorizar y 0.838 al eliminarlos; la silueta de K-Means sube de 0.377 a 0.522). La partición fina de **K=4** es frágil: solo **18 de 51** productos permanecen en el mismo grupo en los tres escenarios y el ARI de K-Means frente al escenario base cae a 0.373 (winsorizado) y 0.223 (robusto). Por eso el sitio reporta ambas granularidades: K=2 como alerta robusta y K=4 como tipología operativa exploratoria.

## Recorrido del sitio

| Capítulo | Ruta | Contenido |
| --- | --- | --- |
| 01 Portada | `#/inicio` | Panorama del caso, KPIs, ruta de capítulos y hallazgos clave. |
| 02 Contexto | `#/contexto` | Problema sistémico, preguntas analíticas, dataset oficial, roles de K-Means/AGNES/KNN y enfoque anti-IA. |
| 03 Datos | `#/datos` | Explorador de los 51 productos: serie minorista vs. mayorista, indicadores, comparativa por categoría, estacionalidad y calidad/cobertura. |
| 04 Metodología | `#/metodologia` | Pipeline de 6 etapas, 6 features, transformaciones, escenarios de outliers, elección de K y reproducibilidad. |
| 05 Clustering | `#/clustering` | Laboratorio interactivo: escenario A/B/C, K de 2 a 10, modelo K-Means / AGNES Ward / AGNES Average, codo, silueta, mapa PCA, dendrograma y tabla por producto. |
| 06 Sensibilidad | `#/sensibilidad` | Comparativa de los tres escenarios, ARI/NMI, productos estables (18/51) y trazabilidad de los 24 y 27 productos que cambian de grupo. |
| 07 Conclusiones | `#/conclusiones` | Perfiles de la canasta esencial, evidencia de K, recomendaciones, limitaciones, descargas y reporte imprimible. |

El progreso de lectura se guarda en `localStorage` del navegador. No hay cuentas, servidor ni base de datos.

## Metodología

### 1. Datos y calidad

- **Fuente:** *Precios mayorista y minorista del Mercado Modelo de Piura*, Gobierno Regional de Piura — Dirección Regional de Agricultura, publicado en [Datos Abiertos del Perú](https://www.datosabiertos.gob.pe/dataset/precios-mayorista-y-minorista-del-mercado-modelo-de-piura-gobierno-regional-piura) bajo licencia **ODC-BY**.
- **Cobertura:** 7,464 observaciones, 51 productos, 8 categorías, 15 cortes mensuales, 25 meses (8 ene 2024 – 13 mar 2026), 151 fechas.
- **Limpieza:** 9 precios minoristas y 8 mayoristas en cero se tratan como faltantes (17 en total); 0 celdas nulas y 0 duplicados producto-fecha. No se imputan precios; los retornos se normalizan a ventanas de 7 días. Tres productos tienen cobertura minorista parcial: Leche evaporada (azul) 400 g (56 obs.), Leche reconstituida (azul) 395 gr (95 obs.) y Mango edward (78 obs.).

### 2. Features de volatilidad

Seis métricas relativas por producto, comparables entre unidades heterogéneas (kilo, litro, unidad, malla, etc.):

| Feature | Definición | Transformación |
| --- | --- | --- |
| `cvRetail` | CV del precio minorista (desviación / media) | z-score |
| `volRetail` | Desviación estándar de retornos logarítmicos minoristas semanales | z-score |
| `spikeRate` | Proporción de retornos semanales > 3.5 MAD robustas | `sqrt(x)` + z-score |
| `rangeRatio` | Cociente p90 / p10 del precio minorista | `ln(x)` + z-score |
| `seasonalAmp` | Amplitud (escala log) del componente mensual sin tendencia | z-score |
| `volWholesale` | Desviación estándar de retornos logarítmicos mayoristas semanales | z-score |

La tendencia anual se muestra como contexto, pero **no entra** en el clustering para no mezclar nivel de crecimiento con volatilidad. El PCA 2D se usa solo para visualizar y no participa en la asignación de grupos.

### 3. Escenarios de outliers

Los atípicos se detectan por producto y canal sobre el log-precio: residuo respecto a una mediana móvil centrada (ventana de 5 observaciones) y umbral `máx(0.07, 3.5 × 1.4826 × MAD)`. El escenario base marca **122 observaciones minoristas y 154 mayoristas** como atípicas. Todo el pipeline se ejecuta tres veces:

| Escenario | Tratamiento | Codo | Silueta máx. K-Means | Silueta K-Means K=4 | ARI K-Means K=4 vs. base |
| --- | --- | ---: | ---: | ---: | ---: |
| **A · Base** | Todas las observaciones válidas; se conservan los picos | K=4 | 0.377 (K=2) | 0.369 | — |
| **B · Winsorizado** | Recorte al p5–p95 de cada producto y canal | K=5 | 0.459 (K=2) | 0.346 | 0.373 |
| **C · Robusto** | Se eliminan las observaciones atípicas | K=4 | 0.522 (K=2) | 0.311 | 0.223 |

### 4. Algoritmos

- **K-Means** (no supervisado, agrupa): inicialización k-means++, 60 reinicios aleatorios, máximo 250 iteraciones, semilla fija y distancia euclidiana sobre features estandarizadas. Se evalúa K = 2…10 con inercia (codo), silueta y tamaños de grupo.
- **AGNES** (no supervisado, jerarquía): aglomerativo *bottom-up* con enlace **Ward** (principal) y **Average** (comparación). Se reportan dendrograma, correlación cofenética (Ward 0.531 · Average 0.809 en el escenario base) y ARI/NMI frente a K-Means.
- **KNN** (supervisado, valida): clasifica cada producto con las etiquetas de K-Means como objetivo, validación cruzada leave-one-out y barrido de vecinos k' ∈ {1, 3, 5, 7, 9}. No descubre grupos por sí solo; mide qué tan separables son las etiquetas. En K=4 base selecciona 1 vecino: accuracy 94.1%, macro-F1 0.940.

Todo el pipeline está implementado en JavaScript puro (sin librerías de ML) en `analysis/analyze.mjs`, con salida determinista para los mismos datos y semilla (el campo `meta.generatedAt` registra la fecha de ejecución).

## Stack y estructura

Vite 7 · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Framer Motion · lucide-react · React Router (`HashRouter`) · GitHub Pages.

```text
canastavigia/
├─ .github/workflows/deploy.yml   # build + deploy a GitHub Pages
├─ analysis/analyze.mjs           # pipeline EDA, features, outliers, clustering, KNN y sensibilidad
├─ data/raw/                      # dataset y formatos originales (CSV, XLSX, DOCX)
├─ public/descargas/              # materiales descargables desde el sitio
├─ src/
│  ├─ components/                 # Layout, UI, gráficos Recharts, dendrograma SVG
│  ├─ data/analysis.json          # resultados generados que consume la app
│  ├─ lib/                        # acceso a datos, capítulos/progreso, formato
│  ├─ pages/                      # 7 capítulos del recorrido
│  └─ index.css                   # tema "Cosecha y datos" + estilos de impresión
├─ docs/preview.png               # captura de portada
└─ package.json
```

## Reproducir localmente

Requiere **Node.js 22 o superior** y npm.

```bash
npm install
npm run analyze   # regenera src/data/analysis.json y public/descargas/
npm run dev       # servidor de desarrollo en http://localhost:5173/canastavigia/
npm run build     # chequeo TypeScript + build estático en dist/
npm run preview   # sirve dist/ localmente
```

El análisis es reproducible desde el CSV original en `data/raw/mimercado_dataset.csv`; no se necesita Python ni conexión a servicios externos.

## Despliegue y verificación

El push a `main` dispara `.github/workflows/deploy.yml`: instala con `npm ci`, ejecuta `npm run build` y publica `dist/` con las acciones oficiales de GitHub Pages. El sitio se sirve en:

**https://angelchvz.github.io/canastavigia/**

La navegación usa `HashRouter`, por lo que los enlaces directos como `https://angelchvz.github.io/canastavigia/#/clustering` funcionan sin configuración de servidor.

Comprobaciones del proyecto:

- `npm run build` compila TypeScript sin errores y genera el sitio estático en `dist/`.
- `npm run analyze` reproduce los mismos resultados numéricos desde `data/raw/mimercado_dataset.csv` (solo cambia la marca de tiempo `meta.generatedAt`).
- El workflow de GitHub Pages termina en verde y el sitio público sirve los assets del último build.
- El sitio no requiere backend, base de datos ni variables de entorno: el progreso de lectura vive solo en `localStorage`.

## Materiales descargables

Disponibles desde el capítulo de conclusiones y en `public/descargas/`:

| Archivo | Contenido |
| --- | --- |
| `mimercado_dataset.csv` | Dataset original (7,464 filas). |
| `resultados-caso4.json` | Resultados completos del pipeline (versión legible y `.min.json`). |
| `features-y-clusters.csv` | Tabla plana por producto con features y clusters K=4. |
| `diccionario-precios.xlsx` | Diccionario oficial de variables de la fuente. |
| `metadatos-productos.docx` | Formato oficial de metadatos de productos. |
| `caso-caso4.docx` | Brief original del caso. |

El capítulo de conclusiones incluye un botón **Imprimir / guardar PDF** con estilos de impresión que ocultan la navegación y los controles.

## Limitaciones

- **Sin variables climáticas:** los picos de precio funcionan como *proxy* de posibles anomalías de oferta; no demuestran causalidad climática.
- **Unidades heterogéneas:** el análisis usa métricas relativas y no compara niveles absolutos de precio entre productos.
- **Frecuencia irregular y cobertura parcial:** tres productos tienen menos observaciones minoristas; no se imputan precios.
- **Clusters descriptivos:** los nombres de los grupos son interpretaciones basadas en la volatilidad media, no etiquetas *ground truth*.
- **Decisiones de diseño:** el umbral de atípicos, las seis features y el rango K=2…10 son elecciones metodológicas; los tres escenarios las ponen a prueba, pero no agotan todos los diseños posibles.

## Fuente, licencia y autoría

- **Datos:** Gobierno Regional de Piura — Dirección Regional de Agricultura, *Precios mayorista y minorista del Mercado Modelo de Piura*, licencia **Open Data Commons Attribution License (ODC-BY)**. Al reutilizar los datos, cita la fuente original.
- **Proyecto:** CanastaVigía, desarrollado por [AngelChvz](https://github.com/AngelChvz) con fines educativos y de monitoreo. El análisis y la aplicación son abiertos y reproducibles; los datos conservan su licencia original.
