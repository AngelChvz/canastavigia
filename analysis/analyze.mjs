import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CSV_PATH = path.join(ROOT, 'data/raw/mimercado_dataset.csv');
const OUT_DATA_DIR = path.join(ROOT, 'src/data');
const OUT_PUBLIC_DIR = path.join(ROOT, 'public/descargas');

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------
const round = (v, d = 4) => {
  if (!Number.isFinite(v)) return null;
  const f = 10 ** d;
  return Math.round(v * f) / f;
};
const sum = (a) => a.reduce((s, v) => s + v, 0);
const mean = (a) => (a.length ? sum(a) / a.length : 0);
const variance = (a, ddof = 1) => {
  if (a.length <= ddof) return 0;
  const m = mean(a);
  return sum(a.map((v) => (v - m) ** 2)) / (a.length - ddof);
};
const std = (a, ddof = 1) => Math.sqrt(variance(a, ddof));
const median = (a) => quantile(a, 0.5);
function quantile(values, q) {
  if (!values.length) return 0;
  const a = [...values].sort((x, y) => x - y);
  const pos = (a.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return a[lo];
  return a[lo] + (a[hi] - a[lo]) * (pos - lo);
}
const mad = (a) => {
  const m = median(a);
  return median(a.map((v) => Math.abs(v - m)));
};
const isoFromCompact = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const monthFromIso = (iso) => iso.slice(0, 7);
const dayMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
const daysBetween = (a, b) => (dayMs(b) - dayMs(a)) / 86400000;

function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); field = ''; if (row.some((c) => c.length)) rows.push(row); row = []; }
    else if (ch !== '\r') field += ch;
  }
  if (field.length || row.length) { row.push(field); if (row.some((c) => c.length)) rows.push(row); }
  const headers = rows.shift();
  return rows.map((cells) => Object.fromEntries(headers.map((h, i) => [h.trim(), (cells[i] ?? '').trim()])));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ceil2 = (n) => (n * (n - 1)) / 2;

// ---------------------------------------------------------------------------
// CSV + base records
// ---------------------------------------------------------------------------
const rawRows = parseCsv(fs.readFileSync(CSV_PATH, 'utf8'));
const records = rawRows.map((r) => ({
  corte: isoFromCompact(r.FECHA_CORTE),
  registro: isoFromCompact(r.FECHA_REGISTRO),
  producto: r.PRODUCTO,
  categoria: r.CATEGORIA,
  mayor: Number(r.PRECIO_MAYORISTA),
  minor: Number(r.PRECIO_MINORISTA),
  uMay: r.UNIDAD_MEDIDA_MAY,
  uMin: r.UNIDAD_MEDIDA_MIN,
  distrito: r.DISTRITO,
  provincia: r.PROVINCIA,
  departamento: r.DEPARTAMENTO,
  ubigeo: r.UBIGEO,
}));

const productNames = [...new Set(records.map((r) => r.producto))].sort((a, b) => a.localeCompare(b, 'es'));

const products = productNames.map((name, id) => {
  const rows = records.filter((r) => r.producto === name).sort((a, b) => a.registro.localeCompare(b.registro));
  const categories = [...new Set(rows.map((r) => r.categoria))];
  const uMin = [...new Set(rows.map((r) => r.uMin))];
  const uMay = [...new Set(rows.map((r) => r.uMay))];
  return {
    id,
    name,
    category: categories[0],
    unitRetail: uMin.join(' / '),
    unitWholesale: uMay.join(' / '),
    rows,
  };
});

const categoryOrder = ['Frutas', 'Hortalizas', 'Tuberculos', 'Cereales', 'Menestras', 'Legumbres', 'Carnes y huevos', 'Agro-industriales'];
const categories = [...new Set(products.map((p) => p.category))].sort((a, b) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b));

// ---------------------------------------------------------------------------
// Feature extraction
// ---------------------------------------------------------------------------
// Observations for one channel, already scenario-processed: [{date, value}]
function seriesFeatures(obs) {
  const n = obs.length;
  if (n < 3) {
    return { n, cv: 0, volWeekly: 0, spikeRate: 0, maxSpike: 0, rangeRatio: 1, seasonalAmp: 0, trendAnnual: 0, meanPrice: mean(obs.map((o) => o.value)), medianPrice: median(obs.map((o) => o.value)) };
  }
  const prices = obs.map((o) => o.value);
  const cv = std(prices) / mean(prices);
  const zReturns = [];
  for (let i = 1; i < n; i++) {
    const dt = Math.max(0.5, daysBetween(obs[i - 1].date, obs[i].date));
    const r = Math.log(prices[i] / prices[i - 1]);
    zReturns.push((r / Math.sqrt(dt)) * Math.sqrt(7));
  }
  const volWeekly = std(zReturns);
  const medZ = median(zReturns);
  const madZ = mad(zReturns);
  const sigma = 1.4826 * madZ;
  const threshold = Math.max(0.12, 3.5 * sigma);
  const spikes = zReturns.map((z) => Math.abs(z - medZ) > threshold);
  const spikeRate = spikes.filter(Boolean).length / zReturns.length;
  const maxSpike = Math.max(...zReturns.map((z) => Math.abs(z - medZ)));
  const rangeRatio = quantile(prices, 0.9) / Math.max(1e-9, quantile(prices, 0.1));

  // Trend + seasonal amplitude on log prices
  const t0 = dayMs(obs[0].date);
  const xs = obs.map((o) => (dayMs(o.date) - t0) / 365.25);
  const ys = prices.map((p) => Math.log(p));
  const xm = mean(xs);
  const ym = mean(ys);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - xm) * (ys[i] - ym); den += (xs[i] - xm) ** 2; }
  const slope = den === 0 ? 0 : num / den;
  const intercept = ym - slope * xm;
  const resid = ys.map((y, i) => y - (intercept + slope * xs[i]));
  const monthGroups = new Map();
  obs.forEach((o, i) => {
    const m = Number(o.date.slice(5, 7));
    if (!monthGroups.has(m)) monthGroups.set(m, []);
    monthGroups.get(m).push(resid[i]);
  });
  const monthMeans = [...monthGroups.values()].map(mean);
  const seasonalAmp = monthMeans.length >= 6 ? Math.max(...monthMeans) - Math.min(...monthMeans) : 0;

  return {
    n,
    cv,
    volWeekly,
    spikeRate,
    maxSpike,
    rangeRatio,
    seasonalAmp,
    trendAnnual: slope,
    meanPrice: mean(prices),
    medianPrice: median(prices),
  };
}

