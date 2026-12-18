import { createContext, useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Compass,
  Database,
  FlaskConical,
  Home,
  Lightbulb,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface Chapter {
  id: string;
  path: string;
  num: string;
  label: string;
  short: string;
  intro: string;
  icon: LucideIcon;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'inicio',
    path: '/inicio',
    num: '01',
    label: 'Portada',
    short: 'Panorama del caso',
    intro: 'Una mirada ejecutiva al monitoreo de precios de la canasta básica en Piura.',
    icon: Home,
  },
  {
    id: 'contexto',
    path: '/contexto',
    num: '02',
    label: 'Contexto',
    short: 'Problema y preguntas',
    intro: 'El problema sistémico, las fuentes de datos y el reto de agrupar productos por volatilidad.',
    icon: Compass,
  },
  {
    id: 'datos',
    path: '/datos',
    num: '03',
    label: 'Datos',
    short: 'Explorador de precios',
    intro: 'Explora 7,464 observaciones del Mercado Modelo de Piura: cobertura, calidad, series y estacionalidad.',
    icon: Database,
  },
  {
    id: 'metodologia',
    path: '/metodologia',
    num: '04',
    label: 'Metodología',
    short: 'Features, outliers y modelos',
    intro: 'Cómo convertimos precios en patrones de volatilidad y cómo tratamos los valores atípicos.',
    icon: FlaskConical,
  },
  {
    id: 'clustering',
    path: '/clustering',
    num: '05',
    label: 'Clustering',
    short: 'K-Means vs. AGNES vs. KNN',
    intro: 'Laboratorio interactivo: elige K, compara modelos y descubre los grupos de la canasta.',
    icon: BarChart3,
  },
  {
    id: 'sensibilidad',
    path: '/sensibilidad',
    num: '06',
    label: 'Sensibilidad',
    short: 'Outliers y robustez',
    intro: 'El giro Anti-IA: ¿qué pasa con los grupos cuando cambian los outliers?',
    icon: ShieldAlert,
  },
  {
    id: 'conclusiones',
    path: '/conclusiones',
    num: '07',
    label: 'Conclusiones',
    short: 'Canasta esencial y descargas',
    intro: 'Hallazgos, recomendaciones, limitaciones y todo el material descargable.',
    icon: Lightbulb,
  },
];

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0];
export const chapterByPath = (pathname: string) =>
  CHAPTERS.find((c) => pathname === c.path || (c.id === 'inicio' && pathname === '/')) ?? CHAPTERS[0];

const STORAGE_KEY = 'canastavigia-progress-v1';

export function useProgress() {
  const [visited, setVisited] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visited));
    } catch {
      /* storage may be unavailable */
    }
  }, [visited]);

  const markVisited = (id: string) => {
    setVisited((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const reset = () => setVisited([]);

  const isVisited = (id: string) => visited.includes(id);
  const completed = CHAPTERS.filter((c) => visited.includes(c.id)).length;

  return { visited, markVisited, isVisited, reset, completed, total: CHAPTERS.length };
}

export type ProgressApi = ReturnType<typeof useProgress>;

export const ProgressContext = createContext<ProgressApi | null>(null);

export function useProgressContext(): ProgressApi {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('ProgressContext no disponible');
  return ctx;
}

export function ChapterPager({ currentId, progress }: { currentId: string; progress: ProgressApi }) {
  const idx = CHAPTERS.findIndex((c) => c.id === currentId);
  const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
  const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
  return (
    <nav
      data-print="hide"
      aria-label="Navegación entre capítulos"
      className="mt-14 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between"
    >
      {prev ? (
        <Link
          to={prev.path}
          className="group flex items-center gap-3 rounded-2xl border border-line bg-white/70 px-4 py-3 text-left transition hover:border-leaf/40 hover:bg-white"
        >
          <span className="font-mono text-xs text-muted">← {prev.num}</span>
          <span>
            <span className="block text-[11px] uppercase tracking-[0.16em] text-muted">Anterior</span>
            <span className="font-display text-sm font-semibold text-ink group-hover:text-leaf">{prev.label}</span>
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          to={next.path}
          onClick={() => progress.markVisited(currentId)}
          className="group flex items-center justify-end gap-3 rounded-2xl bg-forest px-5 py-3 text-right text-cream shadow-lg shadow-forest/20 transition hover:bg-leaf"
        >
          <span>
            <span className="block text-[11px] uppercase tracking-[0.16em] text-cream/60">Siguiente</span>
            <span className="font-display text-sm font-semibold">{next.label}</span>
          </span>
          <span className="font-mono text-xs text-harvest">{next.num} →</span>
        </Link>
      ) : (
        <Link
          to="/inicio"
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-forest px-5 py-3 font-display text-sm font-semibold text-cream transition hover:bg-leaf"
        >
          Volver a la portada
        </Link>
      )}
    </nav>
  );
}

export function useMarkVisited(id: string, markVisited: (id: string) => void) {
  useEffect(() => {
    markVisited(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}

export function useCurrentChapter() {
  const { pathname } = useLocation();
  return chapterByPath(pathname);
}

export const CHAPTER_ICONS = CHAPTERS.map((c) => c.icon);
export const extraIcons = { Lightbulb, SlidersHorizontal, BookOpen };
