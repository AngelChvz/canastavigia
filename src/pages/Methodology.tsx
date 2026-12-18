import {
  ArrowRight,
  Binary,
  Boxes,
  Calculator,
  CheckCircle2,
  Code2,
  FileCode2,
  GitBranch,
  Info,
  Layers,
  Ruler,
  ScanSearch,
  ShieldAlert,
  Sigma,
  Target,
  Users,
} from 'lucide-react';
import { ChapterShell } from '../components/ChapterShell';
import { Callout, Card, Chip, SectionTitle } from '../components/ui';
import { analysis, FEATURE_ORDER, formatFeature, scenario } from '../lib/data';
import { numberDec } from '../lib/format';

const PIPELINE = [
  {
    n: '1',
    title: 'Limpieza',
    icon: ScanSearch,
    color: '#1F6F54',
    text: 'Fechas ISO, precios en cero tratados como faltantes, sin duplicados producto-fecha. No se imputan precios.',
  },
  {
    n: '2',
    title: 'Features de volatilidad',
    icon: Layers,
    color: '#7FA86A',
    text: '6 métricas relativas por producto: dispersión, volatilidad semanal, picos, rango, estacionalidad y volatilidad mayorista.',
  },
  {
    n: '3',
    title: 'Transformación + z-score',
    icon: Sigma,
    color: '#E8A33D',
    text: 'Raíz cuadrada para la tasa de picos, log para el rango y estandarización z de cada feature antes de calcular distancias.',
  },
  {
    n: '4',
    title: 'Escenarios de outliers',
    icon: ShieldAlert,
    color: '#D9774F',
    text: 'A) Base, B) Winsorizado p5–p95, C) Robusto: se eliminan atípicos detectados con mediana móvil y MAD.',
  },
  {
    n: '5',
    title: 'Clustering + validación',
    icon: Boxes,
    color: '#3A7CA5',
    text: 'K-Means (K=2…10), AGNES Ward y Average, KNN supervisado con validación leave-one-out para validar los grupos.',
  },
  {
    n: '6',
    title: 'Decisión y sensibilidad',
    icon: Target,
    color: '#0E3B32',
    text: 'Codo + Silueta + dendrograma para elegir K. Luego se comparan particiones entre escenarios con ARI, NMI y cambios de grupo.',
  },
];

const ALGO_DETAILS = [
  {
    title: 'K-Means',
    icon: Target,
    color: '#1F6F54',
    sup: false,
    params: ['K = 2 … 10', 'Inicialización k-means++', '60 reinicios aleatorios', 'Máx. 250 iteraciones'],
    detail:
      'Minimiza la suma de distancias cuadráticas al centroide (inercia). Exportamos inercia y silueta para cada K. Los clusters se ordenan de menor a mayor volatilidad media.',
  },
  {
    title: 'AGNES',
    icon: GitBranch,
    color: '#E8A33D',
    sup: false,
    params: ['Enlace Ward (principal)', 'Enlace Average (comparación)', 'Dendrograma completo', 'Correlación cofenética'],
    detail:
      'Empieza con cada producto como un cluster y fusiona iterativamente el par más cercano. Ward minimiza el incremento de varianza intra-grupo; Average preserva mejor las distancias originales.',
  },
  {
    title: 'KNN',
    icon: Users,
    color: '#3A7CA5',
    sup: true,
    params: ['Vecinos k′ ∈ {1, 3, 5, 7, 9}', 'Validación cruzada LOO', 'Accuracy y macro-F1', 'Objetivo: etiquetas de K-Means'],
    detail:
      'Se usa como clasificador supervisado sobre las etiquetas de cluster para medir si los grupos son coherentes y separables. Un accuracy alto valida la partición, pero KNN por sí solo no descubre grupos.',
  },
];

