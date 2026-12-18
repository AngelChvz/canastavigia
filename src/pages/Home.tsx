import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CalendarRange,
  Database,
  ExternalLink,
  Gauge,
  GitBranch,
  MapPin,
  Package,
  Shapes,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { OverallIndexArea } from '../components/charts';
import { Card, Callout, LinkCard, SectionTitle, Stat } from '../components/ui';
import { CHAPTERS, useProgressContext } from '../lib/chapters';
import {
  analysis,
  clusterColor,
  clusterCounts,
  clusterName,
  downloadUrl,
  REPO_URL,
  scenario,
  SOURCE_URL,
} from '../lib/data';
import { monthShort, numberDec, numberInt, percent } from '../lib/format';

export function HomePage() {
  const progress = useProgressContext();
  const reduce = useReducedMotion();
  const k = analysis.meta.recommendedK;
  const base = scenario('base');
  const labels = base.kmeans.byK[String(k)].labels;
  const counts = clusterCounts(labels, k);
  const silhouetteMax = Math.max(...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((kk) => base.kmeans.byK[String(kk)].silhouette));
  const k4Sil = base.kmeans.byK[String(k)].silhouette;
  const robustK2 = scenario('robust').kmeans.byK['2'].silhouette;
  const baseK2 = base.kmeans.byK['2'].silhouette;
  const stableCount = analysis.sensitivity.productAssignments.filter((p) => p.stable).length;
  const chapters = CHAPTERS.filter((c) => c.id !== 'inicio');
  const accents = ['#D9774F', '#E8A33D', '#1F6F54'];
  const seasonMax = analysis.seasonality.reduce((a, b) => (b.value > a.value ? b : a));
  const peakMonth = monthShort(seasonMax.month);
  const peakMonthLabel = peakMonth.charAt(0).toUpperCase() + peakMonth.slice(1);

  return (
    <div className="space-y-16 lg:space-y-20">
      {/* HERO */}
      <section className="relative overflow-x-clip">
        <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[11.5px] font-medium text-forest shadow-sm backdrop-blur"
            >
              <Sparkles size={13} className="text-harvest" />
              Caso 4 · Machine Learning no supervisado
              <span className="h-1 w-1 rounded-full bg-muted/50" />
              <span className="font-mono text-[10.5px] text-muted">2024 — 2026</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="font-display text-[54px] font-semibold leading-[0.93] tracking-[-0.045em] text-forest sm:text-[68px] lg:text-[78px]"
            >
              Canasta<span className="relative inline-block text-terracotta">Vigía<svg className="absolute -bottom-2 left-0 w-full" height="10" viewBox="0 0 220 10" preserveAspectRatio="none" aria-hidden="true"><path d="M3 7.5C46 2 122 2 217 5.5" fill="none" stroke="#E8A33D" strokeWidth="3.5" strokeLinecap="round" /></svg></span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-6 max-w-xl font-display text-[20px] font-medium leading-snug text-forest/85 sm:text-[24px]"
            >
              Monitoreo estacional de precios y volatilidad de la canasta básica.
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="mt-4 max-w-xl text-[15px] leading-7 text-muted"
            >
              Un recorrido interactivo por <strong className="font-semibold text-ink">7,464 precios reales</strong> del Mercado
              Modelo de Piura. Convertimos series de precios en patrones de volatilidad y aplicamos K-Means, AGNES y KNN para
              identificar qué productos forman la canasta esencial… y qué tan estables son esos grupos cuando hay outliers.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              className="mt-7 flex flex-wrap items-center gap-3"
            >
              <Link to="/contexto" className="btn-primary px-5 py-3 text-[14.5px]">
                Iniciar recorrido <ArrowRight size={16} />
              </Link>
              <Link to="/clustering" className="btn-secondary px-5 py-3 text-[14.5px]">
                <BarChart3 size={16} className="text-leaf" /> Explorar clustering
              </Link>
            </motion.div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13} className="text-terracotta" /> Mercado Modelo de Piura
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarRange size={13} className="text-leaf" /> ene 2024 — mar 2026
              </span>
              <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-leaf hover:underline">
                Datos abiertos ODC-BY <ExternalLink size={11} />
              </a>
            </div>
          </div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="relative mx-auto w-full max-w-[520px]"
          >
            <div className="absolute -inset-3 -z-10 rounded-[40px] bg-gradient-to-br from-sage/25 via-cream to-harvest/20 blur-xl sm:-inset-5" />
            <div className="card relative overflow-hidden p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="eyebrow mb-1">Índice mensual minorista</div>
                  <div className="font-display text-lg font-semibold text-forest">Pulso de la canasta</div>
                </div>
                <span className="chip bg-leaf/10 text-leaf">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-leaf" /> base 100
                </span>
              </div>
              <div className="mt-2">
                <OverallIndexArea height={220} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-line pt-4">
                <div className="rounded-xl bg-cream/80 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">Pico estacional</div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-forest">{peakMonthLabel}</div>
                  <div className="font-mono text-[10.5px] text-muted">índice {numberDec(seasonMax.value, 1)}</div>
                </div>
                <div className="rounded-xl bg-cream/80 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">Productos</div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-forest">51</div>
                  <div className="font-mono text-[10.5px] text-muted">8 categorías</div>
                </div>
                <div className="rounded-xl bg-cream/80 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">Grupos (K=4)</div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-forest">4</div>
                  <div className="font-mono text-[10.5px] text-muted">patrones</div>
                </div>
              </div>
            </div>

            <motion.div
              animate={reduce ? undefined : { y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 5.5, ease: 'easeInOut' }}
              className="absolute -left-3 -top-4 hidden rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur sm:block"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest text-cream">
                  <Database size={14} />
                </span>
                <div>
                  <div className="font-mono text-[13px] font-medium leading-none text-forest">7,464</div>
                  <div className="mt-1 text-[10px] text-muted">precios observados</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={reduce ? undefined : { y: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 6.5, ease: 'easeInOut' }}
              className="absolute -bottom-5 -right-2 hidden rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur sm:block"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-harvest/20 text-[#9b6512]">
                  <ShieldAlert size={14} />
                </span>
                <div>
                  <div className="text-[11px] font-semibold leading-none text-forest">Silueta +{percent((robustK2 - baseK2) / baseK2, 0)}</div>
                  <div className="mt-1 text-[10px] text-muted">al tratar outliers (K=2)</div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* KPIs */}
      <section aria-label="Indicadores del dataset" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={Database} label="Observaciones" value={numberInt(analysis.kpis.rows)} hint={`${analysis.kpis.dates} fechas de registro`} accent="forest" />
        <Stat icon={Package} label="Productos" value={analysis.kpis.products} hint="seguidos en 15 cortes mensuales" accent="sage" />
        <Stat icon={Shapes} label="Categorías" value={analysis.kpis.categories} hint="de frutas a agro-industriales" accent="harvest" />
        <Stat icon={CalendarRange} label="Meses cubiertos" value={analysis.kpis.months} hint="ene 2024 — mar 2026" accent="terracotta" />
      </section>

      {/* ROUTE */}
      <section>
        <SectionTitle
          eyebrow="Micro-LMS · aprendizaje guiado"
          title="Tu ruta por el Caso 4"
          subtitle="Siete capítulos con progreso guardado en tu navegador. Cada etapa responde una pregunta del caso y termina en un laboratorio interactivo."
          right={
            <span className="chip bg-forest/8 text-forest">
              {progress.completed}/{progress.total} capítulos visitados
            </span>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {chapters.map((c, idx) => (
            <LinkCard
              key={c.id}
              to={c.path}
              num={c.num}
              title={c.label}
              text={c.intro}
              icon={c.icon}
              accent={accents[idx % accents.length]}
              visited={progress.isVisited(c.id)}
            />
          ))}
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <section>
        <SectionTitle
          eyebrow="Hallazgos clave"
          title="Lo que los datos ya nos están diciendo"
          subtitle="Resultados del pipeline reproducible sobre el escenario base, con K recomendado = 4. Puedes cambiarlos y explorarlos en los capítulos interactivos."
        />
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="flex flex-col p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf/10 text-leaf">
                <GitBranch size={19} />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">K-Means · K=4</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-forest">Cuatro patrones de volatilidad</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-muted">
              La canasta se separa en un núcleo estable de {counts[0]} productos y tres grupos con dinámicas distintas.
            </p>
            <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full">
              {counts.map((count, c) => (
                <div key={c} style={{ width: `${(count / analysis.products.length) * 100}%`, backgroundColor: clusterColor(c) }} title={`${clusterName(c, k)}: ${count}`} />
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {counts.map((count, c) => (
                <div key={c} className="flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-2 text-ink/80">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: clusterColor(c) }} />
                    {clusterName(c, k)}
                  </span>
                  <span className="font-mono text-muted">{count}</span>
                </div>
              ))}
            </div>
            <Link to="/clustering" className="mt-auto pt-5 text-xs font-semibold text-leaf hover:underline">
              Abrir laboratorio de clustering →
            </Link>
          </Card>

          <Card className="flex flex-col p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-harvest/15 text-[#9b6512]">
                <Gauge size={19} />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Codo + Silueta</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-forest">K=4: el mejor equilibrio</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-muted">
              El codo de la inercia se ubica en K=4 y AGNES Ward también maximiza su silueta ahí. K-Means obtiene una silueta
              casi idéntica al máximo.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Silueta K=4</div>
                <div className="mt-1 font-display text-2xl font-semibold text-forest">{numberDec(k4Sil, 3)}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Máx. K-Means (K=2)</div>
                <div className="mt-1 font-display text-2xl font-semibold text-forest/70">{numberDec(silhouetteMax, 3)}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Codo</div>
                <div className="mt-1 font-display text-lg font-semibold text-forest">K = {base.meta.elbowK}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] uppercase tracking-[0.12em] text-muted">AGNES Ward máx.</div>
                <div className="mt-1 font-display text-lg font-semibold text-forest">K = {base.meta.agnesWardSilhouetteK}</div>
              </div>
            </div>
            <Link to="/clustering" className="mt-auto pt-5 text-xs font-semibold text-leaf hover:underline">
              Comparar K-Means y AGNES →
            </Link>
          </Card>

          <Card className="flex flex-col p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta/12 text-terracotta">
                <TrendingUp size={19} />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Sensibilidad · Anti-IA</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-forest">Los outliers mueven la frontera</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-muted">
              La estructura gruesa (K=2) resiste: su silueta sube de {numberDec(baseK2, 3)} a {numberDec(robustK2, 3)} al eliminar
              atípicos. Pero la partición fina K=4 es frágil: solo {stableCount} de 51 productos permanecen en el mismo grupo.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Outliers retail</div>
                <div className="mt-1 font-display text-2xl font-semibold text-terracotta">{analysis.outliers.retail}</div>
                <div className="text-[10.5px] text-muted">en {analysis.outliers.productsWithRetailOutliers} productos</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Estables en K=4</div>
                <div className="mt-1 font-display text-2xl font-semibold text-forest">{stableCount}/51</div>
                <div className="text-[10.5px] text-muted">en los 3 escenarios</div>
              </div>
            </div>
            <Link to="/sensibilidad" className="mt-auto pt-5 text-xs font-semibold text-leaf hover:underline">
              Ver análisis de sensibilidad →
            </Link>
          </Card>
        </div>
      </section>

      {/* Source strip */}
      <section>
        <Callout variant="insight" title="Datos abiertos, análisis reproducible" className="sm:p-6">
          <p className="max-w-4xl">
            Todo el caso se calcula a partir de <strong>{analysis.meta.datasetName}</strong> (licencia {analysis.meta.license}). Los
            scripts de análisis, el dataset y la aplicación viven en un repositorio público de GitHub; no hay servidores ni
            bases de datos externas.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
            <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-leaf hover:underline">
              Portal de datos abiertos <ExternalLink size={12} />
            </a>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-leaf hover:underline">
              Repositorio en GitHub <ExternalLink size={12} />
            </a>
            <a href={downloadUrl('mimercado_dataset.csv')} className="inline-flex items-center gap-1.5 text-leaf hover:underline" download>
              Descargar dataset CSV
            </a>
          </div>
        </Callout>
      </section>
    </div>
  );
}