function rollingMedian(values, half = 2) {
  return values.map((_, i) => {
    const win = values.slice(Math.max(0, i - half), Math.min(values.length, i + half + 1));
    return median(win);
  });
}

// Outlier flags using robust deviations from a centered rolling median of log price.
function detectOutliers(obs) {
  if (obs.length < 7) return obs.map(() => false);
  const logs = obs.map((o) => Math.log(o.value));
  const roll = rollingMedian(logs, 2);
  const resid = logs.map((v, i) => v - roll[i]);
  const mr = median(resid);
  const sigma = 1.4826 * mad(resid);
  const threshold = Math.max(0.07, 3.5 * sigma);
  return resid.map((r) => Math.abs(r - mr) > threshold);
}

function validObs(rows, key) {
  return rows
    .filter((r) => r[key] > 0)
    .map((r) => ({ date: r.registro, value: r[key] }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function winsorize(obs, pLow = 0.05, pHigh = 0.95) {
  const vals = obs.map((o) => o.value);
  const lo = quantile(vals, pLow);
  const hi = quantile(vals, pHigh);
  return obs.map((o) => ({ ...o, value: Math.min(hi, Math.max(lo, o.value)) }));
}

function removeOutliers(obs) {
  const flags = detectOutliers(obs);
  return { obs: obs.filter((_, i) => !flags[i]), flags, flaggedCount: flags.filter(Boolean).length };
}

const SCENARIOS = {
  base: {
    id: 'base',
    short: 'A · Base',
    name: 'A · Base con outliers',
    description: 'Todas las observaciones válidas (precios > 0). Los picos extremos se mantienen.',
  },
  winsor: {
    id: 'winsor',
    short: 'B · Winsorizado',
    name: 'B · Winsorizado p5–p95',
    description: 'Se recortan los precios de cada producto al percentil 5 y 95 de su propia serie.',
  },
  robust: {
    id: 'robust',
    short: 'C · Robusto',
    name: 'C · Robusto (elimina outliers)',
    description: 'Se eliminan observaciones atípicas detectadas con mediana móvil y MAD sobre el log-precio.',
  },
};

// Feature definitions (clustering uses transformed values, UI displays raw/readable)
const FEATURES = [
  { key: 'cvRetail', label: 'CV del precio minorista', short: 'CV minorista', hint: 'Dispersión relativa del precio minorista (desviación / media).' },
  { key: 'volRetail', label: 'Volatilidad semanal minorista', short: 'Vol. minorista', hint: 'Desviación estándar de retornos logarítmicos normalizados a 7 días (precio minorista).' },
  { key: 'spikeRate', label: 'Frecuencia de picos', short: 'Picos', hint: 'Proporción de retornos semanales que superan 3,5 desviaciones robustas (MAD).' },
  { key: 'rangeRatio', label: 'Rango p90/p10', short: 'Rango p90/p10', hint: 'Cociente entre el percentil 90 y el percentil 10 del precio minorista.' },
  { key: 'seasonalAmp', label: 'Amplitud estacional', short: 'Estacionalidad', hint: 'Amplitud (escala logarítmica) del componente mensual tras descontar la tendencia.' },
  { key: 'volWholesale', label: 'Volatilidad semanal mayorista', short: 'Vol. mayorista', hint: 'Desviación estándar de retornos logarítmicos semanales del precio mayorista.' },
];
const FEATURE_TRANSFORMS = {
  cvRetail: (v) => v,
  volRetail: (v) => v,
  spikeRate: (v) => Math.sqrt(Math.max(0, v)),
  rangeRatio: (v) => Math.log(Math.max(1e-9, v)),
  seasonalAmp: (v) => v,
  volWholesale: (v) => v,
};

// Build scenario datasets (obs per product/channel after scenario treatment)
function buildScenarioData(scenarioId) {
  return products.map((p) => {
    let retail = validObs(p.rows, 'minor');
    let wholesale = validObs(p.rows, 'mayor');
    if (scenarioId === 'winsor') {
      retail = winsorize(retail, 0.05, 0.95);
      wholesale = winsorize(wholesale, 0.05, 0.95);
    } else if (scenarioId === 'robust') {
      retail = removeOutliers(retail).obs;
      wholesale = removeOutliers(wholesale).obs;
    }
    const fr = seriesFeatures(retail);
    const fw = seriesFeatures(wholesale);
    const features = {
      cvRetail: fr.cv,
      volRetail: fr.volWeekly,
      spikeRate: fr.spikeRate,
      rangeRatio: fr.rangeRatio,
      seasonalAmp: fr.seasonalAmp,
      volWholesale: fw.volWeekly,
      // contextual (not clustered)
      trendAnnual: fr.trendAnnual,
      maxSpike: fr.maxSpike,
      nRetail: fr.n,
      medianRetail: fr.medianPrice,
    };
    return { id: p.id, raw: features };
  });
}

const baseData = buildScenarioData('base');
// Outlier diagnostics on baseline
const outlierInfo = products.map((p) => {
  const retail = validObs(p.rows, 'minor');
  const wholesale = validObs(p.rows, 'mayor');
  const rf = detectOutliers(retail);
  const wf = detectOutliers(wholesale);
  return {
    id: p.id,
    retailFlagged: rf.filter(Boolean).length,
    wholesaleFlagged: wf.filter(Boolean).length,
    retailOutlierDates: retail.filter((_, i) => rf[i]).map((o) => o.date),
  };
});

// ---------------------------------------------------------------------------
// Linear algebra / clustering algorithms
// ---------------------------------------------------------------------------
function standardize(matrix) {
  const n = matrix.length;
  const d = matrix[0].length;
  const means = Array(d).fill(0);
  const sds = Array(d).fill(0);
  for (let j = 0; j < d; j++) {
    const col = matrix.map((r) => r[j]);
    means[j] = mean(col);
    sds[j] = std(col) || 1;
  }
  const Z = matrix.map((r) => r.map((v, j) => (v - means[j]) / sds[j]));
  return { Z, means, sds };
}

function euclid(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; }
  return Math.sqrt(s);
}
function euclid2(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; }
  return s;
}

function pairwiseDistances(X) {
  const n = X.length;
  const D = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const d = euclid(X[i], X[j]);
    D[i][j] = d; D[j][i] = d;
  }
  return D;
}