export function MethodologyPage() {
  const base = scenario('base');
  const features = analysis.meta.features;
  const k = analysis.meta.recommendedK;
  const maxFeature = (key: string) => {
    const vals = base.products.map((p) => (p.features as unknown as Record<string, number>)[key]);
    return { min: Math.min(...vals), max: Math.max(...vals) };
  };

  return (
    <ChapterShell
      chapterId="metodologia"
      title="Cómo convertimos precios en patrones"
      intro="La calidad de un clustering depende de las features, de la escala y de cómo se tratan los valores extremos. Esta es la receta completa, reproducible en Node.js."
      right={<Chip color="#1F6F54"><Code2 size={12} /> 100 % reproducible</Chip>}
    >
      <div className="space-y-9">
        {/* Pipeline */}
        <section>
          <SectionTitle eyebrow="Pipeline" title="Seis etapas, una sola semilla" subtitle="Cada etapa queda documentada en analysis/analyze.mjs y genera el archivo JSON que consume la aplicación." />
          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {PIPELINE.map((s) => (
              <Card key={s.n} className="relative flex gap-3.5 p-5">
                <div className="flex flex-col items-center">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${s.color}16`, color: s.color }}>
                    <s.icon size={17} />
                  </span>
                  <span className="mt-1.5 font-mono text-[10px] text-muted">0{s.n}</span>
                </div>
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-forest">{s.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-5.5 text-muted">{s.text}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Features */}
        <section>
          <SectionTitle
            eyebrow="Feature engineering"
            title="Seis formas de medir la volatilidad"
            subtitle="Todas las features son relativas o basadas en retornos logarítmicos: así comparamos un producto vendido por kilo con otro vendido por litro o unidad."
            right={<span className="font-mono text-[10.5px] text-muted">rango observado en escenario base (51 productos)</span>}
          />
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {FEATURE_ORDER.map((key, idx) => {
              const f = features.find((ff) => ff.key === key)!;
              const range = maxFeature(key);
              return (
                <Card key={key} className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest/8 font-mono text-[11px] font-medium text-forest">
                        f{idx + 1}
                      </span>
                      <h3 className="font-display text-[14.5px] font-semibold leading-tight text-forest">{f.label}</h3>
                    </div>
                  </div>
                  <p className="mt-3 text-[12.5px] leading-5.5 text-ink/80">{f.hint}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-[11px]">
                    <span className="text-muted">Min</span>
                    <span className="font-mono text-ink/80">{formatFeature(key, range.min)}</span>
                    <span className="text-muted">·</span>
                    <span className="text-muted">Máx</span>
                    <span className="font-mono text-ink/80">{formatFeature(key, range.max)}</span>
                  </div>
                </Card>
              );
            })}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Callout variant="info" title="Transformaciones antes de estandarizar">
              <span className="font-mono text-[12px]">spikeRate → √x</span> reduce la asimetría de tasas pequeñas;{' '}
              <span className="font-mono text-[12px]">rangeRatio → ln(x)</span> convierte el rango multiplicativo en una escala
              aditiva. Luego cada columna se estandariza a media 0 y desviación 1 (z-score) para que ninguna feature domine las
              distancias euclidianas.
            </Callout>
            <Callout variant="warn" title="¿Y la tendencia?">
              La tendencia anual del precio minorista se calcula y se muestra en el explorador como contexto, pero no entra en el
              clustering. El caso pide patrones de <strong>volatilidad</strong>; mezclar tendencia con dispersión agruparía
              productos solo porque suben o bajan, no por cómo fluctúan.
            </Callout>
          </div>
        </section>

        {/* Algorithms */}
        <section>
          <SectionTitle eyebrow="Modelos" title="Qué hace cada algoritmo y qué le pedimos" subtitle="La comparación justa exige mismas features, mismo z-score y mismas distancias euclidianas para los tres." />
          <div className="grid gap-4 lg:grid-cols-3">
            {ALGO_DETAILS.map((a) => (
              <Card key={a.title} className="flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${a.color}18`, color: a.color }}>
                      <a.icon size={19} />
                    </span>
                    <h3 className="font-display text-[19px] font-semibold text-forest">{a.title}</h3>
                  </div>
                  <Chip color={a.sup ? '#3A7CA5' : a.color}>{a.sup ? 'Supervisado' : 'No supervisado'}</Chip>
                </div>
                <p className="mt-4 text-[13px] leading-6 text-ink/80">{a.detail}</p>
                <div className="mt-4 rounded-xl bg-cream/80 p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">Configuración</div>
                  <ul className="mt-2 space-y-1.5">
                    {a.params.map((p) => (
                      <li key={p} className="flex items-center gap-2 text-[12px] text-ink/80">
                        <span className="h-1 w-1 rounded-full" style={{ backgroundColor: a.color }} /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Outlier scenarios */}
        <section>
          <SectionTitle
            eyebrow="Giro Anti-IA"
            title="Tres escenarios para poner a prueba la robustez"
            subtitle="Detectar un outlier no es un fin: es una decisión de ingeniería que debe evaluarse. Por eso todo el pipeline se ejecuta tres veces."
          />
          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-3">
              {analysis.meta.scenarios.map((s, i) => {
                const sc = scenario(s.id);
                const accents = ['#1F6F54', '#E8A33D', '#3A7CA5'];
                return (
                  <Card key={s.id} className="p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-[12px] font-semibold" style={{ backgroundColor: `${accents[i]}18`, color: accents[i] }}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <div>
                          <h3 className="font-display text-[16px] font-semibold text-forest">{s.name}</h3>
                          <p className="mt-1 text-[12.5px] leading-5.5 text-muted">{s.description}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1.5 sm:flex-col sm:items-end">
                        <Chip color="#1F6F54">Codo K={sc.meta.elbowK}</Chip>
                        <Chip color="#D9774F">Silueta máx. K={sc.meta.silhouetteK}</Chip>
                      </div>
                    </div>
                  </Card>
                );
              })}
              <Callout variant="anti" title="¿Cómo se detectan los atípicos?">
                Para cada producto y canal se calcula el log-precio, su mediana móvil centrada (ventana de 5 observaciones) y el
                residuo. Un punto es atípico si se aleja más de{' '}
                <span className="font-mono text-[12px]">máx(0.07, 3.5 × 1.4826 × MAD)</span> de la mediana de residuos. Con el
                escenario base se marcaron <strong>{analysis.outliers.retail} observaciones minoristas</strong> y{' '}
                <strong>{analysis.outliers.wholesale} mayoristas</strong> como atípicas.
              </Callout>
            </div>
            <Card className="flex flex-col p-5">
              <div className="mb-3 flex items-center gap-2">
                <ShieldAlert size={17} className="text-terracotta" />
                <h3 className="font-display text-[16px] font-semibold text-forest">Limitación declarada</h3>
              </div>
              <p className="text-[13px] leading-6 text-ink/80">
                No existe un dataset climático asociado. Los atípicos de precio son un <em>proxy</em> de anomalías de oferta
                (eventos climáticos, huelgas, problemas de transporte) y no una medida causal del clima.
              </p>
              <div className="mt-4 rounded-xl bg-cream/80 p-3.5 text-[12px] leading-5.5 text-muted">
                <div className="mb-1.5 font-semibold text-ink/80">Qué sí podemos concluir</div>
                Si los grupos cambian mucho al quitar o recortar estos puntos, entonces la segmentación fina depende de
                observaciones extremas y debe comunicarse con cautela. Si la estructura gruesa permanece, es una conclusión
                robusta.
              </div>
              <div className="mt-4 flex items-center gap-2 text-[11.5px] font-semibold text-leaf">
                Resultados en el capítulo 06 <ArrowRight size={13} />
              </div>
            </Card>
          </div>
        </section>

        {/* K selection */}
        <section>
          <SectionTitle eyebrow="Elección de K" title={`¿Por qué K = ${k}?`} subtitle="Ningún criterio aislado decide. Combinamos tres señales cuantitativas y la interpretabilidad de los grupos." />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf/10 text-leaf"><Calculator size={17} /></span>
                <h3 className="font-display text-[16px] font-semibold text-forest">Codo · inercia</h3>
              </div>
              <p className="mt-3 text-[12.5px] leading-6 text-muted">
                La inercia cae de forma pronunciada hasta K=4 y luego se aplana. El método de la distancia máxima a la cuerda
                señala el codo en <strong className="text-ink">K = {base.meta.elbowK}</strong>.
              </p>
              <div className="mt-3 font-mono text-[11.5px] text-ink/80">K=2: {numberDec(base.kmeans.byK['2'].inertia, 1)} → K=4: {numberDec(base.kmeans.byK['4'].inertia, 1)}</div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-harvest/15 text-[#9b6512]"><Binary size={17} /></span>
                <h3 className="font-display text-[16px] font-semibold text-forest">Silueta</h3>
              </div>
              <p className="mt-3 text-[12.5px] leading-6 text-muted">
                K=2 alcanza el máximo ({numberDec(base.meta.silhouetteMax, 3)}), pero K=4 queda casi empatado (
                {numberDec(base.kmeans.byK['4'].silhouette, 3)}) y AGNES Ward maximiza su silueta justamente en K=4.
              </p>
              <div className="mt-3 font-mono text-[11.5px] text-ink/80">K=4: KM {numberDec(base.kmeans.byK['4'].silhouette, 3)} · Ward {numberDec(base.agnes.ward.byK['4'].silhouette, 3)}</div>
            </Card>
            <Card className="border-leaf/35 bg-[#F1F7F3] p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-cream"><CheckCircle2 size={17} /></span>
                <h3 className="font-display text-[16px] font-semibold text-forest">Decisión: K = {k}</h3>
              </div>
              <p className="mt-3 text-[12.5px] leading-6 text-ink/80">
                K=4 es el codo, el óptimo de AGNES Ward y una silueta prácticamente óptima. Además produce cuatro perfiles
                interpretables: estable, estacional, corto plazo y extremo.
              </p>
              <div className="mt-3 text-[11.5px] leading-5 text-muted">
                <strong className="text-ink/80">Advertencia:</strong> K=2 es la estructura más robusta a outliers. En
                sensibilidad se reportan ambas granularidades.
              </div>
            </Card>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line bg-white/70 px-4 py-3 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1.5"><Ruler size={13} className="text-leaf" /> Silueta: s(i) = (b − a) / máx(a, b)</span>
            <span className="inline-flex items-center gap-1.5"><Sigma size={13} className="text-leaf" /> Inercia: Σ ||xᵢ − μ(grupo)||²</span>
            <span className="inline-flex items-center gap-1.5"><GitBranch size={13} className="text-leaf" /> Cofenética base: Ward {numberDec(base.meta.agnesWardCophenetic, 3)} · Average {numberDec(base.meta.agnesAverageCophenetic, 3)}</span>
          </div>
        </section>

        {/* Reproducibility */}
        <section>
          <Card className="overflow-hidden p-0">
            <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
              <div className="p-6">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-forest/8 px-3 py-1 text-[11px] font-semibold text-forest">
                  <FileCode2 size={13} /> Reproducibilidad
                </div>
                <h2 className="font-display text-[22px] font-semibold tracking-tight text-forest">Del CSV al JSON, sin magia</h2>
                <p className="mt-2 text-[13px] leading-6 text-muted">
                  Los algoritmos están implementados en JavaScript puro dentro de <code className="rounded bg-cream px-1.5 py-0.5 font-mono text-[11.5px] text-ink">analysis/analyze.mjs</code>:
                  K-Means++, AGNES (Ward/Average), Silueta, PCA, ARI, NMI, KNN con validación LOO y correlación cofenética.
                  Cualquier persona puede reproducir los resultados desde GitHub.
                </p>
                <ul className="mt-4 space-y-2 text-[12.5px] text-ink/80">
                  <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-leaf" /> Resultados deterministas con semilla fija.</li>
                  <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-leaf" /> GitHub Actions compila y publica en GitHub Pages.</li>
                  <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-leaf" /> Dataset, diccionario y resultados descargables.</li>
                </ul>
              </div>
              <div className="bg-forest p-6 font-mono text-[12px] leading-6 text-cream/85">
                <div className="mb-3 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-terracotta" />
                  <span className="h-2.5 w-2.5 rounded-full bg-harvest" />
                  <span className="h-2.5 w-2.5 rounded-full bg-sage" />
                  <span className="ml-2 text-[10px] uppercase tracking-[0.16em] text-cream/40">terminal</span>
                </div>
                <div><span className="text-sage">$</span> npm install</div>
                <div><span className="text-sage">$</span> npm run analyze</div>
                <div className="text-cream/45">  → src/data/analysis.json</div>
                <div className="text-cream/45">  → public/descargas/resultados-caso4.json</div>
                <div className="text-cream/45">  → public/descargas/features-y-clusters.csv</div>
                <div><span className="text-sage">$</span> npm run build</div>
                <div className="text-cream/45">  → dist/ (sitio estático)</div>
                <div className="mt-4 border-t border-white/10 pt-3 text-[11px] text-cream/50">
                  Entrada: data/raw/mimercado_dataset.csv · 7,464 filas · 51 productos
                </div>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </ChapterShell>
  );
}
