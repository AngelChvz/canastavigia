export type ScenarioId = 'base' | 'winsor' | 'robust';
export type ModelId = 'kmeans' | 'ward' | 'average';

export interface FeatureDef {
  key: string;
  label: string;
  short: string;
  hint: string;
}

export interface ProductSeriesRow {
  id: number;
  name: string;
  category: string;
  unitRetail: string;
  unitWholesale: string;
  nRecords: number;
  nRetail: number;
  nWholesale: number;
  zeros: number;
  firstDate: string;
  lastDate: string;
  medianRetail: number;
  minRetail: number;
  maxRetail: number;
  medianWholesale: number;
  series: [string, number | null, number | null][];
  monthlyRetail: [string, number][];
}

export interface CategorySummary {
  category: string;
  products: number;
  records: number;
  avgCvRetail: number;
  avgVolRetail: number;
  avgSpikeRate: number;
  avgSeasonalAmpPct: number;
}

export interface IndexPoint {
  month: string;
  value: number;
}

export interface FeatureValues {
  cvRetail: number;
  volRetail: number;
  spikeRate: number;
  rangeRatio: number;
  seasonalAmp: number;
  volWholesale: number;
  trendAnnual: number;
  maxSpike: number;
  nRetail: number;
  medianRetail: number;
}

export interface ScenarioProduct {
  id: number;
  features: FeatureValues;
  z: number[];
  pca: [number, number];
}

export interface Merge {
  a: number;
  b: number;
  h: number;
}

export interface KMeansK {
  labels: number[];
  silhouette: number;
  inertia: number;
}

export interface AgnesK {
  labels: number[];
  silhouette: number;
}

export interface KNNK {
  neighbors: number;
  accuracy: number;
  macroF1: number;
}

export interface ComparisonK {
  ariKmWard: number;
  nmiKmWard: number;
  ariKmAver: number;
  nmiKmAver: number;
  ariWardAver: number;
}

export interface ScenarioMeta {
  elbowK: number;
  silhouetteK: number;
  silhouetteMax: number;
  agnesWardSilhouetteK: number;
  agnesWardSilhouetteMax: number;
  agnesWardCophenetic: number;
  agnesAverageCophenetic: number;
}

export interface Scenario {
  id: ScenarioId;
  name: string;
  short: string;
  description: string;
  meta: ScenarioMeta;
  products: ScenarioProduct[];
  pca: {
    explained: number[];
    loadings: { feature: string; pc1: number; pc2: number }[];
  };
  kmeans: { byK: Record<string, KMeansK> };
  agnes: {
    ward: { byK: Record<string, AgnesK>; cophenetic: number; merges: Merge[] };
    average: { byK: Record<string, AgnesK>; cophenetic: number; merges: Merge[] };
  };
  knn: { byK: Record<string, KNNK> };
  comparison: { byK: Record<string, ComparisonK> };
}

export interface OutlierProduct {
  id: number;
  retailFlagged: number;
  wholesaleFlagged: number;
  retailOutlierDates: string[];
  name: string;
}

export interface SensitivityPair {
  from: ScenarioId;
  to: ScenarioId;
  k: number;
  ariKmeans: number;
  nmiKmeans: number;
  ariAgnesWard: number;
  changedCount: number;
  changedPct: number;
  moved: { id: number; name: string; category: string; from: number; to: number }[];
}

export interface ProductAssignment {
  id: number;
  name: string;
  category: string;
  base: number;
  winsor: number;
  robust: number;
  stable: boolean;
}

export interface Analysis {
  meta: {
    appName: string;
    caseName: string;
    datasetName: string;
    sourceUrl: string;
    license: string;
    generatedAt: string;
    recommendedK: number;
    kRange: [number, number];
    features: FeatureDef[];
    scenarios: { id: ScenarioId; short: string; name: string; description: string }[];
  };
  quality: {
    rows: number;
    products: number;
    categories: number;
    dates: number;
    cortes: number;
    months: number;
    firstDate: string;
    lastDate: string;
    zeroRetail: number;
    zeroWholesale: number;
    duplicateProductDate: number;
    nullRetail: number;
    nullWholesale: number;
    productsWithGaps: { name: string; nRetail: number; firstDate: string; lastDate: string }[];
    mixedUnitsRetail: string[];
    mixedUnitsWholesale: string[];
  };
  kpis: {
    rows: number;
    products: number;
    categories: number;
    months: number;
    dates: number;
    cortes: number;
    firstDate: string;
    lastDate: string;
  };
  products: ProductSeriesRow[];
  categories: string[];
  categorySummary: CategorySummary[];
  indexSeries: { overall: IndexPoint[]; byCategory: Record<string, IndexPoint[]> };
  seasonality: { month: number; value: number }[];
  outliers: {
    retail: number;
    wholesale: number;
    totalObsRetail: number;
    totalObsWholesale: number;
    productsWithRetailOutliers: number;
    byProduct: OutlierProduct[];
  };
  scenarios: Record<ScenarioId, Scenario>;
  sensitivity: {
    recommendedK: number;
    pairs: SensitivityPair[];
    agreementByK: Record<'winsor' | 'robust', Record<string, { ariKmeans: number; ariAgnesWard: number }>>;
    productAssignments: ProductAssignment[];
  };
}