function kmeans(X, k, { nInit = 60, maxIter = 250, seed = 12345 } = {}) {
  const n = X.length;
  const d = X[0].length;
  const rng = mulberry32(seed + k * 97);
  let best = null;
  for (let init = 0; init < nInit; init++) {
    // k-means++ init
    const centroids = [];
    const first = Math.floor(rng() * n);
    centroids.push([...X[first]]);
    while (centroids.length < k) {
      const d2 = X.map((x) => Math.min(...centroids.map((c) => euclid2(x, c))));
      const total = sum(d2);
      let idx;
      if (total === 0) idx = Math.floor(rng() * n);
      else {
        let r = rng() * total;
        idx = 0;
        for (let i = 0; i < n; i++) { r -= d2[i]; if (r <= 0) { idx = i; break; } }
      }
      centroids.push([...X[idx]]);
    }
    let labels = new Array(n).fill(-1);
    for (let iter = 0; iter < maxIter; iter++) {
      const newLabels = X.map((x) => {
        let bestC = 0, bestD = Infinity;
        for (let c = 0; c < k; c++) { const dd = euclid2(x, centroids[c]); if (dd < bestD) { bestD = dd; bestC = c; } }
        return bestC;
      });
      // handle empty clusters: take farthest point from its centroid
      const counts = new Array(k).fill(0);
      newLabels.forEach((c) => counts[c]++);
      for (let c = 0; c < k; c++) {
        if (counts[c] === 0) {
          let far = 0, farD = -1;
          for (let i = 0; i < n; i++) {
            if (counts[newLabels[i]] <= 1) continue;
            const dd = euclid2(X[i], centroids[newLabels[i]]);
            if (dd > farD) { farD = dd; far = i; }
          }
          counts[newLabels[far]]--;
          newLabels[far] = c;
          counts[c] = 1;
        }
      }
      const unchanged = newLabels.every((c, i) => c === labels[i]);
      labels = newLabels;
      for (let c = 0; c < k; c++) {
        const pts = X.filter((_, i) => labels[i] === c);
        centroids[c] = Array.from({ length: d }, (_, j) => mean(pts.map((p) => p[j])));
      }
      if (unchanged) break;
    }
    const inertia = sum(X.map((x, i) => euclid2(x, centroids[labels[i]])));
    if (!best || inertia < best.inertia) best = { labels: [...labels], centroids: centroids.map((c) => [...c]), inertia };
  }
  return best;
}

function silhouette(D, labels) {
  const n = labels.length;
  const groups = new Map();
  labels.forEach((c, i) => { if (!groups.has(c)) groups.set(c, []); groups.get(c).push(i); });
  if (groups.size < 2) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const own = groups.get(labels[i]);
    if (own.length <= 1) continue;
    let a = 0;
    for (const j of own) if (j !== i) a += D[i][j];
    a /= own.length - 1;
    let b = Infinity;
    for (const [c, idxs] of groups) {
      if (c === labels[i]) continue;
      let s = 0;
      for (const j of idxs) s += D[i][j];
      b = Math.min(b, s / idxs.length);
    }
    total += (b - a) / Math.max(a, b, 1e-12);
  }
  return total / n;
}

// AGNES (bottom-up agglomerative). Ward or average linkage.
function agnes(X, linkage = 'ward') {
  const n = X.length;
  let clusters = X.map((x, i) => ({ id: i, size: 1, members: [i], centroid: [...x] }));
  const merges = [];
  let nextId = n;
  const D = linkage === 'average' ? pairwiseDistances(X) : null;
  // For average, maintain distance matrix between current clusters keyed by node id
  const distMap = new Map();
  const setD = (a, b, v) => { distMap.set(`${Math.min(a, b)}:${Math.max(a, b)}`, v); };
  const getD = (a, b) => distMap.get(`${Math.min(a, b)}:${Math.max(a, b)}`);
  if (linkage === 'average') {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) setD(i, j, D[i][j]);
  }
  while (clusters.length > 1) {
    let bestI = 0, bestJ = 1, bestCost = Infinity;
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const a = clusters[i], b = clusters[j];
        let cost;
        if (linkage === 'ward') {
          cost = (a.size * b.size / (a.size + b.size)) * euclid2(a.centroid, b.centroid);
        } else {
          cost = getD(a.id, b.id);
        }
        if (cost < bestCost - 1e-12) { bestCost = cost; bestI = i; bestJ = j; }
      }
    }
    const a = clusters[bestI];
    const b = clusters[bestJ];
    const size = a.size + b.size;
    const centroid = a.centroid.map((v, j) => (v * a.size + b.centroid[j] * b.size) / size);
    const height = linkage === 'ward' ? Math.sqrt(2 * bestCost) : bestCost;
    const node = { id: nextId++, size, members: [...a.members, ...b.members], centroid };
    merges.push({ a: a.id, b: b.id, h: height, size });
    if (linkage === 'average') {
      for (const c of clusters) {
        if (c.id === a.id || c.id === b.id) continue;
        const d = (a.size * getD(a.id, c.id) + b.size * getD(b.id, c.id)) / size;
        setD(node.id, c.id, d);
      }
    }
    clusters = clusters.filter((c) => c !== a && c !== b);
    clusters.push(node);
  }
  return { merges, root: nextId - 1, linkage };
}

