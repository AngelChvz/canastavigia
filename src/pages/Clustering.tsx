import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Info,
  Layers,
  MousePointerClick,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChapterShell } from '../components/ChapterShell';
import { Dendrogram } from '../components/Dendrogram';
import { ElbowChart, ModelLegend, PcaScatter, SilhouetteChart } from '../components/charts';
import { Callout, Card, Chip, Dot, SectionTitle } from '../components/ui';
import {
  analysis,
  CATEGORY_COLORS,
  clusterColor,
  clusterCounts,
  clusterName,
  formatFeature,
  getLabels,
  K_VALUES,
  modelLabel,
  scenario,
  SCENARIO_ACCENT,
  SCENARIO_IDS,
  silhouetteFor,
} from '../lib/data';
import type { ModelId, ScenarioId } from '../types';
import { numberDec, percent } from '../lib/format';

const MODELS: { id: ModelId; label: string; short: string; color: string }[] = [
  { id: 'kmeans', label: 'K-Means', short: 'K-Means', color: '#1F6F54' },
  { id: 'ward', label: 'AGNES Ward', short: 'AGNES Ward', color: '#E8A33D' },
  { id: 'average', label: 'AGNES Average', short: 'AGNES Avg.', color: '#3A7CA5' },
];

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function ClusteringPage() {
  const recommendedK = analysis.meta.recommendedK;
  const [scenarioId, setScenarioId] = useState<ScenarioId>('base');
  const [k, setK] = useState(recommendedK);
  const [model, setModel] = useState<ModelId>('kmeans');
  const [dendroLinkage, setDendroLinkage] = useState<'ward' | 'average'>('ward');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Todas');

  const sc = scenario(scenarioId);
  const labels = getLabels(scenarioId, model, k);
  const kmLabels = sc.kmeans.byK[String(k)].labels;
  const wardLabels = sc.agnes.ward.byK[String(k)].labels;
  const avgLabels = sc.agnes.average.byK[String(k)].labels;
  const counts = clusterCounts(labels, k);
  const kmSil = scenario(scenarioId).kmeans.byK[String(k)].silhouette;
  const wardSil = sc.agnes.ward.byK[String(k)].silhouette;
  const avgSil = sc.agnes.average.byK[String(k)].silhouette;
  const knn = sc.knn.byK[String(k)];
  const comp = sc.comparison.byK[String(k)];

  const profiles = useMemo(() => {
    return Array.from({ length: k }, (_, c) => {
      const ids = labels.map((l, i) => (l === c ? i : -1)).filter((i) => i >= 0);
      const feats = ids.map((i) => sc.products[i].features);
      const avg = (fn: (f: typeof feats[number]) => number) => (feats.length ? feats.reduce((s, f) => s + fn(f), 0) / feats.length : 0);
      return {
        cluster: c,
        ids,
        cv: avg((f) => f.cvRetail),
        vol: avg((f) => f.volRetail),
        spike: avg((f) => f.spikeRate),
        seasonal: Math.exp(avg((f) => f.seasonalAmp)) - 1,
        range: avg((f) => f.rangeRatio),
      };
    });
  }, [labels, k, sc]);

  const dendroLabels = dendroLinkage === 'ward' ? wardLabels : avgLabels;

  const filteredProducts = useMemo(() => {
    const q = normalize(search.trim());
    return analysis.products.filter((p) => {
      if (catFilter !== 'Todas' && p.category !== catFilter) return false;
      if (q && !normalize(p.name).includes(q)) return false;
      return true;
    });
  }, [search, catFilter]);

  const justification =
    scenarioId === 'base' ? (
      <>
        <strong>K = 4</strong> coincide con el codo de la inercia y con el máximo de silueta de AGNES Ward (
        {numberDec(sc.meta.agnesWardSilhouetteMax, 3)}), mientras que K-Means obtiene {numberDec(kmSil, 3)} frente al máximo de{' '}
        {numberDec(sc.meta.silhouetteMax, 3)} en K=2. Como K=2 solo separa dos niveles gruesos, elegimos K=4 como
        segmentación operativa y dejamos constancia de que esa estructura fina es sensible a outliers.
      </>
    ) : scenarioId === 'winsor' ? (
      <>
        Al <strong>winsorizar</strong> los precios (p5–p95), el codo se desplaza a K={sc.meta.elbowK} y la silueta máxima se
        concentra en K={sc.meta.silhouetteK} ({numberDec(sc.meta.silhouetteMax, 3)}). La estructura gruesa de dos niveles se
        refuerza; la partición fina en cuatro grupos pierde algo de separación ({numberDec(kmSil, 3)}).
      </>
    ) : (
      <>
        Al <strong>eliminar atípicos</strong>, la silueta máxima en K={sc.meta.silhouetteK} sube hasta{' '}
        {numberDec(sc.meta.silhouetteMax, 3)} y el codo vuelve a K={sc.meta.elbowK}. La separación entre productos muy volátiles
        y el resto se vuelve más nítida; la partición fina requiere revisar qué productos cambian de grupo.
      </>
    );

  return (
    <ChapterShell
      chapterId="clustering"
      title="Laboratorio de clustering"
      intro="Elige el escenario de outliers, el número de grupos K y el modelo. Observa cómo cambian el codo, la silueta, el mapa PCA, el dendrograma y la asignación de cada producto."
      right={
        <div className="flex flex-wrap gap-2">
          <Chip color="#1F6F54"><Target size={12} /> K recomendado = {recommendedK}</Chip>
          <Chip color="#3A7CA5"><Users size={12} /> KNN valida</Chip>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Controls */}
        <Card className="relative z-30 p-4 shadow-[0_18px_40px_-26px_rgba(14,59,50,0.45)] sm:p-5 xl:sticky xl:top-4">
          <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[minmax(0,0.95fr)_auto_minmax(0,1.05fr)] xl:items-start xl:gap-4">
            <div className="min-w-0">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Escenario de outliers</div>
              <div className="flex flex-wrap gap-1">
                {SCENARIO_IDS.map((sid) => {
                  const s = analysis.meta.scenarios.find((x) => x.id === sid)!;
                  const active = scenarioId === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      title={s.description}
                      aria-pressed={active}
                      onClick={() => setScenarioId(sid)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-medium transition ${
                        active ? 'border-transparent text-white shadow-sm' : 'border-line bg-white text-muted hover:border-leaf/30 hover:text-ink'
                      }`}
                      style={active ? { backgroundColor: SCENARIO_ACCENT[sid] } : undefined}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white/80' : ''}`} style={active ? undefined : { backgroundColor: SCENARIO_ACCENT[sid] }} />
                      {sid === 'winsor' ? 'B · Winsor' : s.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0 xl:w-[286px]">
              <div className="mb-2 flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">
                Número de grupos K
                <span className="rounded-full bg-forest px-2 py-0.5 text-[10px] tracking-normal text-cream">K = {k}</span>
                {k === recommendedK && <span className="rounded-full bg-harvest/20 px-2 py-0.5 text-[10px] tracking-normal text-[#8a5a0c]">recomendado</span>}
              </div>
              <div className="flex gap-1 xl:w-full">
                {K_VALUES.map((kk) => (
                  <button
                    key={kk}
                    type="button"
                    onClick={() => setK(kk)}
                    aria-pressed={k === kk}
                    aria-label={`K = ${kk}`}
                    className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[12px] font-medium transition xl:w-auto xl:min-w-0 xl:flex-1 ${
                      k === kk ? 'bg-forest text-cream shadow' : 'bg-cream text-muted hover:bg-cloud hover:text-ink'
                    }`}
                  >
                    {kk}
                    {kk === recommendedK && (
                      <span className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ${k === kk ? 'bg-harvest' : 'bg-harvest/90'} ring-2 ring-white`} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Modelo</div>
              <div className="flex flex-wrap gap-1">
                {MODELS.map((m) => {
                  const active = model === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setModel(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-medium transition ${
                        active ? 'border-transparent text-white shadow-sm' : 'border-line bg-white text-muted hover:border-leaf/30 hover:text-ink'
                      }`}
                      style={active ? { backgroundColor: m.color } : undefined}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: active ? 'rgba(255,255,255,0.8)' : m.color }} />
                      {m.short}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Why K */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <div className="eyebrow mb-1.5">Justificación de K</div>
              <h2 className="font-display text-[19px] font-semibold text-forest sm:text-[21px]">
                {scenarioId === 'base' ? 'Cuatro grupos: el mejor equilibrio entre estadística e interpretación' : `Lectura de K en el escenario ${sc.short}`}
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-ink/80">{justification}</p>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[440px]">
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted">Codo</div>
                <div className="mt-1 font-display text-[19px] font-semibold text-forest">K={sc.meta.elbowK}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted">Máx. silueta</div>
                <div className="mt-1 font-display text-[19px] font-semibold text-forest">K={sc.meta.silhouetteK}</div>
                <div className="font-mono text-[10px] text-muted">{numberDec(sc.meta.silhouetteMax, 3)}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted">Ward máx.</div>
                <div className="mt-1 font-display text-[19px] font-semibold text-forest">K={sc.meta.agnesWardSilhouetteK}</div>
                <div className="font-mono text-[10px] text-muted">{numberDec(sc.meta.agnesWardSilhouetteMax, 3)}</div>
              </div>
              <div className="rounded-xl bg-forest p-3 text-cream">
                <div className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-cream/60">Explorando</div>
                <div className="mt-1 font-display text-[19px] font-semibold text-harvest">K={k}</div>
                <div className="font-mono text-[10px] text-cream/60">{modelLabel(model)}</div>
              </div>
            </div>
          </div>
        </Card>

        {/* Curves */}
        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="eyebrow mb-1">Criterio 1</div>
                <h2 className="font-display text-[19px] font-semibold text-forest">Codo · inercia de K-Means</h2>
              </div>
              <Chip color="#1F6F54">Inercia K={k}: {numberDec(sc.kmeans.byK[String(k)].inertia, 1)}</Chip>
            </div>
            <p className="text-[12px] leading-5.5 text-muted">
              A mayor K, menor inercia. Buscamos el punto donde la ganancia marginal de añadir grupos deja de compensar.
            </p>
            <div className="mt-2">
              <ElbowChart scenarioId={scenarioId} selectedK={k} />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <ModelLegend
                items={[
                  { label: 'Inercia K-Means', color: '#1F6F54' },
                  { label: `Codo detectado (K=${sc.meta.elbowK})`, color: '#E8A33D', dashed: true },
                  { label: `K seleccionado (K=${k})`, color: '#0E3B32', dashed: true },
                ]}
              />
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="eyebrow mb-1">Criterio 2</div>
                <h2 className="font-display text-[19px] font-semibold text-forest">Silueta por modelo</h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Chip color="#1F6F54">KM {numberDec(kmSil, 3)}</Chip>
                <Chip color="#E8A33D">Ward {numberDec(wardSil, 3)}</Chip>
                <Chip color="#3A7CA5">Avg {numberDec(avgSil, 3)}</Chip>
              </div>
            </div>
            <p className="text-[12px] leading-5.5 text-muted">
              Mide qué tan cohesionado y separado está cada punto respecto a su grupo (−1 a 1; más alto = mejor).
            </p>
            <div className="mt-2">
              <SilhouetteChart scenarioId={scenarioId} selectedK={k} />
            </div>
            <div className="mt-2 border-t border-line pt-3">
              <ModelLegend
                items={[
                  { label: 'K-Means', color: '#1F6F54' },
                  { label: 'AGNES Ward', color: '#E8A33D' },
                  { label: 'AGNES Average', color: '#3A7CA5', dashed: true },
                  { label: `K seleccionado`, color: '#0E3B32', dashed: true },
                ]}
              />
            </div>
          </Card>
        </section>

        {/* Metric cards */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">Silueta K-Means</span>
              <Target size={15} className="text-leaf" />
            </div>
            <div className="mt-2 font-display text-[26px] font-semibold leading-none text-forest">{numberDec(kmSil, 3)}</div>
            <div className="mt-2 text-[11px] leading-4 text-muted">
              Mejor K-Means: K={sc.meta.silhouetteK} ({numberDec(sc.meta.silhouetteMax, 3)}) · K={k} ocupa el puesto{' '}
              {[...K_VALUES].sort((a, b) => sc.kmeans.byK[String(b)].silhouette - sc.kmeans.byK[String(a)].silhouette).indexOf(k) + 1} de 9
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">Silueta AGNES Ward</span>
              <GitBranch size={15} className="text-harvest" />
            </div>
            <div className="mt-2 font-display text-[26px] font-semibold leading-none text-forest">{numberDec(wardSil, 3)}</div>
            <div className="mt-2 text-[11px] leading-4 text-muted">
              Cofenética {numberDec(sc.agnes.ward.cophenetic, 3)} · Average {numberDec(sc.agnes.average.cophenetic, 3)}
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">KNN · validación</span>
              <Users size={15} className="text-[#3A7CA5]" />
            </div>
            <div className="mt-2 font-display text-[26px] font-semibold leading-none text-forest">{percent(knn.accuracy, 1)}</div>
            <div className="mt-2 text-[11px] leading-4 text-muted">
              Accuracy LOO · macro-F1 {numberDec(knn.macroF1, 3)} · k′={knn.neighbors} vecinos
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">K-Means ↔ AGNES Ward</span>
              <ShieldCheck size={15} className="text-terracotta" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-[26px] font-semibold leading-none text-forest">{numberDec(comp.ariKmWard, 3)}</span>
              <span className="font-mono text-[11px] text-muted">ARI</span>
            </div>
            <div className="mt-2 text-[11px] leading-4 text-muted">
              NMI {numberDec(comp.nmiKmWard, 3)} · vs Average: ARI {numberDec(comp.ariKmAver, 3)}
            </div>
          </Card>
        </section>

        {/* PCA + cluster profiles */}
        <section className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <Card className="min-w-0 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="eyebrow mb-1">Visualización</div>
                <h2 className="font-display text-[19px] font-semibold text-forest">Mapa PCA de productos</h2>
                <p className="mt-1 text-[12px] leading-5.5 text-muted">
                  Proyección 2D de las 6 features estandarizadas · colores = {modelLabel(model)} con K={k}.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1 text-[10.5px] text-muted">
                <MousePointerClick size={12} /> clic en un punto
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px]">
              {Array.from({ length: k }, (_, c) => (
                <span key={c} className="inline-flex items-center gap-1.5 text-muted">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: clusterColor(c) }} />
                  {clusterName(c, k)} <span className="font-mono text-[10px] text-muted/70">({counts[c]})</span>
                </span>
              ))}
            </div>
            <div className="mt-2">
              <PcaScatter scenarioId={scenarioId} model={model} k={k} selectedId={selectedId} onSelect={setSelectedId} />
            </div>
            {selectedId != null ? (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-cream/70 px-4 py-3 text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: clusterColor(labels[selectedId]) }} />
                  <span className="font-display text-[13.5px] font-semibold text-forest">{analysis.products[selectedId].name}</span>
                  <span className="text-muted">· {clusterName(labels[selectedId], k)}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted">
                  <span>CV <span className="font-mono text-ink">{formatFeature('cvRetail', sc.products[selectedId].features.cvRetail)}</span></span>
                  <span>Vol. semanal <span className="font-mono text-ink">{formatFeature('volRetail', sc.products[selectedId].features.volRetail)}</span></span>
                  <span>Picos <span className="font-mono text-ink">{formatFeature('spikeRate', sc.products[selectedId].features.spikeRate)}</span></span>
                  <span>Estac. <span className="font-mono text-ink">{formatFeature('seasonalAmp', sc.products[selectedId].features.seasonalAmp)}</span></span>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2 rounded-2xl bg-cream/60 px-4 py-2.5 text-[11.5px] text-muted">
                <Info size={13} /> Pasa el cursor para ver el detalle de cada producto o haz clic para fijarlo.
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[11px] text-muted sm:grid-cols-3">
              {sc.pca.loadings.slice(0, 6).map((l) => (
                <div key={l.feature} className="flex items-center justify-between gap-2">
                  <span className="truncate">{analysis.meta.features.find((f) => f.key === l.feature)?.short ?? l.feature}</span>
                  <span className="font-mono text-[10.5px] text-ink/70">PC1 {numberDec(l.pc1, 2)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="min-w-0 p-5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div>
                <div className="eyebrow mb-1">Perfil de grupos</div>
                <h2 className="font-display text-[19px] font-semibold text-forest">{modelLabel(model)} · K={k}</h2>
              </div>
              <Chip color="#1F6F54">{counts.reduce((a, b) => a + b, 0)} productos</Chip>
            </div>
            <p className="text-[12px] leading-5.5 text-muted">
              Promedios de cada grupo en el escenario {sc.short}. Los grupos se ordenaron de menor a mayor volatilidad media.
            </p>
            <div className="thin-scroll mt-3 max-h-[560px] space-y-2.5 overflow-y-auto pr-1">
              {profiles.map((p) => (
                <div key={p.cluster} className="rounded-2xl border border-line bg-cream/45 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: clusterColor(p.cluster) }} />
                      <h3 className="truncate font-display text-[13.5px] font-semibold text-forest">{clusterName(p.cluster, k)}</h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 font-mono text-[10.5px] text-muted">{counts[p.cluster]} prod.</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                    {[
                      { label: 'CV', value: formatFeature('cvRetail', p.cv) },
                      { label: 'Vol. sem.', value: formatFeature('volRetail', p.vol) },
                      { label: 'Picos', value: formatFeature('spikeRate', p.spike) },
                      { label: 'Estac.', value: formatFeature('seasonalAmp', Math.log(1 + p.seasonal)) },
                    ].map((m) => (
                      <div key={m.label} className="min-w-0 rounded-lg bg-white/80 px-1.5 py-1">
                        <div className="truncate text-[9px] uppercase tracking-[0.06em] text-muted">{m.label}</div>
                        <div className="mt-0.5 truncate font-mono text-[10.5px] font-medium text-forest">{m.value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {p.ids.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedId(id)}
                        className={`rounded-md px-1.5 py-0.5 text-[10.5px] transition ${
                          selectedId === id ? 'bg-forest text-cream' : 'bg-white/80 text-ink/75 hover:bg-white'
                        }`}
                      >
                        {analysis.products[id].name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* Dendrogram */}
        <Card className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="eyebrow mb-1">Jerarquía · AGNES</div>
              <h2 className="font-display text-[19px] font-semibold text-forest">Dendrograma aglomerativo</h2>
              <p className="mt-1 max-w-2xl text-[12px] leading-5.5 text-muted">
                Cada hoja es un producto y cada unión indica a qué altura se fusionan dos grupos. Las ramas cercanas comparten un
                perfil de volatilidad más parecido. Colores = corte del árbol con K={k} usando enlace {dendroLinkage === 'ward' ? 'Ward' : 'Average'}.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl bg-cream p-1">
              {(['ward', 'average'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setDendroLinkage(l)}
                  aria-pressed={dendroLinkage === l}
                  className={`rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition ${
                    dendroLinkage === l ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  {l === 'ward' ? 'Ward' : 'Average'}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <Dendrogram scenarioId={scenarioId} linkage={dendroLinkage} labels={dendroLabels} k={k} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Layers size={13} className="text-leaf" /> Correlación cofenética:{' '}
              <strong className="font-mono text-ink">{numberDec(sc.agnes[dendroLinkage].cophenetic, 3)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GitBranch size={13} className="text-harvest" /> ARI con K-Means: Ward {numberDec(comp.ariKmWard, 3)} · Average {numberDec(comp.ariKmAver, 3)}
            </span>
          </div>
        </Card>

        {/* Table */}
        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line p-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="eyebrow mb-1">Resultados por producto</div>
              <h2 className="font-display text-[19px] font-semibold text-forest">Asignación de grupos y features</h2>
              <p className="mt-1 text-[12px] text-muted">Mostrando {filteredProducts.length} de {analysis.products.length} productos · escenario {sc.short}, K={k}.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar producto…"
                  aria-label="Buscar producto en la tabla"
                  className="field w-full py-2 pl-8 text-[12.5px] sm:w-[200px]"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label="Filtrar por categoría"
                className="field py-2 text-[12.5px] sm:w-[192px]"
              >
                <option value="Todas">Todas las categorías</option>
                {analysis.categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="thin-scroll max-h-[520px] overflow-auto">
            <table className="data-table min-w-[920px]">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>K-Means</th>
                  <th>AGNES Ward</th>
                  <th>AGNES Avg.</th>
                  <th className="!text-right">CV</th>
                  <th className="!text-right">Vol. sem.</th>
                  <th className="!text-right">Picos</th>
                  <th className="!text-right">Estac.</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const f = sc.products[p.id].features;
                  const active = selectedId === p.id;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className={`cursor-pointer ${active ? '!bg-cream' : ''}`}
                    >
                      <td>
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <Dot color={CATEGORY_COLORS[p.category] ?? '#1F6F54'} />
                          {p.name}
                        </span>
                      </td>
                      <td className="text-[12px] text-muted">{p.category}</td>
                      <td>
                        <ClusterChip cluster={kmLabels[p.id]} k={k} />
                      </td>
                      <td>
                        <ClusterChip cluster={wardLabels[p.id]} k={k} />
                      </td>
                      <td>
                        <ClusterChip cluster={avgLabels[p.id]} k={k} />
                      </td>
                      <td className="text-right font-mono text-[12px]">{formatFeature('cvRetail', f.cvRetail)}</td>
                      <td className="text-right font-mono text-[12px]">{formatFeature('volRetail', f.volRetail)}</td>
                      <td className="text-right font-mono text-[12px]">{formatFeature('spikeRate', f.spikeRate)}</td>
                      <td className="text-right font-mono text-[12px]">{formatFeature('seasonalAmp', f.seasonalAmp)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line bg-cream/50 px-5 py-3 text-[11px] leading-5 text-muted">
            Las etiquetas numéricas se ordenaron de menor a mayor volatilidad: en K=4, 0 = {clusterName(0, 4).toLowerCase()}, 3 ={' '}
            {clusterName(3, 4).toLowerCase()}. Al comparar modelos, el mismo número no garantiza el mismo conjunto de productos.
          </div>
        </Card>

        <Callout variant="insight" title="¿Cómo leer este laboratorio?" className="sm:p-5">
          Cambia K y observa cómo la silueta de K-Means se maximiza en K=2 pero el codo está en K=4. Elige AGNES Ward y compara
          sus etiquetas con K-Means usando el ARI: en K=4 comparten gran parte de la estructura, aunque no son idénticos. KNN
          confirma que los grupos son separables en el espacio de features; no es un algoritmo de clustering. Luego revisa qué
          pasa con todo esto al cambiar de escenario en el capítulo de <Link to="/sensibilidad" className="font-semibold text-leaf underline underline-offset-2">Sensibilidad <ArrowRight size={12} className="inline" /></Link>.
        </Callout>
      </div>
    </ChapterShell>
  );
}

function ClusterChip({ cluster, k }: { cluster: number; k: number }) {
  const color = clusterColor(cluster);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium" style={{ backgroundColor: `${color}16`, color: color === '#E8A33D' ? '#8a5a0c' : color }} title={clusterName(cluster, k)}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {clusterName(cluster, k)}
    </span>
  );
}
