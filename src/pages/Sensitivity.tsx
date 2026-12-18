import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Info,
  Layers,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChapterShell } from '../components/ChapterShell';
import { ScenarioMiniSilhouette } from '../components/charts';
import { Callout, Card, Chip, Dot, SectionTitle, Stat } from '../components/ui';
import {
  analysis,
  CATEGORY_COLORS,
  clusterColor,
  clusterName,
  scenario,
  SCENARIO_ACCENT,
  SCENARIO_IDS,
  SCENARIO_SOFT,
} from '../lib/data';
import { numberDec, numberInt, percent } from '../lib/format';

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function SensitivityPage() {
  const sens = analysis.sensitivity;
  const k = sens.recommendedK;
  const base = scenario('base');
  const winsor = scenario('winsor');
  const robust = scenario('robust');
  const pairW = sens.pairs.find((p) => p.to === 'winsor')!;
  const pairR = sens.pairs.find((p) => p.to === 'robust')!;
  const stableCount = sens.productAssignments.filter((p) => p.stable).length;
  const [search, setSearch] = useState('');
  const [onlyMoved, setOnlyMoved] = useState(true);

  const silK2 = (sid: 'base' | 'winsor' | 'robust') => scenario(sid).kmeans.byK['2'].silhouette;
  const silK4 = (sid: 'base' | 'winsor' | 'robust') => scenario(sid).kmeans.byK[String(k)].silhouette;

  const rows = useMemo(() => {
    const q = normalize(search.trim());
    return sens.productAssignments.filter((p) => {
      if (onlyMoved && p.stable) return false;
      if (q && !normalize(p.name).includes(q)) return false;
      return true;
    });
  }, [search, onlyMoved]);

  const stablePct = stableCount / analysis.products.length;

  return (
    <ChapterShell
      chapterId="sensibilidad"
      title="Sensibilidad ante outliers"
      intro="El giro Anti-IA del caso: repetimos todo el pipeline en tres escenarios para descubrir qué conclusiones sobreviven a los valores atípicos y cuáles dependen de ellos."
      right={
        <div className="flex flex-wrap gap-2">
          <Chip color="#D9774F"><ShieldAlert size={12} /> {analysis.outliers.retail} outliers retail</Chip>
          <Chip color="#1F6F54"><ShieldCheck size={12} /> 3 escenarios</Chip>
        </div>
      }
    >
      <div className="space-y-9">
        {/* Headline insight */}
        <section className="relative overflow-hidden rounded-3xl bg-forest p-6 text-cream sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-terracotta/20 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <div className="eyebrow !text-cream/55">
                <Sparkles size={13} className="text-harvest" /> Hallazgo principal
              </div>
              <h2 className="mt-2 font-display text-[25px] font-semibold leading-snug tracking-tight sm:text-[31px]">
                La estructura gruesa sobrevive a los outliers.
                <br />
                <span className="text-harvest">La segmentación fina, no.</span>
              </h2>
              <p className="mt-3 max-w-2xl text-[13.5px] leading-6.5 text-cream/75">
                La división en dos niveles (baja vs. alta volatilidad) se mantiene estable entre escenarios y gana nitidez al
                tratar atípicos. En cambio, separar cuatro grupos depende de cómo se recortan o eliminan los valores extremos:
                solo {stableCount} de {analysis.products.length} productos permanecen en el mismo grupo.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white/[0.08] p-4">
                <div className="text-[10px] uppercase tracking-[0.12em] text-cream/55">K=2 · silueta robusta</div>
                <div className="mt-1.5 font-display text-[28px] font-semibold leading-none text-sage">{numberDec(silK2('robust'), 3)}</div>
                <div className="mt-1 text-[11px] text-cream/55">base {numberDec(silK2('base'), 3)} → +{percent((silK2('robust') - silK2('base')) / silK2('base'), 0)}</div>
              </div>
              <div className="rounded-2xl bg-white/[0.08] p-4">
                <div className="text-[10px] uppercase tracking-[0.12em] text-cream/55">K=2 · ARI vs base</div>
                <div className="mt-1.5 font-display text-[28px] font-semibold leading-none text-harvest">{numberDec(pairR.ariKmeans, 2)}</div>
                <div className="mt-1 text-[11px] text-cream/55">winsorizado {numberDec(pairW.ariKmeans, 2)}</div>
              </div>
              <div className="rounded-2xl bg-white/[0.08] p-4">
                <div className="text-[10px] uppercase tracking-[0.12em] text-cream/55">K=4 · ARI vs base</div>
                <div className="mt-1.5 font-display text-[28px] font-semibold leading-none text-terracotta">{numberDec(pairR.ariKmeans, 2)}</div>
                <div className="mt-1 text-[11px] text-cream/55">winsorizado {numberDec(pairW.ariKmeans, 2)}</div>
              </div>
              <div className="rounded-2xl bg-white/[0.08] p-4">
                <div className="text-[10px] uppercase tracking-[0.12em] text-cream/55">Productos estables · K=4</div>
                <div className="mt-1.5 font-display text-[28px] font-semibold leading-none text-cream">{stableCount}/51</div>
                <div className="mt-1 text-[11px] text-cream/55">{percent(stablePct, 0)} en los 3 escenarios</div>
              </div>
            </div>
          </div>
        </section>

        {/* Scenarios */}
        <section>
          <SectionTitle
            eyebrow="Escenarios"
            title="Tres formas de mirar los mismos datos"
            subtitle="Mismos features, mismos algoritmos y misma semilla. Solo cambia el tratamiento de los precios atípicos."
          />
          <div className="grid gap-4 lg:grid-cols-3">
            {SCENARIO_IDS.map((sid) => {
              const sc = scenario(sid);
              const accent = SCENARIO_ACCENT[sid];
              return (
                <Card key={sid} className="flex flex-col overflow-hidden p-0">
                  <div className="h-1.5 w-full" style={{ backgroundColor: accent }} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{sc.short}</div>
                        <h3 className="mt-1 font-display text-[18px] font-semibold text-forest">{sc.name.split('·')[1]?.trim() ?? sc.name}</h3>
                      </div>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl font-mono text-[11px] font-semibold" style={{ backgroundColor: SCENARIO_SOFT[sid], color: accent }}>
                        {sid === 'base' ? 'A' : sid === 'winsor' ? 'B' : 'C'}
                      </span>
                    </div>
                    <p className="mt-2 min-h-[48px] text-[12.5px] leading-5.5 text-muted">{sc.description}</p>
                    <div className="mt-3">
                      <ScenarioMiniSilhouette scenarioId={sid} />
                    </div>
                    <div className="mt-2 text-[10px] text-muted">
                      <span className="font-semibold" style={{ color: accent }}>━━ K-Means</span> · <span className="text-muted">┅┅ AGNES Ward</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-[11.5px]">
                      <div className="rounded-xl bg-cream/80 p-2.5">
                        <div className="text-[9.5px] uppercase tracking-[0.1em] text-muted">Codo</div>
                        <div className="mt-1 font-display text-[16px] font-semibold text-forest">K = {sc.meta.elbowK}</div>
                      </div>
                      <div className="rounded-xl bg-cream/80 p-2.5">
                        <div className="text-[9.5px] uppercase tracking-[0.1em] text-muted">Máx. silueta KM</div>
                        <div className="mt-1 font-display text-[16px] font-semibold text-forest">K = {sc.meta.silhouetteK}</div>
                      </div>
                      <div className="rounded-xl bg-cream/80 p-2.5">
                        <div className="text-[9.5px] uppercase tracking-[0.1em] text-muted">Silueta K=2</div>
                        <div className="mt-1 font-mono text-[13px] font-medium text-forest">{numberDec(silK2(sid), 3)}</div>
                      </div>
                      <div className="rounded-xl bg-cream/80 p-2.5">
                        <div className="text-[9.5px] uppercase tracking-[0.1em] text-muted">Silueta K={k}</div>
                        <div className="mt-1 font-mono text-[13px] font-medium text-forest">{numberDec(silK4(sid), 3)}</div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-muted">
                      <span>Cofenética Ward <strong className="font-mono text-ink/75">{numberDec(sc.agnes.ward.cophenetic, 3)}</strong></span>
                      <span>Average <strong className="font-mono text-ink/75">{numberDec(sc.agnes.average.cophenetic, 3)}</strong></span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Comparison table + reading */}
        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="min-w-0 p-5 sm:p-6">
            <div className="eyebrow mb-1">Comparativa</div>
            <h2 className="font-display text-[20px] font-semibold text-forest">Impacto de tratar los outliers</h2>
            <p className="mt-1 text-[12.5px] leading-5.5 text-muted">
              Métricas clave en cada escenario. ARI y NMI comparan la partición de cada escenario contra el escenario base (1 = idéntica).
            </p>
            <div className="thin-scroll mt-4 overflow-x-auto rounded-2xl border border-line">
              <table className="data-table min-w-[540px]">
                <thead>
                  <tr>
                    <th>Métrica</th>
                    <th className="!text-right whitespace-nowrap">A · Base</th>
                    <th className="!text-right whitespace-nowrap">B · Winsor</th>
                    <th className="!text-right whitespace-nowrap">C · Robusto</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-medium">Codo de inercia</td>
                    <td className="text-right font-mono">K={base.meta.elbowK}</td>
                    <td className="text-right font-mono">K={winsor.meta.elbowK}</td>
                    <td className="text-right font-mono">K={robust.meta.elbowK}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Silueta K-Means · K=2</td>
                    <td className="text-right font-mono">{numberDec(silK2('base'), 3)}</td>
                    <td className="text-right font-mono">{numberDec(silK2('winsor'), 3)}</td>
                    <td className="text-right font-mono font-semibold text-leaf">{numberDec(silK2('robust'), 3)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Silueta K-Means · K={k}</td>
                    <td className="text-right font-mono">{numberDec(silK4('base'), 3)}</td>
                    <td className="text-right font-mono">{numberDec(silK4('winsor'), 3)}</td>
                    <td className="text-right font-mono">{numberDec(silK4('robust'), 3)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Silueta máx. K-Means</td>
                    <td className="text-right font-mono">{numberDec(base.meta.silhouetteMax, 3)}</td>
                    <td className="text-right font-mono">{numberDec(winsor.meta.silhouetteMax, 3)}</td>
                    <td className="text-right font-mono">{numberDec(robust.meta.silhouetteMax, 3)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Silueta AGNES Ward · K=4</td>
                    <td className="text-right font-mono">{numberDec(base.agnes.ward.byK['4'].silhouette, 3)}</td>
                    <td className="text-right font-mono">{numberDec(winsor.agnes.ward.byK['4'].silhouette, 3)}</td>
                    <td className="text-right font-mono">{numberDec(robust.agnes.ward.byK['4'].silhouette, 3)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">KNN accuracy · K=4</td>
                    <td className="text-right font-mono">{percent(base.knn.byK['4'].accuracy, 1)}</td>
                    <td className="text-right font-mono">{percent(winsor.knn.byK['4'].accuracy, 1)}</td>
                    <td className="text-right font-mono">{percent(robust.knn.byK['4'].accuracy, 1)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">ARI K-Means · K=2 vs base</td>
                    <td className="text-right font-mono text-muted">—</td>
                    <td className="text-right font-mono font-semibold text-leaf">{numberDec(sens.agreementByK.winsor['2'].ariKmeans, 3)}</td>
                    <td className="text-right font-mono font-semibold text-leaf">{numberDec(sens.agreementByK.robust['2'].ariKmeans, 3)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">ARI K-Means · K={k} vs base</td>
                    <td className="text-right font-mono text-muted">—</td>
                    <td className="text-right font-mono text-terracotta">{numberDec(pairW.ariKmeans, 3)}</td>
                    <td className="text-right font-mono text-terracotta">{numberDec(pairR.ariKmeans, 3)}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Productos que cambian de grupo · K={k}</td>
                    <td className="text-right font-mono text-muted">—</td>
                    <td className="text-right font-mono">{pairW.changedCount} / 51</td>
                    <td className="text-right font-mono">{pairR.changedCount} / 51</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="border-leaf/30 bg-[#EEF6F1] p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf text-cream"><ShieldCheck size={18} /></span>
                <div>
                  <div className="eyebrow !text-leaf/80">Conclusión robusta</div>
                  <h3 className="font-display text-[17px] font-semibold text-forest">K=2 aguanta los outliers</h3>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-6 text-ink/80">
                La separación entre productos de baja y alta volatilidad se mantiene con ARI de{' '}
                <strong>{numberDec(sens.agreementByK.winsor['2'].ariKmeans, 2)}</strong> (winsorizado) y{' '}
                <strong>{numberDec(sens.agreementByK.robust['2'].ariKmeans, 2)}</strong> (robusto). Además su silueta mejora de{' '}
                {numberDec(silK2('base'), 3)} a {numberDec(silK2('robust'), 3)} al eliminar atípicos: los outliers estaban
                ensuciando la frontera.
              </p>
            </Card>
            <Card className="border-terracotta/25 bg-[#FBF0EA] p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta text-white"><AlertTriangle size={18} /></span>
                <div>
                  <div className="eyebrow !text-terracotta/85">Conclusión frágil</div>
                  <h3 className="font-display text-[17px] font-semibold text-forest">K=4 depende del tratamiento</h3>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-6 text-ink/80">
                Solo <strong>{stableCount} de 51</strong> productos permanecen en el mismo grupo en los tres escenarios. El ARI
                cae a {numberDec(pairW.ariKmeans, 2)} (winsor) y {numberDec(pairR.ariKmeans, 2)} (robusto), y el codo se mueve de
                K=4 a K=5 al winsorizar. Es una segmentación útil para explorar, pero debe reportarse con cautela.
              </p>
            </Card>
            <Callout variant="anti" title="Lectura Anti-IA">
              Un análisis que solo muestra el resultado de un escenario puede vender como certeza lo que es una decisión de
              limpieza. Reportamos ambas granularidades: K=2 como señal robusta de monitoreo y K=4 como tipología exploratoria
              de volatilidad.
            </Callout>
          </div>
        </section>

        {/* Product movements */}
        <section>
          <SectionTitle
            eyebrow="Trazabilidad"
            title={`¿Qué productos cambian de grupo?`}
            subtitle={`Comparación de asignaciones K-Means con K=${k} entre el escenario base y los escenarios tratados. Los grupos se mantienen ordenados de menor a mayor volatilidad.`}
          />
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <Stat icon={ShieldCheck} label="Estables en los 3 escenarios" value={`${stableCount} / 51`} hint={`${percent(stablePct, 0)} de la canasta`} accent="sage" />
            <Stat icon={Activity} label="Cambian al winsorizar (B)" value={pairW.changedCount} hint={`ARI ${numberDec(pairW.ariKmeans, 3)} · NMI ${numberDec(pairW.nmiKmeans, 3)}`} accent="harvest" />
            <Stat icon={Layers} label="Cambian al eliminar atípicos (C)" value={pairR.changedCount} hint={`ARI ${numberDec(pairR.ariKmeans, 3)} · NMI ${numberDec(pairR.nmiKmeans, 3)}`} accent="terracotta" />
          </div>
          <Card className="min-w-0 overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-[12.5px] text-muted">
                <Info size={14} />
                <span>Un chip de color = grupo asignado; “—” si el producto no cambió.</span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar producto…"
                    aria-label="Buscar producto"
                    className="field w-full py-2 pl-8 text-[12.5px] sm:w-[190px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyMoved((v) => !v)}
                  aria-pressed={onlyMoved}
                  className={`btn px-3 py-2 text-[12px] ${onlyMoved ? 'bg-forest text-cream' : 'border border-line bg-white text-muted hover:text-ink'}`}
                >
                  {onlyMoved ? 'Solo los que se mueven' : 'Mostrar los 51 productos'}
                </button>
              </div>
            </div>
            <div className="thin-scroll max-h-[520px] overflow-auto">
              <table className="data-table min-w-[760px]">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Base</th>
                    <th>B · Winsorizado</th>
                    <th>C · Robusto</th>
                    <th className="!text-right">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="!py-8 text-center text-muted">No hay productos que cumplan el filtro.</td>
                    </tr>
                  )}
                  {rows.map((p) => (
                    <tr key={p.id} className={!p.stable ? '!bg-[#FDF6F1]' : ''}>
                      <td>
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <Dot color={CATEGORY_COLORS[p.category] ?? '#1F6F54'} />
                          {p.name}
                        </span>
                      </td>
                      <td className="text-[12px] text-muted">{p.category}</td>
                      <td><MiniCluster cluster={p.base} k={k} /></td>
                      <td>{p.winsor !== p.base ? <MiniCluster cluster={p.winsor} k={k} /> : <span className="font-mono text-[11px] text-muted">—</span>}</td>
                      <td>{p.robust !== p.base ? <MiniCluster cluster={p.robust} k={k} /> : <span className="font-mono text-[11px] text-muted">—</span>}</td>
                      <td className="text-right">
                        {p.stable ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-leaf"><CheckCircle2 size={13} /> Estable</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-terracotta"><AlertTriangle size={12} /> Se mueve</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        <Callout variant="info" title="Cómo continuar el recorrido" className="sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              En el último capítulo sintetizamos los perfiles de la canasta esencial, las recomendaciones de monitoreo y las
              limitaciones del análisis. También están las descargas del dataset, resultados y reporte imprimible.
            </span>
            <Link to="/conclusiones" className="btn-primary shrink-0">
              Ver conclusiones <ArrowRight size={15} />
            </Link>
          </div>
        </Callout>
      </div>
    </ChapterShell>
  );
}

function MiniCluster({ cluster, k }: { cluster: number; k: number }) {
  const color = clusterColor(cluster);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium" style={{ backgroundColor: `${color}16`, color: color === '#E8A33D' ? '#8a5a0c' : color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {clusterName(cluster, k)}
    </span>
  );
}
