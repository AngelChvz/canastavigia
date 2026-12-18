import type { ReactNode } from 'react';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { ArrowUpRight, Info, Lightbulb, ShieldAlert, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Chapter } from '../lib/chapters';

export function Card({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'aside';
}) {
  return <Tag className={clsx('card', className)}>{children}</Tag>;
}

export function PageHeader({
  chapter,
  title,
  intro,
  right,
}: {
  chapter: Chapter;
  title: ReactNode;
  intro: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="mb-9 flex flex-col gap-6 lg:mb-11 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="eyebrow mb-4"
        >
          <span className="rounded-full bg-forest px-2 py-0.5 font-mono text-[10px] text-cream">{chapter.num}</span>
          <span>Capítulo {chapter.num} · {chapter.label}</span>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.04 }}
          className="font-display text-[32px] font-semibold leading-[1.08] tracking-tight text-forest sm:text-[40px] lg:text-[44px]"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mt-4 max-w-2xl text-[15.5px] leading-7 text-muted sm:text-base"
        >
          {intro}
        </motion.p>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  subtitle,
  right,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx('mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h2 className="font-display text-[22px] font-semibold tracking-tight text-forest sm:text-[26px]">{title}</h2>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{subtitle}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function Stat({
  icon: Icon,
  label,
  value,
  hint,
  accent = 'forest',
  className,
}: {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: 'forest' | 'harvest' | 'terracotta' | 'sage' | 'blue';
  className?: string;
}) {
  const accents: Record<string, string> = {
    forest: 'bg-forest/8 text-forest',
    harvest: 'bg-harvest/15 text-[#9b6512]',
    terracotta: 'bg-terracotta/12 text-terracotta',
    sage: 'bg-sage/18 text-leaf',
    blue: 'bg-[#3A7CA5]/12 text-[#2d6385]',
  };
  return (
    <div className={clsx('card-tight p-4 sm:p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">{label}</div>
          <div className="mt-1.5 font-display text-[26px] font-semibold leading-none tracking-tight text-forest">{value}</div>
          {hint && <div className="mt-1.5 text-xs leading-5 text-muted">{hint}</div>}
        </div>
        {Icon && (
          <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', accents[accent])}>
            <Icon size={17} strokeWidth={2} />
          </div>
        )}
      </div>
    </div>
  );
}

export function Callout({
  variant = 'info',
  title,
  children,
  className,
}: {
  variant?: 'info' | 'insight' | 'warn' | 'anti';
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    info: 'border-[#3A7CA5]/25 bg-[#EEF5F9] text-[#234f6b]',
    insight: 'border-leaf/25 bg-[#EAF3EE] text-forest',
    warn: 'border-harvest/35 bg-[#FCF3E3] text-[#6f4a10]',
    anti: 'border-terracotta/30 bg-[#FBEEE8] text-[#7e3d23]',
  }[variant];
  const icons = { info: Info, insight: Lightbulb, warn: ShieldAlert, anti: Sparkles };
  const Icon = icons[variant];
  return (
    <div className={clsx('rounded-2xl border p-4 sm:p-5', styles, className)}>
      <div className="flex gap-3">
        <Icon size={19} className="mt-0.5 shrink-0" strokeWidth={2} />
        <div className="min-w-0">
          {title && <div className="mb-1 font-display text-sm font-semibold">{title}</div>}
          <div className="text-[13.5px] leading-6 opacity-95">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Chip({
  children,
  color = '#1F6F54',
  soft = true,
  className,
  title,
}: {
  children: ReactNode;
  color?: string;
  soft?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={clsx('chip', className)}
      style={
        soft
          ? { backgroundColor: `${color}14`, color: color === '#E8A33D' ? '#8a5a0c' : color }
          : { backgroundColor: color, color: '#fff' }
      }
    >
      {children}
    </span>
  );
}

export function Dot({ color, className }: { color: string; className?: string }) {
  return <span className={clsx('inline-block h-2 w-2 shrink-0 rounded-full', className)} style={{ backgroundColor: color }} />;
}

export function LinkCard({
  to,
  num,
  title,
  text,
  icon: Icon,
  accent = '#1F6F54',
  visited,
}: {
  to: string;
  num: string;
  title: string;
  text: string;
  icon: LucideIcon;
  accent?: string;
  visited?: boolean;
}) {
  return (
    <Link
      to={to}
      className="card group relative flex flex-col gap-4 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-leaf/35 hover:shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-start justify-between">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${accent}18`, color: accent }}
        >
          <Icon size={19} />
        </div>
        <div className="flex items-center gap-2">
          {visited && <span className="h-2 w-2 rounded-full bg-sage" title="Capítulo visitado" />}
          <span className="font-mono text-[11px] text-muted">{num}</span>
        </div>
      </div>
      <div>
        <h3 className="font-display text-[17px] font-semibold text-forest group-hover:text-leaf">{title}</h3>
        <p className="mt-1.5 text-[13px] leading-5.5 text-muted">{text}</p>
      </div>
      <div className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
        Abrir capítulo <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </Link>
  );
}

export function InlineHint({ children }: { children: ReactNode }) {
  return (
    <span className="group relative inline-flex cursor-help items-center" tabIndex={0}>
      <Info size={13} className="text-muted" />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-60 -translate-x-1/2 rounded-xl bg-forest px-3 py-2 text-[11.5px] font-normal leading-4 text-cream shadow-xl group-hover:block group-focus:block">
        {children}
      </span>
    </span>
  );
}
