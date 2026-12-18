import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CloudSun,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  FileText,
  Gauge,
  GitBranch,
  Info,
  Layers,
  Printer,
  RefreshCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChapterShell } from '../components/ChapterShell';
import { Callout, Card, SectionTitle } from '../components/ui';
import {
  analysis,
  clusterColor,
  clusterCounts,
  clusterName,
  downloadUrl,
  formatFeature,
  REPO_URL,
  scenario,
  SOURCE_URL,
} from '../lib/data';
import { useProgressContext } from '../lib/chapters';
import { numberDec, numberInt, percent } from '../lib/format';

const BLURBS = [
  'Precios que se mueven poco y de forma predecible: el núcleo estable de la canasta básica.',
  'Productos con un componente estacional marcado; sus precios suben y bajan con el calendario agrícola.',
  'Alta volatilidad semanal y mayorista, con picos frecuentes y sin una estacionalidad dominante.',
  'Tres productos con dispersión y rango extremos; su comportamiento atípico exige seguimiento individual.',
];

const RECOMMENDATIONS = [
  {
    icon: Layers,
    color: '#1F6F54',
    title: 'Monitoreo diferenciado',
    text: 'Prioriza revisión semanal en los grupos de volatilidad alta y de corto plazo; quincenal en el estacional; mensual en la canasta estable.',
  },
  {
    icon: ShieldCheck,
    color: '#E8A33D',
    title: 'Doble granularidad',
    text: 'Usa K=2 como alerta robusta de dos niveles (baja vs. alta volatilidad) y K=4 como tipología operativa exploratoria, no como verdad definitiva.',
  },
  {
    icon: ShieldAlert,
    color: '#D9774F',
    title: 'Protocolo de atípicos',
    text: 'Valida y documenta precios extremos antes de reestimar. Recalcula siempre con y sin tratamiento (escenarios A/B/C) y reporta cuánto cambian los grupos.',
  },
  {
    icon: CloudSun,
    color: '#3A7CA5',
    title: 'Enriquecer los datos',
    text: 'Incorpora clima, volúmenes de ingreso y frecuencias más altas para pasar de un proxy de picos a evidencia causal de choques de oferta.',
  },
];

const DOWNLOADS = [
  { file: 'mimercado_dataset.csv', label: 'Dataset original', desc: '7,464 precios minoristas y mayoristas · 51 productos', icon: FileSpreadsheet, color: '#1F6F54' },
  { file: 'resultados-caso4.json', label: 'Resultados completos', desc: 'Features, escenarios, clustering, KNN y sensibilidad', icon: FileJson, color: '#E8A33D' },
  { file: 'features-y-clusters.csv', label: 'Features y clusters (CSV)', desc: 'Tabla plana por producto · K=4 K-Means y AGNES Ward', icon: FileSpreadsheet, color: '#3A7CA5' },
  { file: 'diccionario-precios.xlsx', label: 'Diccionario de precios', desc: 'Definición oficial de variables del dataset', icon: FileSpreadsheet, color: '#7FA86A' },
  { file: 'metadatos-productos.docx', label: 'Metadatos de productos', desc: 'Formato oficial de metadatos de la fuente', icon: FileText, color: '#D9774F' },
  { file: 'caso-caso4.docx', label: 'Caso 4 original', desc: 'Brief del caso con la consigna del proyecto', icon: FileText, color: '#6B5B95' },
];

