import raw from '../data/analysis.json';
import type { Analysis, ModelId, ScenarioId } from '../types';

export const analysis = raw as unknown as Analysis;

export const SCENARIO_IDS: ScenarioId[] = ['base', 'winsor', 'robust'];

export const SCENARIO_ACCENT: Record<ScenarioId, string> = {
  base: '#1F6F54',
  winsor: '#E8A33D',
  robust: '#3A7CA5',
};

export const SCENARIO_SOFT: Record<ScenarioId, string> = {
  base: '#E7F1EC',
  winsor: '#FBF1DE',
  robust: '#E7F0F5',
};

export const CLUSTER_COLORS = [
  '#1F6F54',
  '#7FA86A',
  '#E8A33D',
  '#D9774F',
  '#A63D40',
  '#6B5B95',
  '#3A7CA5',
  '#B56576',
  '#2A9D8F',
  '#8D6E63',
];

export const clusterColor = (index: number) => CLUSTER_COLORS[index % CLUSTER_COLORS.length];

const K4_NAMES = ['Canasta estable', 'Volatilidad estacional', 'Volatilidad de corto plazo', 'Casos extremos'];

export function clusterName(index: number, k: number): string {
  if (k === 2) return index === 0 ? 'Baja volatilidad' : 'Alta volatilidad';
  if (k === 3) return ['Baja volatilidad', 'Volatilidad intermedia', 'Alta volatilidad'][index] ?? `Grupo ${index + 1}`;
  if (k === 4) return K4_NAMES[index] ?? `Grupo ${index + 1}`;
  const tiers = ['Muy baja', 'Baja', 'Media-baja', 'Media-alta', 'Alta', 'Muy alta', 'Extrema', 'Muy extrema', 'Máxima'];
  return `Volatilidad ${tiers[index] ?? `nivel ${index + 1}`}`;
}

export function shortClusterName(index: number, k: number): string {
  if (k === 2) return index === 0 ? 'Baja' : 'Alta';
  if (k === 3) return ['Baja', 'Intermedia', 'Alta'][index] ?? `G${index + 1}`;
  if (k === 4) return ['Estable', 'Estacional', 'Corto plazo', 'Extremos'][index] ?? `G${index + 1}`;
  return `Nivel ${index + 1}`;
}

export function scenario(id: ScenarioId) {
  return analysis.scenarios[id];
}

export function getLabels(scenarioId: ScenarioId, model: ModelId, k: number): number[] {
  const sc = analysis.scenarios[scenarioId];
  if (model === 'kmeans') return sc.kmeans.byK[String(k)].labels;
  if (model === 'ward') return sc.agnes.ward.byK[String(k)].labels;
  return sc.agnes.average.byK[String(k)].labels;
}

export function modelLabel(model: ModelId) {
  return model === 'kmeans' ? 'K-Means' : model === 'ward' ? 'AGNES · Ward' : 'AGNES · Average';
}

export function silhouetteFor(scenarioId: ScenarioId, model: ModelId, k: number): number {
  const sc = analysis.scenarios[scenarioId];
  if (model === 'kmeans') return sc.kmeans.byK[String(k)].silhouette;
  if (model === 'ward') return sc.agnes.ward.byK[String(k)].silhouette;
  return sc.agnes.average.byK[String(k)].silhouette;
}

export const K_VALUES = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export function clusterProducts(scenarioId: ScenarioId, model: ModelId, k: number, cluster: number): number[] {
  const labels = getLabels(scenarioId, model, k);
  return labels.map((l, i) => (l === cluster ? i : -1)).filter((i) => i >= 0);
}

export function clusterCounts(labels: number[], k: number): number[] {
  const counts = Array(k).fill(0);
  labels.forEach((l) => {
    if (l >= 0 && l < k) counts[l]++;
  });
  return counts;
}

export function formatFeature(key: string, raw: number): string {
  switch (key) {
    case 'cvRetail':
      return `${(raw * 100).toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    case 'volRetail':
      return `${(raw * 100).toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    case 'spikeRate':
      return `${(raw * 100).toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    case 'rangeRatio':
      return `${raw.toLocaleString('es-PE', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}×`;
    case 'seasonalAmp':
      return `+${((Math.exp(raw) - 1) * 100).toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    case 'volWholesale':
      return `${(raw * 100).toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    case 'trendAnnual': {
      const v = (Math.exp(raw) - 1) * 100;
      return `${v > 0 ? '+' : ''}${v.toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    }
    default:
      return raw.toLocaleString('es-PE', { maximumFractionDigits: 2 });
  }
}

export const FEATURE_ORDER = ['cvRetail', 'volRetail', 'spikeRate', 'rangeRatio', 'seasonalAmp', 'volWholesale'];

export const CATEGORY_COLORS: Record<string, string> = {
  Frutas: '#D9774F',
  Hortalizas: '#5B9A68',
  Tuberculos: '#A98054',
  Cereales: '#D6A23D',
  Menestras: '#B56576',
  Legumbres: '#7FA86A',
  'Carnes y huevos': '#B05A5A',
  'Agro-industriales': '#3A7CA5',
};

export function downloadUrl(file: string) {
  return `${import.meta.env.BASE_URL}descargas/${file}`;
}

export const REPO_URL = 'https://github.com/AngelChvz/canastavigia';
export const SOURCE_URL = analysis.meta.sourceUrl;
