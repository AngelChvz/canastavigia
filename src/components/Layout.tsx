import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { Check, Github, Menu, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CHAPTERS } from '../lib/chapters';
import type { ProgressApi } from '../lib/chapters';
import { Logo } from './Logo';
import { REPO_URL, SOURCE_URL } from '../lib/data';

function SidebarContent({
  progress,
  onNavigate,
}: {
  progress: ProgressApi;
  onNavigate?: () => void;
}) {
  const pct = Math.round((progress.completed / progress.total) * 100);
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-forest px-5 pb-5 pt-6 text-cream">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-sage/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-60 w-60 rounded-full bg-harvest/10 blur-3xl" />
      <div className="relative">
        <Link to="/inicio" onClick={onNavigate} aria-label="CanastaVigía — ir a la portada">
          <Logo dark />
        </Link>
      </div>

      <div className="relative mt-8 flex-1 overflow-y-auto thin-scroll pr-1">
        <div className="mb-2.5 px-2 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/45">Ruta del caso</div>
        <nav aria-label="Capítulos del caso" className="space-y-1">
          {CHAPTERS.map((c) => {
            const visited = progress.isVisited(c.id);
            return (
              <NavLink
                key={c.id}
                to={c.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition',
                    isActive ? 'bg-white/[0.11] shadow-inner' : 'hover:bg-white/[0.06]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={clsx(
                        'absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-harvest transition-opacity',
                        isActive ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <span
                      className={clsx(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[10.5px] transition',
                        isActive ? 'bg-harvest text-forest-deep' : visited ? 'bg-sage/20 text-sage' : 'bg-white/[0.07] text-cream/60',
                      )}
                    >
                      {visited && !isActive ? <Check size={14} strokeWidth={2.6} /> : c.num}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={clsx('block font-display text-[13.5px] font-medium leading-tight', isActive ? 'text-cream' : 'text-cream/85 group-hover:text-cream')}>
                        {c.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-cream/45">{c.short}</span>
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="relative mt-4 space-y-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
          <div className="flex items-center justify-between text-[11px] text-cream/70">
            <span>Tu avance</span>
            <span className="font-mono text-cream">
              {progress.completed}/{progress.total}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso del recorrido">
            <div className="h-full rounded-full bg-gradient-to-r from-sage to-harvest transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[10.5px] text-cream/45">{pct === 100 ? '¡Recorrido completo!' : 'Se guarda en este navegador'}</span>
            {progress.completed > 0 && (
              <button
                type="button"
                onClick={progress.reset}
                className="inline-flex items-center gap-1 text-[10.5px] text-cream/50 transition hover:text-cream"
                title="Reiniciar progreso"
              >
                <RotateCcw size={11} /> Reiniciar
              </button>
            )}
          </div>
        </div>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-xl px-2 py-1.5 text-[11.5px] text-cream/50 transition hover:text-cream"
        >
          <span className="inline-flex items-center gap-2">
            <Github size={14} /> Repositorio público
          </span>
          <span className="font-mono text-[10px]">↗</span>
        </a>
      </div>
    </div>
  );
}

export function Layout({ progress, children }: { progress: ProgressApi; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-forest focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>

      <aside data-print="hide" className="fixed inset-y-0 left-0 z-40 hidden w-[280px] lg:block">
        <SidebarContent progress={progress} />
      </aside>

      {/* Mobile top bar */}
      <header data-print="hide" className="sticky top-0 z-40 flex h-16 items-center justify-between bg-forest px-4 text-cream shadow-lg shadow-forest/20 lg:hidden">
        <Link to="/inicio" aria-label="CanastaVigía — portada">
          <Logo dark compact />
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px] text-cream/80">
            {progress.completed}/{progress.total}
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label="Abrir menú de capítulos"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 transition hover:bg-white/15"
          >
            <Menu size={19} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <div id="mobile-nav" className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú de capítulos">
            <motion.button
              type="button"
              aria-label="Cerrar menú"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-forest-deep/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="absolute inset-y-0 left-0 w-[86%] max-w-[310px] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú"
                className="absolute right-3 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-cream"
              >
                <X size={16} />
              </button>
              <SidebarContent progress={progress} onNavigate={() => setOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[280px]">
        <main id="contenido" className="mx-auto w-full max-w-[1260px] px-4 pb-14 pt-7 sm:px-7 lg:px-10 lg:pb-16 lg:pt-12">
          {children}
          <footer
            data-print="hide"
            className="mt-12 flex flex-col gap-2 border-t border-line pt-5 text-[11px] leading-5 text-muted sm:flex-row sm:items-center sm:justify-between"
          >
            <span>
              CanastaVigía · Caso 4 · Datos abiertos del Gobierno Regional de Piura ·{' '}
              <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="font-medium text-leaf hover:underline">
                fuente oficial ↗
              </a>
            </span>
            <span className="font-mono text-[10px] text-muted/75">Licencia ODC-BY · sitio estático sin servidor</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