function cutDendrogram(merges, n, k) {
  // Each merge creates node n+i; active nodes are those created within steps that were not later merged.
  const steps = Math.max(0, n - k);
  const nodeMembers = new Map();
  for (let i = 0; i < n; i++) nodeMembers.set(i, [i]);
  for (let i = 0; i < merges.length; i++) {
    const { a, b } = merges[i];
    const ma = nodeMembers.get(a);
    const mb = nodeMembers.get(b);
    nodeMembers.set(n + i, [...ma, ...mb]);
  }
  // Determine active clusters after processing 'steps' merges:
  // Each merge creates node n+i; active nodes are those created within steps that were not later merged.
  const active = new Set();
  for (let i = 0; i < n; i++) active.add(i);
  for (let i = 0; i < steps; i++) {
    active.delete(merges[i].a);
    active.delete(merges[i].b);
    active.add(n + i);
  }
  const labels = new Array(n).fill(-1);
  let cid = 0;
  const activeList = [...active].sort((x, y) => Math.min(...nodeMembers.get(x)) - Math.min(...nodeMembers.get(y)));
  for (const node of activeList) {
    for (const leaf of nodeMembers.get(node)) labels[leaf] = cid;
    cid++;
  }
  return labels;
}

function copheneticCorrelation(merges, X) {
  const n = X.length;
  const D = pairwiseDistances(X);
  // Build tree nodes
  const nodes = new Map();
  for (let i = 0; i < n; i++) nodes.set(i, { id: i, h: 0, parent: null });
  merges.forEach((m, idx) => nodes.set(n + idx, { id: n + idx, h: m.h, parent: null }));
  merges.forEach((m, idx) => { nodes.get(m.a).parent = n + idx; nodes.get(m.b).parent = n + idx; });
  const coph = [];
  const orig = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    let u = i, v = j;
    const anc = new Set();
    while (u !== null) { anc.add(u); u = nodes.get(u).parent; }
    while (!anc.has(v)) v = nodes.get(v).parent;
    coph.push(nodes.get(v).h);
    orig.push(D[i][j]);
  }
  const mc = mean(coph), mo = mean(orig);
  let num = 0, dc = 0, dO = 0;
  for (let i = 0; i < coph.length; i++) {
    num += (coph[i] - mc) * (orig[i] - mo);
    dc += (coph[i] - mc) ** 2;
    dO += (orig[i] - mo) ** 2;
  }
  return num / Math.sqrt(dc * dO) || 0;
}

function jacobiEigen(S) {
  const n = S.length;
  const A = S.map((r) => [...r]);
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let iter = 0; iter < 100; iter++) {
    let p = 0, q = 1, maxVal = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j]) > maxVal) { maxVal = Math.abs(A[i][j]); p = i; q = j; }
    }
    if (maxVal < 1e-12) break;
    const phi = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]);
    const c = Math.cos(phi), s = Math.sin(phi);
    for (let k = 0; k < n; k++) {
      const akp = A[k][p], akq = A[k][q];
      A[k][p] = c * akp - s * akq;
      A[k][q] = s * akp + c * akq;
    }
    for (let k = 0; k < n; k++) {
      const apk = A[p][k], aqk = A[q][k];
      A[p][k] = c * apk - s * aqk;
      A[q][k] = s * apk + c * aqk;
    }
    for (let k = 0; k < n; k++) {
      const vkp = V[k][p], vkq = V[k][q];
      V[k][p] = c * vkp - s * vkq;
      V[k][q] = s * vkp + c * vkq;
    }
  }
  const eig = Array.from({ length: n }, (_, i) => ({ value: A[i][i], vector: V.map((row) => row[i]) }));
  eig.sort((a, b) => b.value - a.value);
  return eig;
}

function computePca(X) {
  const n = X.length, d = X[0].length;
  const C = Array.from({ length: d }, () => Array(d).fill(0));
  for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) {
    let s = 0;
    for (let r = 0; r < n; r++) s += (X[r][i] * X[r][j]) / (n - 1);
    C[i][j] = s;
  }
  const eig = jacobiEigen(C);
  const total = sum(eig.map((e) => e.value));
  const scores = X.map((row) => {
    const pc1 = sum(row.map((v, j) => v * eig[0].vector[j]));
    const pc2 = sum(row.map((v, j) => v * eig[1].vector[j]));
    return [pc1, pc2];
  });
  return {
    explained: eig.slice(0, 3).map((e) => e.value / total),
    eigenvalues: eig.map((e) => e.value),
    eigenvaluesAll: eig.map((e) => e.value),
    coords: scores,
    loadings: FEATURES.map((f, j) => ({ feature: f.key, pc1: eig[0].vector[j], pc2: eig[1].vector[j] })),
  };
}

function adjustedRandIndex(a, b) {
  const n = a.length;
  const cont = new Map();
  let sa = new Map(), sb = new Map();
  for (let i = 0; i < n; i++) {
    const key = `${a[i]}|${b[i]}`;
    cont.set(key, (cont.get(key) || 0) + 1);
    sa.set(a[i], (sa.get(a[i]) || 0) + 1);
    sb.set(b[i], (sb.get(b[i]) || 0) + 1);
  }
  let index = 0;
  for (const v of cont.values()) index += ceil2(v);
  let ia = 0; for (const v of sa.values()) ia += ceil2(v);
  let ib = 0; for (const v of sb.values()) ib += ceil2(v);
  const expected = (ia * ib) / ceil2(n);
  const maxIndex = 0.5 * (ia + ib);
  return maxIndex - expected === 0 ? 1 : (index - expected) / (maxIndex - expected);
}

