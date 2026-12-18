import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  analysis,
  clusterColor,
  clusterName,
  K_VALUES,
  modelLabel,
  scenario,
  SCENARIO_ACCENT,
} from '../lib/data';
import type { ModelId, ProductSeriesRow, ScenarioId } from '../types';
import { fixed, formatDate, formatMonth, formatMonthLong, monthShort, numberDec, percent } from '../lib/format';

const GRID = '#E6E1D6';
const AXIS = '#74827a';
const FONT = { fontSize: 11, fill: AXIS };

type TipEntry = { name?: string; dataKey?: string | number; value?: number | null; color?: string; payload?: any };

function TipCard({ title, rows }: { title: string; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="min-w-[150px] rounded-xl border border-line bg-white/95 px-3 py-2.5 shadow-xl backdrop-blur">
      <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{title}</div>
      <div className="space-y-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-muted">
              {r.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />}
              {r.label}
            </span>
            <span className="font-mono font-medium text-ink">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Price series (product detail)
// ---------------------------------------------------------------------------
function PriceTip({ active, payload }: { active?: boolean; payload?: TipEntry[] }) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload as { date: string; retail: number | null; wholesale: number | null };
  const rows: { label: string; value: string; color?: string }[] = [];
  if (p.retail != null) rows.push({ label: 'Minorista', value: `S/ ${p.retail.toFixed(2)}`, color: '#1F6F54' });
  if (p.wholesale != null) rows.push({ label: 'Mayorista', value: `S/ ${p.wholesale.toFixed(2)}`, color: '#E8A33D' });
  return <TipCard title={formatDate(p.date, 'long')} rows={rows} />;
}

export function PriceSeriesChart({
  product,
  showRetail,
  showWholesale,
}: {
  product: ProductSeriesRow;
  showRetail: boolean;
  showWholesale: boolean;
}) {
  const data = useMemo(
    () =>
      product.series.map(([date, retail, wholesale]) => ({
        date,
        retail,
        wholesale,
      })),
    [product],
  );
  return (
    <div className="h-[300px] w-full sm:h-[330px]" role="img" aria-label={`Serie de precios de ${product.name}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(d: string) => formatMonth(d.slice(0, 7))}
            tick={FONT}
            minTickGap={46}
            tickLine={false}
            axisLine={{ stroke: GRID }}
          />
          <YAxis
            tick={FONT}
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={(v: number) => `S/ ${numberDec(v, 1)}`}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<PriceTip />} />
          {showWholesale && (
            <Line
              type="monotone"
              dataKey="wholesale"
              name="Mayorista"
              stroke="#E8A33D"
              strokeWidth={1.9}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls={false}
            />
          )}
          {showRetail && (
            <Line
              type="monotone"
              dataKey="retail"
              name="Minorista"
              stroke="#1F6F54"
              strokeWidth={2.4}
              dot={false}
              activeDot={{ r: 4.5 }}
              connectNulls={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Overall index (home + category)
// ---------------------------------------------------------------------------
function IndexTip({ active, payload, label, keys }: { active?: boolean; payload?: TipEntry[]; label?: string; keys: { key: string; name: string; color: string }[] }) {
  if (!active || !payload || !payload.length) return null;
  const rows = keys
    .map((k) => {
      const entry = payload.find((p) => p.dataKey === k.key);
      return entry && entry.value != null ? { label: k.name, value: numberDec(entry.value, 1), color: k.color } : null;
    })
    .filter(Boolean) as { label: string; value: string; color: string }[];
  return <TipCard title={formatMonth(String(label))} rows={rows} />;
}

export function OverallIndexArea({ height = 220, color = '#1F6F54' }: { height?: number; color?: string }) {
  const data = analysis.indexSeries.overall;
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Índice mensual normalizado de precios minoristas">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="areaIndex" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) => formatMonth(m)}
            tick={{ ...FONT, fontSize: 10 }}
            minTickGap={40}
            tickLine={false}
            axisLine={{ stroke: GRID }}
          />
          <YAxis tick={{ ...FONT, fontSize: 10 }} tickLine={false} axisLine={false} width={38} domain={['auto', 'auto']} tickFormatter={(v: number) => `${Math.round(v)}`} />
          <Tooltip content={<IndexTip keys={[{ key: 'value', name: 'Índice', color }]} />} />
          <ReferenceLine y={100} stroke="#B9C4BC" strokeDasharray="3 4" />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.4} fill="url(#areaIndex)" activeDot={{ r: 4 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryIndexChart({ category, color }: { category: string; color: string }) {
  const data = useMemo(() => {
    const overallMap = new Map(analysis.indexSeries.overall.map((p) => [p.month, p.value]));
    const catMap = new Map(analysis.indexSeries.byCategory[category].map((p) => [p.month, p.value]));
    const months = [...new Set([...overallMap.keys(), ...catMap.keys()])].sort();
    return months.map((m) => ({ month: m, category: catMap.get(m) ?? null, overall: overallMap.get(m) ?? null }));
  }, [category]);
  const keys = [
    { key: 'category', name: category, color },
    { key: 'overall', name: 'Total (51 productos)', color: '#9AA9A1' },
  ];
  return (
    <div className="h-[250px] w-full" role="img" aria-label={`Índice mensual de precios de ${category}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="month" tickFormatter={(m: string) => formatMonth(m)} tick={FONT} minTickGap={42} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis tick={FONT} tickLine={false} axisLine={false} width={40} domain={['auto', 'auto']} />
          <Tooltip content={<IndexTip keys={keys} />} />
          <ReferenceLine y={100} stroke="#B9C4BC" strokeDasharray="3 4" />
          <Line type="monotone" dataKey="overall" stroke="#9AA9A1" strokeWidth={1.8} dot={false} strokeDasharray="4 4" connectNulls />
          <Line type="monotone" dataKey="category" stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SeasonalityChart() {
  const data = analysis.seasonality;
  const maxVal = Math.max(...data.map((d) => d.value));
  return (
    <div className="h-[240px] w-full" role="img" aria-label="Índice estacional promedio por mes">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="month" tickFormatter={(m: number) => monthShort(m)} tick={FONT} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis
            tick={FONT}
            tickLine={false}
            axisLine={false}
            width={42}
            domain={[Math.floor((Math.min(...data.map((d) => d.value)) - 3) / 2) * 2, Math.ceil((maxVal + 2) / 2) * 2]}
            tickFormatter={(v: number) => `${v}`}
          />
          <Tooltip
            cursor={{ fill: 'rgba(14,59,50,0.05)' }}
            content={({ active, payload, label }: any) => {
              if (!active || !payload?.length) return null;
              const v = payload[0].value as number;
              return (
                <TipCard
                  title={formatMonthLong(Number(label))}
                  rows={[
                    { label: 'Índice estacional', value: numberDec(v, 1), color: v === maxVal ? '#E8A33D' : '#1F6F54' },
                    { label: 'Vs. base 100', value: `${v >= 100 ? '+' : ''}${numberDec(v - 100, 1)}`, color: '#9AA9A1' },
                  ]}
                />
              );
            }}
          />
          <ReferenceLine y={100} stroke="#AEB9B1" strokeDasharray="4 4" />
          <Bar dataKey="value" radius={[7, 7, 2, 2]} maxBarSize={34}>
            {data.map((d) => (
              <Cell key={d.month} fill={d.value === maxVal ? '#E8A33D' : d.value > 100 ? '#7FB069' : '#1F6F54'} fillOpacity={d.value >= 100 ? 0.95 : 0.78} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Elbow + silhouette curves
// ---------------------------------------------------------------------------
export function ElbowChart({
  scenarioId,
  selectedK,
  height = 230,
  showReference = true,
}: {
  scenarioId: ScenarioId;
  selectedK: number;
  height?: number;
  showReference?: boolean;
}) {
  const sc = scenario(scenarioId);
  const data = K_VALUES.map((k) => ({ k, inertia: sc.kmeans.byK[String(k)].inertia }));
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Curva de codo (inercia por K)">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 14, left: -10, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="k" tick={FONT} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis tick={FONT} tickLine={false} axisLine={false} width={46} tickFormatter={(v: number) => `${Math.round(v)}`} domain={['auto', 'auto']} />
          <Tooltip
            content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload;
              return <TipCard title={`K = ${p.k}`} rows={[{ label: 'Inercia', value: numberDec(p.inertia, 1), color: '#1F6F54' }]} />;
            }}
          />
          {showReference && (
            <>
              <ReferenceLine x={sc.meta.elbowK} stroke="#E8A33D" strokeDasharray="5 4" />
              <ReferenceLine x={selectedK} stroke="#0E3B32" strokeDasharray="3 3" strokeOpacity={0.55} />
            </>
          )}
          <Line type="monotone" dataKey="inertia" stroke="#1F6F54" strokeWidth={2.5} dot={{ r: 3, fill: '#1F6F54', strokeWidth: 0 }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SilhouetteChart({
  scenarioId,
  selectedK,
  height = 230,
  showAverage = true,
  showReference = true,
}: {
  scenarioId: ScenarioId;
  selectedK: number;
  height?: number;
  showAverage?: boolean;
  showReference?: boolean;
}) {
  const sc = scenario(scenarioId);
  const data = K_VALUES.map((k) => ({
    k,
    kmeans: sc.kmeans.byK[String(k)].silhouette,
    ward: sc.agnes.ward.byK[String(k)].silhouette,
    average: sc.agnes.average.byK[String(k)].silhouette,
  }));
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Curva de silueta por K y modelo">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="k" tick={FONT} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis tick={FONT} tickLine={false} axisLine={false} width={48} domain={[0, 0.7]} tickFormatter={(v: number) => fixed(v, 1)} />
          <Tooltip
            content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload;
              return (
                <TipCard
                  title={`K = ${p.k}`}
                  rows={[
                    { label: 'K-Means', value: fixed(p.kmeans, 3), color: '#1F6F54' },
                    { label: 'AGNES Ward', value: fixed(p.ward, 3), color: '#E8A33D' },
                    ...(showAverage ? [{ label: 'AGNES Average', value: fixed(p.average, 3), color: '#3A7CA5' }] : []),
                  ]}
                />
              );
            }}
          />
          {showReference && (
            <>
              <ReferenceLine x={sc.meta.silhouetteK} stroke="#E8A33D" strokeDasharray="5 4" />
              <ReferenceLine x={selectedK} stroke="#0E3B32" strokeDasharray="3 3" strokeOpacity={0.55} />
            </>
          )}
          <Line type="monotone" dataKey="ward" stroke="#E8A33D" strokeWidth={2} dot={{ r: 2.5, fill: '#E8A33D', strokeWidth: 0 }} activeDot={{ r: 4 }} />
          {showAverage && <Line type="monotone" dataKey="average" stroke="#3A7CA5" strokeWidth={1.9} strokeDasharray="5 4" dot={{ r: 2.5, fill: '#3A7CA5', strokeWidth: 0 }} activeDot={{ r: 4 }} />}
          <Line type="monotone" dataKey="kmeans" stroke="#1F6F54" strokeWidth={2.6} dot={{ r: 3, fill: '#1F6F54', strokeWidth: 0 }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PCA scatter
// ---------------------------------------------------------------------------
export function PcaScatter({
  scenarioId,
  model,
  k,
  selectedId,
  onSelect,
}: {
  scenarioId: ScenarioId;
  model: ModelId;
  k: number;
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const sc = scenario(scenarioId);
  const labels = model === 'kmeans' ? sc.kmeans.byK[String(k)].labels : model === 'ward' ? sc.agnes.ward.byK[String(k)].labels : sc.agnes.average.byK[String(k)].labels;
  const points = sc.products.map((p) => {
    const meta = analysis.products[p.id];
    return {
      id: p.id,
      x: p.pca[0],
      y: p.pca[1],
      name: meta.name,
      category: meta.category,
      cluster: labels[p.id],
      fill: clusterColor(labels[p.id]),
      features: p.features,
    };
  });
  const renderDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null) return <g />;
    const selected = payload.id === selectedId;
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onSelect(payload.id)}>
        <circle
          cx={cx}
          cy={cy}
          r={selected ? 7.5 : 5.2}
          fill={payload.fill}
          fillOpacity={selected ? 1 : 0.86}
          stroke={selected ? '#0E3B32' : '#ffffff'}
          strokeWidth={selected ? 2.2 : 1.2}
        />
        <title>{payload.name}</title>
      </g>
    );
  };
  const [ex1, ex2] = sc.pca.explained;
  return (
    <div className="h-[340px] w-full sm:h-[390px]" role="img" aria-label="Proyección PCA de productos coloreada por grupo">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 12, right: 16, bottom: 22, left: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" />
          <XAxis
            type="number"
            dataKey="x"
            name="PC1"
            tick={FONT}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tickFormatter={(v: number) => fixed(v, 1)}
            label={{ value: `PC1 · ${percent(ex1, 0)} de la varianza`, position: 'insideBottom', offset: -12, fill: AXIS, fontSize: 11 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="PC2"
            tick={FONT}
            tickLine={false}
            axisLine={false}
            width={44}
            tickFormatter={(v: number) => fixed(v, 1)}
            label={{ value: `PC2 · ${percent(ex2, 0)}`, angle: -90, position: 'insideLeft', offset: 8, fill: AXIS, fontSize: 11 }}
          />
          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload;
              return (
                <div className="w-[220px] rounded-xl border border-line bg-white/95 p-3 shadow-xl backdrop-blur">
                  <div className="font-display text-[13px] font-semibold leading-snug text-forest">{p.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">{p.category}</div>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: p.fill }}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.fill }} />
                    {clusterName(p.cluster, k)}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-line pt-2 text-[11px]">
                    <span className="text-muted">CV minorista</span>
                    <span className="text-right font-mono text-ink">{percent(p.features.cvRetail, 1)}</span>
                    <span className="text-muted">Vol. semanal</span>
                    <span className="text-right font-mono text-ink">{percent(p.features.volRetail, 1)}</span>
                    <span className="text-muted">Picos</span>
                    <span className="text-right font-mono text-ink">{percent(p.features.spikeRate, 1)}</span>
                    <span className="text-muted">Estacionalidad</span>
                    <span className="text-right font-mono text-ink">+{numberDec((Math.exp(p.features.seasonalAmp) - 1) * 100, 1)}%</span>
                  </div>
                </div>
              );
            }}
          />
          <Scatter data={points} shape={renderDot} isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small multiple for sensitivity
// ---------------------------------------------------------------------------
export function ScenarioMiniSilhouette({ scenarioId }: { scenarioId: ScenarioId }) {
  const sc = scenario(scenarioId);
  const data = K_VALUES.map((k) => ({
    k,
    kmeans: sc.kmeans.byK[String(k)].silhouette,
    ward: sc.agnes.ward.byK[String(k)].silhouette,
  }));
  return (
    <div className="h-[170px] w-full" role="img" aria-label={`Silueta por K en escenario ${sc.short}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="k" tick={{ ...FONT, fontSize: 10 }} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis tick={{ ...FONT, fontSize: 10 }} tickLine={false} axisLine={false} width={42} domain={[0, 0.7]} tickFormatter={(v: number) => fixed(v, 1)} />
          <Tooltip
            content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload;
              return (
                <TipCard
                  title={`K = ${p.k}`}
                  rows={[
                    { label: 'K-Means', value: fixed(p.kmeans, 3), color: '#1F6F54' },
                    { label: 'AGNES Ward', value: fixed(p.ward, 3), color: '#E8A33D' },
                  ]}
                />
              );
            }}
          />
          <Line type="monotone" dataKey="kmeans" stroke={SCENARIO_ACCENT[scenarioId]} strokeWidth={2.4} dot={{ r: 2.4, fill: SCENARIO_ACCENT[scenarioId], strokeWidth: 0 }} />
          <Line type="monotone" dataKey="ward" stroke="#9AA9A1" strokeWidth={1.8} strokeDasharray="4 4" dot={{ r: 2, fill: '#9AA9A1', strokeWidth: 0 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScenarioMiniElbow({ scenarioId }: { scenarioId: ScenarioId }) {
  const sc = scenario(scenarioId);
  const data = K_VALUES.map((k) => ({ k, inertia: sc.kmeans.byK[String(k)].inertia }));
  return (
    <div className="h-[150px] w-full" role="img" aria-label={`Codo por K en escenario ${sc.short}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="k" tick={{ ...FONT, fontSize: 10 }} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis tick={{ ...FONT, fontSize: 10 }} tickLine={false} axisLine={false} width={44} domain={['auto', 'auto']} tickFormatter={(v: number) => `${Math.round(v)}`} />
          <Tooltip
            content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              return <TipCard title={`K = ${payload[0].payload.k}`} rows={[{ label: 'Inercia', value: numberDec(payload[0].payload.inertia, 1), color: SCENARIO_ACCENT[scenarioId] }]} />;
            }}
          />
          <Line type="monotone" dataKey="inertia" stroke={SCENARIO_ACCENT[scenarioId]} strokeWidth={2.3} dot={{ r: 2.4, fill: SCENARIO_ACCENT[scenarioId], strokeWidth: 0 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ModelLegend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted">
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-0.5 w-4 rounded-full"
            style={{
              background: it.dashed ? `repeating-linear-gradient(to right, ${it.color} 0 4px, transparent 4px 7px)` : it.color,
            }}
          />
          {it.label}
        </span>
      ))}
    </div>
  );
}