export function ConclusionsPage() {
  const progress = useProgressContext();
  const k = analysis.meta.recommendedK;
  const base = scenario('base');
  const robust = scenario('robust');
  const labels = base.kmeans.byK[String(k)].labels;
  const counts = clusterCounts(labels, k);
  const comp = base.comparison.byK[String(k)];
  const knn = base.knn.byK[String(k)];
  const km = base.kmeans.byK[String(k)];
  const k2 = base.kmeans.byK['2'];
  const stableCount = analysis.sensitivity.productAssignments.filter((p) => p.stable).length;
  const pairW = analysis.sensitivity.pairs.find((p) => p.to === 'winsor')!;
  const pairR = analysis.sensitivity.pairs.find((p) => p.to === 'robust')!;
  const complete = progress.completed >= progress.total;

  const clusters = Array.from({ length: k }, (_, c) => {
    const ids = labels.map((l, i) => (l === c ? i : -1)).filter((i) => i >= 0);
    const feats = ids.map((i) => base.products[i].features);
    const avg = (fn: (f: (typeof feats)[number]) => number) =>
      feats.length ? feats.reduce((s, f) => s + fn(f), 0) / feats.length : 0;
    return {
      cluster: c,
      ids,
      cv: avg((f) => f.cvRetail),
      vol: avg((f) => f.volRetail),
      spike: avg((f) => f.spikeRate),
      seasonal: Math.exp(avg((f) => f.seasonalAmp)) - 1,
    };
  });

  return (
    <ChapterShell
      chapterId="conclusiones"
      title="De los grupos a la decisión"
      intro="Cerramos el caso respondiendo qué productos forman la canasta esencial, cuánto podemos confiar en los grupos y cómo llevar este análisis a una rutina de monitoreo. Todo el material queda disponible para descargar."
      right={
        <div data-print="hide" className="flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="btn-primary px-4 py-2.5 text-[13px] print:hidden">
            <Printer size={15} /> Imprimir / guardar PDF
          </button>
        </div>
      }
    >
      <div className="space-y-10">
        {/* Answer */}
        <section>
          <SectionTitle
            eyebrow={`Respuesta al caso · escenario base · ${k} patrones`}
            title="La canasta esencial está en el grupo más estable"
            subtitle="Con K=4, K-Means identifica cuatro tipologías. El grupo 0 —25 productos de bajo CV, baja volatilidad semanal y poca frecuencia de picos— concentra la canasta esencial de comportamiento más predecible."
          />
          <div className="grid gap-4 lg:grid-cols-2">
            {clusters.map((c) => (
              <Card key={c.cluster} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: clusterColor(c.cluster) }} />
                    <h3 className="font-display text-[18px] font-semibold text-forest">{clusterName(c.cluster, k)}</h3>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium"
                    style={{
                      backgroundColor: `${clusterColor(c.cluster)}18`,
                      color: clusterColor(c.cluster) === '#E8A33D' ? '#8a5a0c' : clusterColor(c.cluster),
                    }}
                  >
                    {c.ids.length} productos
                  </span>
                </div>
                <p className="mt-2 text-[13px] leading-6 text-muted">
                  {BLURBS[c.cluster] ?? 'Grupo definido por su nivel promedio de volatilidad.'}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: 'CV minorista', value: formatFeature('cvRetail', c.cv) },
                    { label: 'Vol. semanal', value: formatFeature('volRetail', c.vol) },
                    { label: 'Picos', value: formatFeature('spikeRate', c.spike) },
                    { label: 'Estacionalidad', value: formatFeature('seasonalAmp', Math.log(1 + c.seasonal)) },
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl bg-cream/80 px-2.5 py-2">
                      <div className="text-[9px] font-medium uppercase tracking-[0.08em] text-muted">{m.label}</div>
                      <div className="mt-0.5 font-mono text-[12px] font-medium text-forest">{m.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-3.5">
                  {c.ids.map((id) => (
                    <span key={id} className="rounded-lg bg-white px-2 py-1 text-[11px] text-ink/80 ring-1 ring-line">
                      {analysis.products[id].name}
                    </span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
          <Callout variant="insight" title="Cómo leer la canasta esencial" className="mt-4 sm:p-5">
            El grupo 0 es el de <strong>menor volatilidad media</strong> (CV {formatFeature('cvRetail', clusters[0].cv)},
            volatilidad semanal {formatFeature('volRetail', clusters[0].vol)}). No significa que sus precios nunca cambien, sino
            que sus variaciones son más pequeñas y predecibles. En paralelo, K=2 resume la canasta en dos macro-niveles (baja vs.
            alta volatilidad) y es la lectura más robusta frente a outliers.
          </Callout>
        </section>

        {/* K justification & validation */}
        <section>
          <SectionTitle
            eyebrow="Validez del hallazgo"
            title="¿Por qué K=4 y cuánto lo respaldan los modelos?"
            subtitle="La decisión de K combina tres criterios; la consistencia entre modelos y la validación supervisada miden si los grupos son separables."
          />
          <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf/10 text-leaf">
                  <Target size={17} />
                </span>
                <h3 className="font-display text-[17px] font-semibold text-forest">Evidencia para K = {k}</h3>
              </div>
              <ul className="mt-4 space-y-3">
                <li className="flex items-start gap-2.5 text-[12.5px] leading-5.5 text-ink/80">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold text-ink">Codo de inercia:</strong> K=4 (inercia{' '}
                    {numberDec(km.inertia, 1)}). A partir de aquí la ganancia marginal de añadir grupos se reduce.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-[12.5px] leading-5.5 text-ink/80">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold text-ink">Silueta K-Means:</strong> K=4 obtiene{' '}
                    {numberDec(km.silhouette, 3)}, muy cerca del máximo de {numberDec(base.meta.silhouetteMax, 3)} en K=2.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-[12.5px] leading-5.5 text-ink/80">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold text-ink">AGNES Ward:</strong> su silueta también maximiza en K=4 (
                    {numberDec(base.meta.agnesWardSilhouetteMax, 3)}), y su partición coincide con K-Means (ARI{' '}
                    {numberDec(comp.ariKmWard, 3)} · NMI {numberDec(comp.nmiKmWard, 3)}).
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-[12.5px] leading-5.5 text-ink/80">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold text-ink">Interpretabilidad:</strong> cuatro perfiles accionables con
                    tamaños {counts.join(' / ')} y nombres claros para monitoreo.
                  </span>
                </li>
              </ul>
              <div className="mt-4 rounded-xl bg-cream/80 p-3.5 text-[11.5px] leading-5 text-muted">
                K=2 maximiza la silueta, pero solo separa dos niveles gruesos. K=4 añade la granularidad operativa que pide el
                caso, con una cohesión interna muy similar.
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-harvest/15 text-[#8a5a0c]">
                  <Gauge size={17} />
                </span>
                <h3 className="font-display text-[17px] font-semibold text-forest">Concordancia entre modelos y validación</h3>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-cream/80 p-3.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">K-Means ↔ AGNES Ward</div>
                  <div className="mt-1.5 font-display text-[24px] font-semibold leading-none text-forest">
                    {numberDec(comp.ariKmWard, 3)}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">ARI · NMI {numberDec(comp.nmiKmWard, 3)}</div>
                </div>
                <div className="rounded-2xl bg-cream/80 p-3.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">KNN · validación LOO</div>
                  <div className="mt-1.5 font-display text-[24px] font-semibold leading-none text-forest">
                    {percent(knn.accuracy, 1)}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">accuracy · macro-F1 {numberDec(knn.macroF1, 3)}</div>
                </div>
                <div className="rounded-2xl bg-cream/80 p-3.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
                    K-Means ↔ AGNES Average
                  </div>
                  <div className="mt-1.5 font-display text-[24px] font-semibold leading-none text-forest">
                    {numberDec(comp.ariKmAver, 3)}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">
                    ARI · Average cofenética {numberDec(base.agnes.average.cophenetic, 3)}
                  </div>
                </div>
                <div className="rounded-2xl bg-cream/80 p-3.5">
                  <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
                    AGNES Ward · cofenética
                  </div>
                  <div className="mt-1.5 font-display text-[24px] font-semibold leading-none text-forest">
                    {numberDec(base.agnes.ward.cophenetic, 3)}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">
                    Average preserva mejor distancias ({numberDec(base.agnes.average.cophenetic, 3)})
                  </div>
                </div>
              </div>
              <p className="mt-4 text-[12px] leading-5.5 text-muted">
                KNN usa las etiquetas de K-Means como objetivo supervisado: un accuracy de {percent(knn.accuracy, 1)} indica que
                los grupos son separables con {knn.neighbors} vecino{knn.neighbors === 1 ? '' : 's'} en el espacio de features. No
                descubre grupos por sí solo. AGNES Average logra mayor fidelidad al árbol, aunque su partición en K=4 difiere más
                de K-Means.
              </p>
            </Card>
          </div>

          <div className="mt-4 rounded-2xl border border-harvest/35 bg-[#FCF3E3] p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <ShieldAlert size={19} className="mt-0.5 shrink-0 text-[#8a5a0c]" />
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-[#6f4a10]">
                    La advertencia de robustez que no debe faltar
                  </h3>
                  <p className="mt-1 max-w-3xl text-[12.5px] leading-5.5 text-[#6f4a10]/85">
                    K=4 es sensible al tratamiento de outliers: solo <strong>{stableCount} de 51</strong> productos permanecen en
                    el mismo grupo en los tres escenarios (ARI {numberDec(pairW.ariKmeans, 2)} winsor /{' '}
                    {numberDec(pairR.ariKmeans, 2)} robusto). En cambio K=2 es robusto (ARI{' '}
                    {numberDec(analysis.sensitivity.agreementByK.winsor['2'].ariKmeans, 2)} y{' '}
                    {numberDec(analysis.sensitivity.agreementByK.robust['2'].ariKmeans, 2)}), y su silueta sube de{' '}
                    {numberDec(k2.silhouette, 3)} a {numberDec(robust.kmeans.byK['2'].silhouette, 3)} al eliminar atípicos.
                  </p>
                </div>
              </div>
              <Link to="/sensibilidad" data-print="hide" className="btn-secondary shrink-0 px-4 py-2.5 text-[12.5px]">
                Revisar sensibilidad <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

        {/* Recommendations */}
        <section>
          <SectionTitle
            eyebrow="Recomendaciones"
            title="Cómo usar este análisis en la práctica"
            subtitle="Cuatro acciones concretas para convertir los clusters en una rutina de monitoreo de la canasta básica."
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {RECOMMENDATIONS.map((r, i) => (
              <Card key={r.title} className="flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${r.color}16`, color: r.color }}
                  >
                    <r.icon size={17} />
                  </span>
                  <span className="font-mono text-[10px] text-muted">0{i + 1}</span>
                </div>
                <h3 className="mt-3 font-display text-[15px] font-semibold text-forest">{r.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-5.5 text-muted">{r.text}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Limitations + closure */}
        <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest/8 text-forest">
                <Info size={17} />
              </span>
              <h3 className="font-display text-[18px] font-semibold text-forest">Limitaciones y transparencia</h3>
            </div>
            <ul className="mt-4 space-y-3.5 text-[12.5px] leading-6 text-ink/80">
              <li className="flex gap-2.5">
                <CloudSun size={16} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <strong className="font-semibold text-ink">Sin datos climáticos:</strong> los picos de precio son un proxy de
                  anomalías de oferta, no una medición causal del clima.
                </span>
              </li>
              <li className="flex gap-2.5">
                <Scale size={16} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <strong className="font-semibold text-ink">Unidades heterogéneas:</strong> las features son relativas (CV,
                  retornos logarítmicos, ratios), por lo que no comparamos niveles absolutos de precio entre productos.
                </span>
              </li>
              <li className="flex gap-2.5">
                <TrendingUp size={16} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <strong className="font-semibold text-ink">Frecuencia irregular y cobertura parcial:</strong> normalizamos
                  retornos a 7 días y no imputamos precios; {analysis.quality.productsWithGaps.length} productos tienen menos
                  observaciones minoristas.
                </span>
              </li>
              <li className="flex gap-2.5">
                <GitBranch size={16} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <strong className="font-semibold text-ink">Decisiones de diseño:</strong> el umbral de atípicos (mediana móvil
                  + MAD) y las 6 features son elecciones metodológicas; la sensibilidad las pone a prueba, pero no agota todos los
                  posibles diseños.
                </span>
              </li>
              <li className="flex gap-2.5">
                <BarChart3 size={16} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <strong className="font-semibold text-ink">Carácter descriptivo:</strong> los nombres de los grupos son
                  interpretaciones basadas en el ranking de volatilidad media, no etiquetas ground truth.
                </span>
              </li>
            </ul>
          </Card>

          <Card className="flex flex-col bg-forest p-5 text-cream sm:p-6">
            <div className="eyebrow !text-cream/50">
              <Sparkles size={13} className="text-harvest" /> Cierre del recorrido
            </div>
            <h3 className="mt-2 font-display text-[22px] font-semibold leading-snug">
              {complete
                ? 'Completaste los 7 capítulos del caso'
                : `Has visitado ${progress.completed} de ${progress.total} capítulos`}
            </h3>
            <p className="mt-2 text-[13px] leading-6 text-cream/70">
              Pasaste de los precios crudos del Mercado Modelo de Piura a una tipología de volatilidad, comparaste K-Means con
              AGNES, validaste con KNN y cuestionaste la robustez con tres escenarios de outliers. Ese es el recorrido completo
              del Caso 4.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sage to-harvest transition-all duration-500"
                  style={{ width: `${Math.round((progress.completed / progress.total) * 100)}%` }}
                />
              </div>
              <span className="font-mono text-[11px] text-cream/70">
                {progress.completed}/{progress.total}
              </span>
            </div>
            <div data-print="hide" className="mt-5 flex flex-wrap gap-2">
              <Link
                to="/clustering"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-[12.5px] font-medium text-cream transition hover:bg-white/15"
              >
                <RefreshCcw size={13} /> Volver al laboratorio
              </Link>
              <Link
                to="/inicio"
                className="inline-flex items-center gap-1.5 rounded-xl bg-harvest px-3.5 py-2 text-[12.5px] font-semibold text-forest-deep transition hover:bg-[#f0b254]"
              >
                Ir a la portada <ArrowRight size={13} />
              </Link>
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-5 text-cream/50">
              Repositorio público:{' '}
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-cream/75 underline decoration-white/30 underline-offset-2 hover:text-cream"
              >
                github.com/AngelChvz/canastavigia ↗
              </a>
            </div>
          </Card>
        </section>

        {/* Downloads */}
        <section id="descargas" className="scroll-mt-24">
          <SectionTitle
            eyebrow="Material descargable"
            title="Datos, resultados y reporte"
            subtitle="Todo el caso es abierto y reproducible. Descarga el dataset original, los resultados del pipeline en formato JSON/CSV o imprime este capítulo como reporte."
          />
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-line bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <Printer size={18} className="mt-0.5 shrink-0 text-leaf" />
              <div>
                <div className="font-display text-[14.5px] font-semibold text-forest">Reporte imprimible</div>
                <p className="mt-0.5 text-[12px] leading-5 text-muted">
                  Guarda este capítulo como PDF desde el diálogo de impresión de tu navegador (Ctrl+P). La barra lateral y los
                  botones se ocultan automáticamente.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              data-print="hide"
              className="btn-primary shrink-0 px-4 py-2.5 text-[12.5px] print:hidden"
            >
              <Printer size={14} /> Imprimir conclusiones
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {DOWNLOADS.map((d) => (
              <a
                key={d.file}
                href={downloadUrl(d.file)}
                download
                className="card group flex items-start gap-3.5 p-4 transition hover:-translate-y-0.5 hover:border-leaf/35 hover:shadow-[var(--shadow-soft)]"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${d.color}16`, color: d.color }}
                >
                  <d.icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[13.5px] font-semibold text-forest group-hover:text-leaf">
                    {d.label}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">{d.desc}</span>
                  <span className="mt-1.5 block truncate font-mono text-[10px] text-muted/80">{d.file}</span>
                </span>
                <Download size={15} className="mt-0.5 shrink-0 text-muted transition group-hover:text-leaf" />
              </a>
            ))}
          </div>
        </section>

        {/* Credits */}
        <footer className="rounded-3xl border border-line bg-white/70 p-5 text-[12px] leading-6 text-muted sm:p-6">
          <div className="grid gap-5 lg:grid-cols-3">
            <div>
              <div className="eyebrow mb-2">Fuente de datos</div>
              <div className="font-display text-[13.5px] font-semibold text-forest">{analysis.meta.datasetName}</div>
              <div className="mt-1">Gobierno Regional de Piura · Dirección Regional de Agricultura</div>
              <a
                href={SOURCE_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 font-medium text-leaf hover:underline"
              >
                datosabiertos.gob.pe <ExternalLink size={11} />
              </a>
            </div>
            <div>
              <div className="eyebrow mb-2">Licencia y uso</div>
              <div>
                Datos bajo licencia <strong className="font-semibold text-ink/80">{analysis.meta.license}</strong>.
              </div>
              <div className="mt-1">
                Análisis y aplicación con fines educativos y de monitoreo; cita la fuente original al reutilizar los datos.
              </div>
            </div>
            <div>
              <div className="eyebrow mb-2">Proyecto</div>
              <div>
                <strong className="font-semibold text-ink/80">CanastaVigía</strong> · Caso 4: monitoreo estacional de precios y
                volatilidad de la canasta básica.
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-leaf hover:underline"
                >
                  github.com/AngelChvz/canastavigia <ExternalLink size={11} />
                </a>
                <span className="font-mono text-[10.5px] text-muted/80">static site · GitHub Pages</span>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4 text-[11px] text-muted/80 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Generado con datos abiertos · {numberInt(analysis.kpis.rows)} precios · {analysis.kpis.products} productos ·{' '}
              {analysis.kpis.months} meses
            </span>
            <span className="font-mono">Pipeline determinista · v1.0</span>
          </div>
        </footer>
      </div>
    </ChapterShell>
  );
}