function normalizedMutualInformation(a, b) {
  const n = a.length;
  const cont = new Map();
  const sa = new Map(), sb = new Map();
  for (let i = 0; i < n; i++) {
    const key = `${a[i]}|${b[i]}`;
    cont.set(key, (cont.get(key) || 0) + 1);
    sa.set(a[i], (sa.get(a[i]) || 0) + 1);
    sb.set(b[i], (sb.get(b[i]) || 0) + 1);
  }
  let mi = 0;
  for (const [key, v] of cont) {
    const [xs, ys] = key.split('|');
    const x = Number(xs), y = Number(ys);
    mi += (v / n) * Math.log((v * n) / (sa.get(x) * sb.get(y)));
  }
  const h = (m) => { let s = 0; for (const v of m.values()) { const p = v / n; s -= p * Math.log(p); } return s; };
  const ha = h(sa), hb = h(sb);
  return ha + hb === 0 ? 1 : mi / ((ha + hb) / 2);
}

function knnLoo(X, labels, kNeighbors) {
  const n = X.length;
  const preds = [];
  for (let i = 0; i < n; i++) {
    const dists = [];
    for (let j = 0; j < n; j++) if (j !== i) dists.push({ j, d: euclid2(X[i], X[j]) });
    dists.sort((a, b) => a.d - b.d);
    const neigh = dists.slice(0, Math.min(kNeighbors, dists.length));
    const votes = new Map();
    for (const nb of neigh) votes.set(labels[nb.j], (votes.get(labels[nb.j]) || 0) + 1);
    let bestLabel = null, bestVotes = -1, bestDist = Infinity;
    for (const nb of neigh) {
      const v = votes.get(labels[nb.j]);
      if (v > bestVotes || (v === bestVotes && nb.d < bestDist)) {
        bestVotes = v; bestDist = nb.d; bestLabel = labels[nb.j];
      }
    }
    preds.push(bestLabel);
  }
  const acc = preds.filter((p, i) => p === labels[i]).length / n;
  const classes = [...new Set(labels)];
  let f1sum = 0;
  for (const c of classes) {
    let tp = 0, fp = 0, fn = 0;
    for (let i = 0; i < n; i++) {
      const t = labels[i] === c, p = preds[i] === c;
      if (t && p) tp++; else if (!t && p) fp++; else if (t && !p) fn++;
    }
    const prec = tp + fp === 0 ? 0 : tp / (tp + fp);
    const rec = tp + fn === 0 ? 0 : tp / (tp + fn);
    f1sum += prec + rec === 0 ? 0 : (2 * prec * rec) / (prec + rec);
  }
  return { accuracy: acc, macroF1: f1sum / classes.length, predictions: preds };
}

// Order clusters by average z-scored feature value (low -> high volatility)
function orderClustersByVolatility(labels, Z) {
  const groups = new Map();
  labels.forEach((c, i) => { if (!groups.has(c)) groups.set(c, []); groups.get(c).push(i); });
  const scored = [...groups.entries()].map(([c, idxs]) => ({
    c,
    score: mean(idxs.map((i) => mean(Z[i]))),
  })).sort((a, b) => a.score - b.score);
  const map = new Map(scored.map((s, rank) => [s.c, rank]));
  return labels.map((c) => map.get(c));
}

function elbowK(ks, inertias) {
  // Kneedle-style: max perpendicular distance to chord joining first and last point (normalized axes)
  const xMin = ks[0], xMax = ks[ks.length - 1];
  const yMin = Math.min(...inertias), yMax = Math.max(...inertias);
  const nx = (v) => (v - xMin) / (xMax - xMin || 1);
  const ny = (v) => (v - yMin) / (yMax - yMin || 1);
  const x1 = nx(ks[0]), y1 = ny(inertias[0]), x2 = nx(ks[ks.length - 1]), y2 = ny(inertias[inertias.length - 1]);
  let bestK = ks[0], bestD = -Infinity;
  ks.forEach((k, i) => {
    const x = nx(k), y = ny(inertias[i]);
    const d = Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / Math.hypot(y2 - y1, x2 - x1);
    // Signed distance below the chord (larger = further below = better elbow)
    if (y < y1 + ((y2 - y1) * (x - x1)) / (x2 - x1) && d > bestD) { bestD = d; bestK = k; }
  });
  return bestK;
}

