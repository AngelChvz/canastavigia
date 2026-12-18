import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Info,
  MapPin,
  Package,
  Search,
  Sparkles,
} from 'lucide-react';
import { ChapterShell } from '../components/ChapterShell';
import { CategoryIndexChart, PriceSeriesChart, SeasonalityChart } from '../components/charts';
import { Callout, Card, Chip, Dot, SectionTitle, Stat } from '../components/ui';
import { analysis, CATEGORY_COLORS, formatFeature } from '../lib/data';
import { formatDate, formatMonthLong, numberDec, numberInt, percent } from '../lib/format';

const CATEGORY_METRICS = [
  { id: 'cv', label: 'CV minorista', field: 'avgCvRetail' as const, format: (v: number) => percent(v, 1) },
  { id: 'vol', label: 'Volatilidad', field: 'avgVolRetail' as const, format: (v: number) => percent(v, 1) },
  { id: 'spike', label: 'Picos', field: 'avgSpikeRate' as const, format: (v: number) => percent(v, 1) },
  { id: 'seasonal', label: 'Estacionalidad', field: 'avgSeasonalAmpPct' as const, format: (v: number) => `+${numberDec(v, 1)}%` },
];

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function DataPage() {
  const defaultProduct = useMemo(() => analysis.products.find((p) => p.name === 'Tomate')?.id ?? 0, []);
  const [selectedId, setSelectedId] = useState(defaultProduct);
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [showRetail, setShowRetail] = useState(true);
  const [showWholesale, setShowWholesale] = useState(true);
  const [metricId, setMetricId] = useState('cv');
  const [indexCategory, setIndexCategory] = useState('Frutas');

  const product = analysis.products[selectedId];
  const baseFeatures = analysis.scenarios.base.products[selectedId].features;

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return analysis.products.filter((p) => {
      if (category !== 'Todos' && p.category !== category) return false;
      if (q && !normalize(p.name).includes(q)) return false;
      return true;
    });
  }, [category, query]);

  const metric = CATEGORY_METRICS.find((m) => m.id === metricId) ?? CATEGORY_METRICS[0];
  const catValues = analysis.categorySummary.map((c) => ({ ...c, value: c[metric.field] }));
  const maxVal = Math.max(...catValues.map((c) => c.value));
  const seasonMax = analysis.seasonality.reduce((a, b) => (b.value > a.value ? b : a));
  const seasonMin = analysis.seasonality.reduce((a, b) => (b.value < a.value ? b : a));
  const { quality } = analysis;

  return (
    <ChapterShell
      chapterId="datos"
      title="Explorador de precios"
      intro="Un vistazo interactivo al dataset de Piura: elige un producto, compara sus precios minorista y mayorista y descubre cómo se comporta la canasta por categoría y por mes."
      right={
        <div className="flex flex-wrap gap-2">
          <Chip color="#1F6F54">{numberInt(quality.rows)} filas</Chip>
          <Chip color="#D9774F">CSV original</Chip>
        </div>
      }
    >
      <div className="space-y-8">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Database} label="Observaciones" value={numberInt(quality.rows)} hint={`${quality.products} productos × ${quality.dates} fechas`} />
          <Stat icon={CalendarDays} label="Cortes mensuales" value={quality.cortes} hint={`${quality.months} meses: ene 2024 — mar 2026`} accent="blue" />
          <Stat icon={AlertTriangle} label="Precios en cero" value={quality.zeroRetail + quality.zeroWholesale} hint={`${quality.zeroRetail} minorista · ${quality.zeroWholesale} mayorista → se tratan como faltantes`} accent="harvest" />
          <Stat icon={CheckCircle2} label="Duplicados producto-fecha" value={quality.duplicateProductDate} hint={`${quality.nullRetail + quality.nullWholesale} celdas vacías de precio`} accent="sage" />
        </section>

        {/* Interactive explorer */}
        <section className="grid gap-4 xl:grid-cols-[340px_1fr]">
          <Card className="flex min-w-0 flex-col p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-[16px] font-semibold text-forest">Catálogo de productos</h2>
              <span className="font-mono text-[11px] text-muted">{filtered.length} / {analysis.products.length}</span>
            </div>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar producto…"
                aria-label="Buscar producto"
                className="field pl-9"
              />
            </div>
            <div className="thin-scroll -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1.5">
              {['Todos', ...analysis.categories].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    category === c ? 'bg-forest text-cream' : 'bg-cream text-muted hover:bg-cloud hover:text-ink'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="thin-scroll mt-2 max-h-[330px] space-y-1 overflow-y-auto pr-1 xl:max-h-[470px]">
              {filtered.length === 0 && (
                <div className="rounded-xl bg-cream/70 px-3 py-6 text-center text-xs text-muted">Sin resultados para “{query}”.</div>
              )}
              {filtered.map((p) => {
                const active = p.id === selectedId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                      active ? 'bg-forest text-cream shadow-sm' : 'hover:bg-cream'
                    }`}
                  >
                    <Dot color={CATEGORY_COLORS[p.category] ?? '#1F6F54'} className={active ? 'ring-2 ring-cream/30' : ''} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[12.5px] font-medium ${active ? 'text-cream' : 'text-ink'}`}>{p.name}</span>
                      <span className={`block text-[10px] ${active ? 'text-cream/55' : 'text-muted'}`}>
                        {p.category} · n={p.nRetail}
                      </span>
                    </span>
                    <span className={`shrink-0 font-mono text-[11px] ${active ? 'text-harvest' : 'text-muted'}`}>S/ {p.medianRetail.toFixed(2)}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="min-w-0 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip color={CATEGORY_COLORS[product.category] ?? '#1F6F54'}>
                    <Dot color={CATEGORY_COLORS[product.category] ?? '#1F6F54'} /> {product.category}
                  </Chip>
                  {product.zeros > 0 && <Chip color="#D9774F">{product.zeros} precio{product.zeros > 1 ? 's' : ''} en cero → faltante</Chip>}
                </div>
                <h2 className="mt-2.5 font-display text-[24px] font-semibold leading-tight tracking-tight text-forest sm:text-[28px]">
                  {product.name}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={12} /> Mercado Modelo de Piura
                  </span>
                  <span>Minorista: <span className="font-mono text-ink/80">{product.unitRetail}</span></span>
                  <span>Mayorista: <span className="font-mono text-ink/80">{product.unitWholesale}</span></span>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={showRetail}
                  onClick={() => {
                    if (showRetail && !showWholesale) return;
                    setShowRetail(!showRetail);
                  }}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition ${
                    showRetail ? 'border-leaf/40 bg-leaf/10 text-leaf' : 'border-line bg-white text-muted'
                  }`}
                >
                  <span className="h-0.5 w-4 rounded-full bg-[#1F6F54]" /> Minorista
                </button>
                <button
                  type="button"
                  aria-pressed={showWholesale}
                  onClick={() => {
                    if (showWholesale && !showRetail) return;
                    setShowWholesale(!showWholesale);
                  }}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition ${
                    showWholesale ? 'border-harvest/50 bg-harvest/15 text-[#8a5a0c]' : 'border-line bg-white text-muted'
                  }`}
                >
                  <span className="h-0.5 w-4 rounded-full bg-[#E8A33D]" /> Mayorista
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Mediana minorista</div>
                <div className="mt-1 font-display text-[20px] font-semibold leading-none text-forest">S/ {product.medianRetail.toFixed(2)}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Rango observado</div>
                <div className="mt-1 font-mono text-[13px] font-medium leading-none text-forest">S/ {product.minRetail.toFixed(2)} – {product.maxRetail.toFixed(2)}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">CV minorista</div>
                <div className="mt-1 font-display text-[20px] font-semibold leading-none text-forest">{percent(baseFeatures.cvRetail, 1)}</div>
              </div>
              <div className="rounded-xl bg-cream/80 p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Cobertura</div>
                <div className="mt-1 font-mono text-[13px] font-medium leading-none text-forest">{product.nRetail} obs.</div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between text-[11px] text-muted">
                <span>{formatDate(product.firstDate, 'long')} → {formatDate(product.lastDate, 'long')}</span>
                <span className="font-mono">S/ por unidad de medida</span>
              </div>
              <PriceSeriesChart product={product} showRetail={showRetail} showWholesale={showWholesale} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-[11.5px]">
              <span className="text-muted">Otros indicadores:</span>
              <Chip color="#1F6F54">Vol. semanal {formatFeature('volRetail', baseFeatures.volRetail)}</Chip>
              <Chip color="#E8A33D">Picos {formatFeature('spikeRate', baseFeatures.spikeRate)}</Chip>
              <Chip color="#3A7CA5">Rango p90/p10 {formatFeature('rangeRatio', baseFeatures.rangeRatio)}</Chip>
              <Chip color="#D9774F">Estacionalidad {formatFeature('seasonalAmp', baseFeatures.seasonalAmp)}</Chip>
              <Chip color="#7FA86A">Tendencia {formatFeature('trendAnnual', baseFeatures.trendAnnual)}/año</Chip>
            </div>
          </Card>
        </section>

        {/* Category comparison + seasonality */}
        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="eyebrow mb-1">Comparativa por categoría</div>
                <h2 className="font-display text-[20px] font-semibold text-forest">¿Dónde se mueven más los precios?</h2>
                <p className="mt-1 text-[12.5px] leading-5.5 text-muted">
                  Promedio simple de los productos de cada categoría. Haz clic en una categoría para ver su índice mensual.
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {CATEGORY_METRICS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetricId(m.id)}
                  aria-pressed={metricId === m.id}
                  className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
                    metricId === m.id ? 'bg-forest text-cream' : 'bg-cream text-muted hover:bg-cloud hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {catValues.map((c) => {
                const color = CATEGORY_COLORS[c.category] ?? '#1F6F54';
                const active = indexCategory === c.category;
                return (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() => setIndexCategory(c.category)}
                    aria-pressed={active}
                    className={`grid w-full grid-cols-[118px_1fr_54px] items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition sm:grid-cols-[140px_1fr_60px] ${
                      active ? 'bg-cream' : 'hover:bg-cream/60'
                    }`}
                  >
                    <span className={`truncate text-[12px] ${active ? 'font-semibold text-forest' : 'text-ink/80'}`}>{c.category}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-cloud">
                      <span
                        className="block h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(4, (c.value / maxVal) * 100)}%`, backgroundColor: color, opacity: active ? 1 : 0.82 }}
                      />
                    </span>
                    <span className="text-right font-mono text-[11.5px] text-ink/80">{metric.format(c.value)}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <div className="font-display text-[13.5px] font-semibold text-forest">
                  Índice mensual · <span style={{ color: CATEGORY_COLORS[indexCategory] }}>{indexCategory}</span>
                </div>
                <span className="font-mono text-[10px] text-muted">base 100 = mediana de cada producto</span>
              </div>
              <CategoryIndexChart category={indexCategory} color={CATEGORY_COLORS[indexCategory] ?? '#1F6F54'} />
              <p className="mt-1 text-[11.5px] leading-5 text-muted">
                Cada producto se normaliza por su propia mediana (100) y luego se toma la mediana mensual. Línea discontinua =
                índice de los 51 productos.
              </p>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="eyebrow mb-1">Estacionalidad</div>
            <h2 className="font-display text-[20px] font-semibold text-forest">El calendario de la canasta</h2>
            <p className="mt-1 text-[12.5px] leading-5.5 text-muted">
              Índice promedio por mes calendario: cada producto se normaliza por su mediana y se agrega por mes.
            </p>
            <div className="mt-4">
              <SeasonalityChart />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Callout variant="insight" title={`Pico en ${formatMonthLong(seasonMax.month)}`}>
                Índice promedio <strong>{numberDec(seasonMax.value, 1)}</strong> (base 100). Los meses de invierno concentran
                la mayor presión estacional sobre los precios minoristas.
              </Callout>
              <Callout variant="info" title={`Mínimo en ${formatMonthLong(seasonMin.month)}`}>
                Índice promedio <strong>{numberDec(seasonMin.value, 1)}</strong>. La dispersión entre meses es moderada, pero
                esconde dinámicas muy distintas por producto.
              </Callout>
            </div>
            <div className="mt-4 rounded-2xl bg-cream/70 p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-harvest" />
                <p className="text-[12.5px] leading-6 text-ink/80">
                  Un promedio mensual puede ocultar picos individuales. Por eso el clustering no usa el precio promedio, sino
                  métricas de dispersión y frecuencia de picos por producto.
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Data quality */}
        <section>
          <SectionTitle
            eyebrow="Calidad y cobertura"
            title="Lo que hay que saber antes de modelar"
            subtitle="Decisiones de limpieza aplicadas de forma consistente en los tres escenarios de outliers."
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <ul className="space-y-3 text-[13px] leading-6 text-ink/85">
                <li className="flex gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold">Sin nulos ni duplicados:</strong> {numberInt(quality.rows)} filas únicas
                    producto × fecha; {quality.nullRetail + quality.nullWholesale} celdas vacías de precio.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold">Precios en cero:</strong> {quality.zeroRetail} en minorista y{' '}
                    {quality.zeroWholesale} en mayorista se tratan como faltantes, no como precio S/ 0.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold">Unidades heterogéneas:</strong> {quality.mixedUnitsRetail.length} unidades
                    minoristas y {quality.mixedUnitsWholesale.length} mayoristas. Las features son relativas e invariantes a
                    escala (CV, retornos logarítmicos, ratios).
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-leaf" />
                  <span>
                    <strong className="font-semibold">Frecuencia irregular:</strong> los retornos se normalizan a una ventana de
                    7 días; productos con meses sin registro no se interpolan.
                  </span>
                </li>
              </ul>
            </Card>
            <Card className="p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle size={16} className="text-harvest" />
                <h3 className="font-display text-[15px] font-semibold text-forest">Cobertura parcial detectada</h3>
              </div>
              <div className="overflow-hidden rounded-xl border border-line">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th className="!text-right">Obs. minorista</th>
                      <th className="!text-right">Desde</th>
                      <th className="!text-right">Hasta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quality.productsWithGaps.map((p) => (
                      <tr key={p.name}>
                        <td className="font-medium">{p.name}</td>
                        <td className="text-right font-mono">{p.nRetail}</td>
                        <td className="text-right font-mono text-[11.5px]">{formatDate(p.firstDate)}</td>
                        <td className="text-right font-mono text-[11.5px]">{formatDate(p.lastDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-5 text-muted">
                <Info size={13} className="mt-0.5 shrink-0" />
                El resto de productos tiene ~150 observaciones minoristas. Leche evaporada y reconstituida son sustitutos que
                se relevan en periodos consecutivos; Mango edward tiene baja presencia fuera de temporada.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                <FileSpreadsheet size={13} /> Diccionario y metadatos oficiales disponibles en el capítulo de descargas.
              </div>
            </Card>
          </div>
        </section>
      </div>
    </ChapterShell>
  );
}
