import clsx from 'clsx';

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={clsx('shrink-0', className)}
      role="img"
      aria-label="CanastaVigía"
    >
      <rect width="64" height="64" rx="16" fill="#0E3B32" />
      <path d="M14 30h36l-4.5 17.5a4 4 0 0 1-3.9 3H22.4a4 4 0 0 1-3.9-3L14 30Z" fill="#F6F3EA" />
      <path
        d="M16 31c3-9 9-14 16-14s13 5 16 14"
        fill="none"
        stroke="#7FB069"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M20 41l7-6 5 5 6-9 6 6"
        fill="none"
        stroke="#E8A33D"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark size={compact ? 34 : 40} />
      <div className="leading-none">
        <div
          className={clsx(
            'font-display font-semibold tracking-tight',
            compact ? 'text-[17px]' : 'text-[19px]',
            dark ? 'text-cream' : 'text-forest',
          )}
        >
          Canasta<span className={dark ? 'text-harvest' : 'text-terracotta'}>Vigía</span>
        </div>
        {!compact && (
          <div
            className={clsx(
              'mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.22em]',
              dark ? 'text-cream/55' : 'text-muted',
            )}
          >
            Caso 4 · Precios y volatilidad
          </div>
        )}
      </div>
    </div>
  );
}