// ---------------------------------------------------------------------------
// Run full pipeline per scenario
// ---------------------------------------------------------------------------
function runScenario(scenarioId) {
  const data = buildScenarioData(scenarioId);
  const Xt = data.map((p) => FEATURES.map((f) => FEATURE_TRANSFORMS[f.key](p.raw[f.key])));
  const { Z } = standardize(Xt);
  const D = pairwiseDistances(Z);
  const pca = computePca(Z);
  const ks = [2, 3, 4, 5, 6, 7, 8, 9, 10];

  const kmByK = {};
  const agWardByK = {};
  const agAvgByK = {};
  const knnByK = {};
  const compByK = {};
  const ksK = [];
  const inertias = [];
  let bestSil = { k: 2, score: -Infinity };
  let bestSilWard = { k: 2, score: -Infinity };

  for (const k of ks) {
    const km = kmeans(Z, k);
    const kmLabels = orderClustersByVolatility(km.labels, Z);
    const kmSil = silhouette(D, kmLabels);
    kmByK[k] = { labels: kmLabels, silhouette: round(kmSil), inertia: round(km.inertia) };
    ksK.push(k); inertias.push(km.inertia);
    if (kmSil > bestSil.score) bestSil = { k, score: kmSil };
  }

  // AGNES fits once per linkage, then cuts for each k
  const ward = agnes(Z, 'ward');
  const average = agnes(Z, 'average');
  const wardCoph = copheneticCorrelation(ward.merges, Z);
  const avgCoph = copheneticCorrelation(average.merges, Z);

  for (const k of ks) {
    const wRaw = cutDendrogram(ward.merges, Z.length, k);
    const aRaw = cutDendrogram(average.merges, Z.length, k);
    const wLabels = orderClustersByVolatility(wRaw, Z);
    const aLabels = orderClustersByVolatility(aRaw, Z);
    const wSil = silhouette(D, wLabels);
    const aSil = silhouette(D, aLabels);
    agWardByK[k] = { labels: wLabels, silhouette: round(wSil) };
    agAvgByK[k] = { labels: aLabels, silhouette: round(aSil) };
    if (wSil > bestSilWard.score) bestSilWard = { k, score: wSil };

    // KNN validation for K-Means partition at this k
    let bestKnn = null;
    for (const nNeighbors of [1, 3, 5, 7, 9]) {
      const res = knnLoo(Z, kmByK[k].labels, nNeighbors);
      if (!bestKnn || res.accuracy > bestKnn.accuracy + 1e-12 || (Math.abs(res.accuracy - bestKnn.accuracy) < 1e-12 && res.macroF1 > bestKnn.macroF1)) {
        bestKnn = { neighbors: nNeighbors, accuracy: res.accuracy, macroF1: res.macroF1 };
      }
    }
    knnByK[k] = { neighbors: bestKnn.neighbors, accuracy: round(bestKnn.accuracy), macroF1: round(bestKnn.macroF1) };

    compByK[k] = {
      ariKmWard: round(adjustedRandIndex(kmByK[k].labels, wLabels)),
      nmiKmWard: round(normalizedMutualInformation(kmByK[k].labels, wLabels)),
      ariKmAver: round(adjustedRandIndex(kmByK[k].labels, aLabels)),
      nmiKmAver: round(normalizedMutualInformation(kmByK[k].labels, aLabels)),
      ariWardAver: round(adjustedRandIndex(wLabels, aLabels)),
    };
  }

  const eK = elbowK(ksK, inertias);
  const meta = {
    elbowK: eK,
    silhouetteK: bestSil.k,
    silhouetteMax: round(bestSil.score),
    agnesWardSilhouetteK: bestSilWard.k,
    agnesWardSilhouetteMax: round(bestSilWard.score),
    agnesWardCophenetic: round(wardCoph),
    agnesAverageCophenetic: round(avgCoph),
  };

  return {
    id: scenarioId,
    name: SCENARIOS[scenarioId].name,
    short: SCENARIOS[scenarioId].short,
    description: SCENARIOS[scenarioId].description,
    meta,
    products: data.map((p, i) => ({
      id: p.id,
      features: {
        cvRetail: round(p.raw.cvRetail, 5),
        volRetail: round(p.raw.volRetail, 5),
        spikeRate: round(p.raw.spikeRate, 4),
        rangeRatio: round(p.raw.rangeRatio, 4),
        seasonalAmp: round(p.raw.seasonalAmp, 4),
        volWholesale: round(p.raw.volWholesale, 5),
        trendAnnual: round(p.raw.trendAnnual, 4),
        maxSpike: round(p.raw.maxSpike, 3),
        nRetail: p.raw.nRetail,
        medianRetail: round(p.raw.medianRetail, 3),
      },
      z: Z[i].map((v) => round(v, 4)),
      pca: pca.coords[i].map((v) => round(v, 4)),
    })),
    pca: {
      explained: pca.explained.map((v) => round(v, 4)),
      loadings: pca.loadings.map((l) => ({ feature: l.feature, pc1: round(l.pc1, 3), pc2: round(l.pc2, 3) })),
    },
    kmeans: { byK: kmByK },
    agnes: {
      ward: { byK: agWardByK, cophenetic: round(wardCoph), merges: ward.merges.map((m) => ({ a: m.a, b: m.b, h: round(m.h, 4) })) },
      average: { byK: agAvgByK, cophenetic: round(avgCoph), merges: average.merges.map((m) => ({ a: m.a, b: m.b, h: round(m.h, 4) })) },
    },
    knn: { byK: knnByK },
    comparison: { byK: compByK },
  };
}

console.log('Running pipeline for scenarios...');
const scenarios = {
  base: runScenario('base'),
  winsor: runScenario('winsor'),
  robust: runScenario('robust'),
};

// ---------------------------------------------------------------------------
// EDA summaries & supporting series
// ---------------------------------------------------------------------------
const productSummaries = products.map((p) => {
  const retail = validObs(p.rows, 'minor');
  const wholesale = validObs(p.rows, 'mayor');
  const series = p.rows
    .slice()
    .sort((a, b) => a.registro.localeCompare(b.registro))
    .map((r) => [r.registro, r.minor > 0 ? r.minor : null, r.mayor > 0 ? r.mayor : null]);
  const monthGroups = new Map();
  retail.forEach((o) => {
    const m = monthFromIso(o.date);
    if (!monthGroups.has(m)) monthGroups.set(m, []);
    monthGroups.get(m).push(o.value);
  });
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    unitRetail: p.unitRetail,
    unitWholesale: p.unitWholesale,
    nRecords: p.rows.length,
    nRetail: retail.length,
    nWholesale: wholesale.length,
    zeros: p.rows.filter((r) => r.minor <= 0 || r.mayor <= 0).length,
    firstDate: p.rows[0].registro,
    lastDate: p.rows[p.rows.length - 1].registro,
    medianRetail: round(median(retail.map((o) => o.value)), 2),
    minRetail: round(Math.min(...retail.map((o) => o.value)), 2),
    maxRetail: round(Math.max(...retail.map((o) => o.value)), 2),
    medianWholesale: round(median(wholesale.map((o) => o.value)), 2),
    series,
    monthlyRetail: [...monthGroups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, vals]) => [month, round(median(vals), 2)]),
  };
});

// Monthly normalized index (each product's price / its baseline median * 100)
const productBaseline = new Map(productSummaries.map((p) => [p.id, p.medianRetail]));
const monthlyByCategory = {};
const monthlyOverall = new Map();
for (const p of products) {
  const retail = validObs(p.rows, 'minor');
  for (const o of retail) {
    const month = monthFromIso(o.date);
    const idx = (o.value / productBaseline.get(p.id)) * 100;
    if (!monthlyOverall.has(month)) monthlyOverall.set(month, []);
    monthlyOverall.get(month).push(idx);
    if (!monthlyByCategory[p.category]) monthlyByCategory[p.category] = new Map();
    const cm = monthlyByCategory[p.category];
    if (!cm.has(month)) cm.set(month, []);
    cm.get(month).push(idx);
  }
}
const allMonths = [...monthlyOverall.keys()].sort();
const indexSeries = {
  overall: allMonths.map((month) => ({ month, value: round(median(monthlyOverall.get(month)), 1) })),
  byCategory: Object.fromEntries(categories.map((c) => [
    c,
    [...monthlyByCategory[c].entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, vals]) => ({ month, value: round(median(vals), 1) })),
  ])),
};

// Seasonality: average normalized index by calendar month (from monthly index overall)
const seasonalityMap = new Map();
for (const point of indexSeries.overall) {
  const m = Number(point.month.slice(5, 7));
  if (!seasonalityMap.has(m)) seasonalityMap.set(m, []);
  seasonalityMap.get(m).push(point.value);
}
const seasonality = Array.from({ length: 12 }, (_, i) => ({
  month: i + 1,
  value: round(mean(seasonalityMap.get(i + 1) || [100]), 1),
}));

const outlierCounts = {
  retail: sum(outlierInfo.map((o) => o.retailFlagged)),
  wholesale: sum(outlierInfo.map((o) => o.wholesaleFlagged)),
  totalObsRetail: sum(productSummaries.map((p) => p.nRetail)),
  totalObsWholesale: sum(productSummaries.map((p) => p.nWholesale)),
  productsWithRetailOutliers: outlierInfo.filter((o) => o.retailFlagged > 0).length,
  byProduct: outlierInfo.map((o) => ({ ...o, name: products[o.id].name })),
};

const categorySummary = categories.map((category) => {
  const ps = baseData.filter((_, i) => products[i].category === category);
  const prods = products.filter((p) => p.category === category);
  return {
    category,
    products: prods.length,
    records: records.filter((r) => r.categoria === category).length,
    avgCvRetail: round(mean(ps.map((p) => p.raw.cvRetail)), 4),
    avgVolRetail: round(mean(ps.map((p) => p.raw.volRetail)), 4),
    avgSpikeRate: round(mean(ps.map((p) => p.raw.spikeRate)), 4),
    avgSeasonalAmpPct: round(mean(ps.map((p) => (Math.exp(p.raw.seasonalAmp) - 1) * 100)), 1),
  };
});

const uniqueDates = [...new Set(records.map((r) => r.registro))].sort();
const firstDate = uniqueDates[0];
const lastDate = uniqueDates[uniqueDates.length - 1];
const quality = {
  rows: records.length,
  products: products.length,
  categories: categories.length,
  dates: uniqueDates.length,
  cortes: new Set(records.map((r) => r.corte)).size,
  months: allMonths.length,
  firstDate,
  lastDate,
  zeroRetail: records.filter((r) => r.minor <= 0).length,
  zeroWholesale: records.filter((r) => r.mayor <= 0).length,
  duplicateProductDate: records.length - new Set(records.map((r) => `${r.producto}|${r.registro}`)).size,
  nullRetail: rawRows.filter((r) => !r.PRECIO_MINORISTA).length,
  nullWholesale: rawRows.filter((r) => !r.PRECIO_MAYORISTA).length,
  productsWithGaps: productSummaries.filter((p) => p.nRetail < 140).map((p) => ({ name: p.name, nRetail: p.nRetail, firstDate: p.firstDate, lastDate: p.lastDate })),
  mixedUnitsRetail: [...new Set(records.map((r) => r.uMin))],
  mixedUnitsWholesale: [...new Set(records.map((r) => r.uMay))],
};

// Recommendations (chosen after inspecting silhouette/elbow; see README)
// We compute heuristic and then make an explicit documented recommendation from baseline.
const baselineMeta = scenarios.base.meta;
console.log('\n=== BASELINE META ===');
console.log(baselineMeta);
for (const [sid, sc] of Object.entries(scenarios)) {
  console.log(`\n=== SCENARIO ${sid} ===`);
  console.log('meta', sc.meta);
  for (const k of [2, 3, 4, 5, 6]) {
    console.log(`k=${k}`, {
      kmSil: sc.kmeans.byK[k].silhouette,
      kmInertia: sc.kmeans.byK[k].inertia,
      wardSil: sc.agnes.ward.byK[k].silhouette,
      avgSil: sc.agnes.average.byK[k].silhouette,
      knn: sc.knn.byK[k],
      comp: sc.comparison.byK[k],
    });
  }
  console.log('sizes km k=3,4:', [3, 4].map((k) => {
    const counts = {};
    sc.kmeans.byK[k].labels.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
    return `k${k}:${JSON.stringify(counts)}`;
  }).join(' '));
}
console.log('\nOutliers:', { retail: outlierCounts.retail, wholesale: outlierCounts.wholesale, productsWithRetail: outlierCounts.productsWithRetailOutliers });
console.log('Category summary:', categorySummary);
console.log('Quality:', quality);
console.log('Seasonality:', seasonality.map((s) => `${s.month}:${s.value}`).join(' '));

// Print baseline cluster assignments for k=3 and k=4
for (const k of [3, 4]) {
  console.log(`\n--- Baseline K-Means k=${k} ---`);
  const labels = scenarios.base.kmeans.byK[k].labels;
  for (let c = 0; c < k; c++) {
    console.log(`Cluster ${c}:`, products.filter((p) => labels[p.id] === c).map((p) => p.name).join(' | '));
  }
}

// Recommended K: combination of elbow, silhouette and hierarchical agreement (documented in UI)
const recommendedK = 4;
console.log('\nRecommended K:', recommendedK);

// Cross-scenario sensitivity at recommendedK (K-Means, ordered labels)
const sensitivity = {
  recommendedK,
  pairs: [],
  agreementByK: { winsor: {}, robust: {} },
  productAssignments: products.map((p) => ({ id: p.id, name: p.name, category: p.category })),
};
for (const k of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  for (const sid of ['winsor', 'robust']) {
    sensitivity.agreementByK[sid][k] = {
      ariKmeans: round(adjustedRandIndex(scenarios.base.kmeans.byK[k].labels, scenarios[sid].kmeans.byK[k].labels)),
      ariAgnesWard: round(adjustedRandIndex(scenarios.base.agnes.ward.byK[k].labels, scenarios[sid].agnes.ward.byK[k].labels)),
    };
  }
}
for (const sid of ['winsor', 'robust']) {
  const baseLabels = scenarios.base.kmeans.byK[recommendedK].labels;
  const otherLabels = scenarios[sid].kmeans.byK[recommendedK].labels;
  const moved = [];
  products.forEach((p, i) => {
    if (baseLabels[i] !== otherLabels[i]) moved.push({ id: p.id, name: p.name, category: p.category, from: baseLabels[i], to: otherLabels[i] });
  });
  sensitivity.pairs.push({
    from: 'base',
    to: sid,
    k: recommendedK,
    ariKmeans: round(adjustedRandIndex(baseLabels, otherLabels)),
    nmiKmeans: round(normalizedMutualInformation(baseLabels, otherLabels)),
    ariAgnesWard: round(adjustedRandIndex(scenarios.base.agnes.ward.byK[recommendedK].labels, scenarios[sid].agnes.ward.byK[recommendedK].labels)),
    changedCount: moved.length,
    changedPct: round(moved.length / products.length),
    moved,
  });
}
// Stability ranking: products that stay in the same K-Means cluster across all scenarios at recommendedK
sensitivity.productAssignments = products.map((p, i) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  base: scenarios.base.kmeans.byK[recommendedK].labels[i],
  winsor: scenarios.winsor.kmeans.byK[recommendedK].labels[i],
  robust: scenarios.robust.kmeans.byK[recommendedK].labels[i],
  stable: scenarios.base.kmeans.byK[recommendedK].labels[i] === scenarios.winsor.kmeans.byK[recommendedK].labels[i] && scenarios.base.kmeans.byK[recommendedK].labels[i] === scenarios.robust.kmeans.byK[recommendedK].labels[i],
}));

// Extra console diagnostics for K=4 profiles
console.log('\n--- Baseline K-Means k=4 profiles (mean features) ---');
for (let c = 0; c < 4; c++) {
  const idxs = scenarios.base.kmeans.byK[4].labels.map((l, i) => (l === c ? i : -1)).filter((i) => i >= 0);
  const feats = scenarios.base.products.filter((_, i) => idxs.includes(i)).map((p) => p.features);
  console.log(`cluster ${c} (n=${idxs.length})`, {
    cv: round(mean(feats.map((f) => f.cvRetail)), 3),
    vol: round(mean(feats.map((f) => f.volRetail)), 3),
    spike: round(mean(feats.map((f) => f.spikeRate)) * 100, 1),
    range: round(mean(feats.map((f) => f.rangeRatio)), 2),
    seasPct: round(mean(feats.map((f) => (Math.exp(f.seasonalAmp) - 1) * 100)), 1),
    volMay: round(mean(feats.map((f) => f.volWholesale)), 3),
    trendPct: round(mean(feats.map((f) => (Math.exp(f.trendAnnual) - 1) * 100)), 1),
    products: idxs.map((i) => products[i].name),
  });
}
console.log('\nSensitivity pairs:', sensitivity.pairs.map((p) => ({ to: p.to, ari: p.ariKmeans, agnesAri: p.ariAgnesWard, changed: p.changedCount })));
console.log('Agreement by k:', sensitivity.agreementByK);
console.log('Stable products across scenarios at k=4:', sum(sensitivity.productAssignments.map((p) => (p.stable ? 1 : 0))), '/', products.length);

const output = {
  meta: {
    appName: 'CanastaVigía',
    caseName: 'Caso 4: Monitoreo Estacional de Precios y Volatilidad de la Canasta Básica',
    datasetName: 'Precios mayorista y minorista del Mercado Modelo de Piura — Gobierno Regional de Piura',
    sourceUrl: 'https://www.datosabiertos.gob.pe/dataset/precios-mayorista-y-minorista-del-mercado-modelo-de-piura-gobierno-regional-piura',
    license: 'Open Data Commons Attribution License (ODC-BY)',
    generatedAt: new Date().toISOString(),
    recommendedK,
    kRange: [2, 10],
    features: FEATURES,
    scenarios: Object.values(SCENARIOS),
  },
  quality,
  kpis: {
    rows: quality.rows,
    products: quality.products,
    categories: quality.categories,
    months: quality.months,
    dates: quality.dates,
    cortes: quality.cortes,
    firstDate,
    lastDate,
  },
  products: productSummaries,
  categories,
  categorySummary,
  indexSeries,
  seasonality,
  outliers: outlierCounts,
  scenarios,
  sensitivity,
};

fs.mkdirSync(OUT_DATA_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DATA_DIR, 'analysis.json'), JSON.stringify(output));
fs.writeFileSync(path.join(OUT_PUBLIC_DIR, 'resultados-caso4.json'), JSON.stringify(output, null, 2));
fs.writeFileSync(path.join(OUT_PUBLIC_DIR, 'resultados-caso4.min.json'), JSON.stringify(output));

// CSV summary of products
const featureHeader = ['producto', 'categoria', 'unidad_minorista', 'unidad_mayorista', 'n_minorista', ...FEATURES.map((f) => f.key), 'trend_anual', 'cluster_kmeans_k' + recommendedK, 'cluster_agnes_k' + recommendedK];
const featureRows = products.map((p, i) => {
  const f = scenarios.base.products[i].features;
  return [
    p.name, p.category, p.unitRetail, p.unitWholesale, f.nRetail,
    ...FEATURES.map((ft) => f[ft.key]), f.trendAnnual,
    scenarios.base.kmeans.byK[recommendedK].labels[i],
    scenarios.base.agnes.ward.byK[recommendedK].labels[i],
  ];
});
fs.writeFileSync(
  path.join(OUT_PUBLIC_DIR, 'features-y-clusters.csv'),
  [featureHeader, ...featureRows].map((r) => r.map((v) => (String(v).includes(',') || String(v).includes('"') ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\n'),
);

console.log('\nWrote analysis.json:', (fs.statSync(path.join(OUT_DATA_DIR, 'analysis.json')).size / 1024).toFixed(1), 'KB');
