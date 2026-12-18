import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BrainCircuit,
  Building2,
  CheckCircle2,
  ClipboardList,
  Database,
  ExternalLink,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Network,
  Quote,
  ShieldAlert,
  Target,
  Users,
} from 'lucide-react';
import { ChapterShell } from '../components/ChapterShell';
import { Callout, Card, Chip, SectionTitle } from '../components/ui';
import { analysis, downloadUrl, REPO_URL, SOURCE_URL } from '../lib/data';
import { numberInt } from '../lib/format';

const STEPS = [
  { n: '01', title: 'Datos', text: '7,464 precios minoristas y mayoristas de 51 productos.', icon: Database, color: '#1F6F54' },
  { n: '02', title: 'Features', text: '6 métricas de volatilidad comparables entre productos.', icon: Layers, color: '#7FA86A' },
  { n: '03', title: 'Outliers', text: 'Tres escenarios: base, winsorizado y robusto.', icon: ShieldAlert, color: '#E8A33D' },
  { n: '04', title: 'Modelos', text: 'K-Means, AGNES y KNN como validador supervisado.', icon: BrainCircuit, color: '#D9774F' },
  { n: '05', title: 'Decisión', text: 'K justificado con Silueta y Codo + sensibilidad.', icon: Target, color: '#0E3B32' },
];

const ALGOS = [
  {
    title: 'K-Means',
    tag: 'No supervisado · Agrupa',
    icon: Target,
    color: '#1F6F54',
    what: 'Particiona los 51 productos en K grupos minimizando la inercia (distancia al centroide).',
    role: 'Genera la partición principal para K = 2…10 y las curvas de Codo y Silueta.',
    note: 'Sensible a escala y outliers → features estandarizadas + escenarios.',
  },
  {
    title: 'AGNES',
    tag: 'No supervisado · Jerarquiza',
    icon: GitBranch,
    color: '#E8A33D',
    what: 'Clustering jerárquico aglomerativo bottom-up. Probamos enlace Ward y Average.',
    role: 'Aporta dendrograma, correlación cofenética y una partición alternativa a comparar con K-Means.',
    note: 'Ward minimiza el aumento de varianza intra-grupo; Average produce árboles más fieles a distancias.',
  },
  {
    title: 'KNN',
    tag: 'Supervisado · Valida',
    icon: Users,
    color: '#3A7CA5',
    what: 'Clasifica cada producto según sus vecinos más cercanos. No es un algoritmo de clustering.',
    role: 'Con las etiquetas de K-Means como objetivo, mide con validación cruzada LOO qué tan separables son los grupos.',
    note: 'Un accuracy alto indica grupos coherentes; no sirve para descubrir los grupos por sí solo.',
  },
];

export function ContextPage() {
  const { quality } = analysis;
  return (
    <ChapterShell
      chapterId="contexto"
      title="El problema detrás de los precios"
      intro="Antes de entrenar modelos, entendamos qué pregunta queremos responder y con qué datos contamos."
    >
      <div className="space-y-8">
        {/* Quote banner */}
        <section className="relative overflow-hidden rounded-3xl bg-forest p-6 text-cream sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-harvest/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sage/15 blur-3xl" />
          <div className="relative max-w-3xl">
            <Quote size={30} className="mb-3 text-harvest" />
            <div className="eyebrow !text-cream/55">Problema sistémico · Caso 4</div>
            <p className="mt-3 font-display text-[24px] font-medium leading-snug tracking-tight sm:text-[30px]">
              Agrupar e identificar productos agrícolas esenciales según sus patrones de volatilidad comercial.
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-cream/70">
              En un mercado mayorista, no todos los productos se mueven igual: algunos mantienen precios estables durante meses,
              otros tienen picos estacionales y unos pocos se disparan ante choques de oferta. Distinguirlos ayuda a priorizar el
              monitoreo de la canasta básica.
            </p>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-6">
            <SectionTitle eyebrow="El reto analítico" title="¿Qué necesitamos responder?" />
            <ul className="space-y-3.5">
              {[
                {
                  q: '¿Qué patrones de volatilidad existen?',
                  a: 'Convertir cada serie de precios en un vector de características comparables y agrupar los 51 productos.',
                },
                {
                  q: '¿Cuál es la canasta esencial?',
                  a: 'Identificar el grupo de productos con menor volatilidad y mayor estabilidad relativa de precios.',
                },
                {
                  q: '¿Cuántos grupos (K) justifica la evidencia?',
                  a: 'Combinar la curva de Codo (inercia) con la Silueta, el dendrograma y la interpretabilidad del negocio.',
                },
                {
                  q: '¿La respuesta aguanta outliers?',
                  a: 'Repetir el pipeline bajo winsorización y eliminación robusta de atípicos para medir la sensibilidad.',
                },
              ].map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest/8 font-mono text-[10.5px] font-medium text-forest">
                    {i + 1}
                  </span>
                  <div>
                    <div className="font-display text-[14.5px] font-semibold text-forest">{item.q}</div>
                    <p className="mt-0.5 text-[13px] leading-6 text-muted">{item.a}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col p-6">
            <SectionTitle eyebrow="Fuente oficial" title="Dataset utilizado" />
            <div className="flex items-start gap-3 rounded-2xl bg-cream/80 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest text-cream">
                <Building2 size={18} />
              </div>
              <div className="min-w-0">
                <div className="font-display text-[14px] font-semibold leading-snug text-forest">
                  Precios mayorista y minorista del Mercado Modelo de Piura
                </div>
                <div className="mt-1 text-xs text-muted">Gobierno Regional de Piura · Dirección Regional de Agricultura</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Chip color="#1F6F54">CSV estructurado</Chip>
                  <Chip color="#3A7CA5">Actualización mensual</Chip>
                  <Chip color="#E8A33D">{analysis.meta.license}</Chip>
                </div>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-line bg-white/70 p-3">
                <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Cobertura</dt>
                <dd className="mt-1 font-mono text-[13px] font-medium text-forest">{numberInt(quality.rows)} filas · {quality.products} productos</dd>
              </div>
              <div className="rounded-xl border border-line bg-white/70 p-3">
                <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Periodo</dt>
                <dd className="mt-1 font-mono text-[13px] font-medium text-forest">ene 2024 — mar 2026</dd>
              </div>
              <div className="rounded-xl border border-line bg-white/70 p-3">
                <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Frecuencia</dt>
                <dd className="mt-1 font-mono text-[13px] font-medium text-forest">151 fechas · {quality.cortes} cortes</dd>
              </div>
              <div className="rounded-xl border border-line bg-white/70 p-3">
                <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Variables clave</dt>
                <dd className="mt-1 font-mono text-[13px] font-medium text-forest">precio minorista y mayorista</dd>
              </div>
            </dl>
            <p className="mt-4 text-[12.5px] leading-6 text-muted">
              El brief del caso proponía dos fuentes: los reportes diarios en PDF de MIDAGRI (Gran Mercado Mayorista de Lima) o
              esta alternativa en CSV de Piura. Elegimos el CSV por ser estructurado, trazable y reproducible; además permite
              comparar precio minorista y mayorista del mismo producto.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf hover:underline">
                Ver ficha oficial en datosabiertos.gob.pe <ExternalLink size={12} />
              </a>
              <a href={downloadUrl('mimercado_dataset.csv')} download className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf hover:underline">
                <FileSpreadsheet size={13} /> Descargar CSV
              </a>
            </div>
          </Card>
        </div>

        {/* Pipeline overview */}
        <section>
          <SectionTitle
            eyebrow="Arquitectura del análisis"
            title="Del precio crudo al hallazgo"
            subtitle="Un pipeline reproducible en Node.js lee el CSV, calcula features, ejecuta los modelos y exporta resultados que esta web consume."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <div key={s.n} className="relative">
                <Card className="h-full p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: `${s.color}16`, color: s.color }}>
                      <s.icon size={17} />
                    </span>
                    <span className="font-mono text-[10px] text-muted">{s.n}</span>
                  </div>
                  <div className="mt-3 font-display text-[15px] font-semibold text-forest">{s.title}</div>
                  <p className="mt-1 text-[12px] leading-5.5 text-muted">{s.text}</p>
                </Card>
                {i < STEPS.length - 1 && (
                  <span className="absolute -right-[11px] top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-muted lg:flex">
                    <ArrowRight size={11} />
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Algorithms */}
        <section>
          <SectionTitle
            eyebrow="Algoritmos obligatorios"
            title="Tres algoritmos, tres roles distintos"
            subtitle="La letra del caso pide K-Means, AGNES y KNN. La clave está en no mezclar sus roles: dos agrupan sin supervisión y el tercero valida con etiquetas."
          />
          <div className="grid gap-4 lg:grid-cols-3">
            {ALGOS.map((a) => (
              <Card key={a.title} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${a.color}18`, color: a.color }}>
                      <a.icon size={19} />
                    </span>
                    <div>
                      <h3 className="font-display text-[18px] font-semibold text-forest">{a.title}</h3>
                      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{a.tag}</div>
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-[13px] leading-6 text-ink/80">{a.what}</p>
                <div className="mt-3 rounded-xl bg-cream/80 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Rol en este caso</div>
                  <p className="mt-1 text-[12.5px] leading-5.5 text-ink/80">{a.role}</p>
                </div>
                <p className="mt-3 flex items-start gap-2 text-[12px] leading-5 text-muted">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-sage" /> {a.note}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Anti-IA twist */}
        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="p-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-terracotta/10 px-3 py-1 text-[11px] font-semibold text-terracotta">
              <ShieldAlert size={13} /> Giro de ingeniería · Anti-IA
            </div>
            <h2 className="font-display text-[24px] font-semibold tracking-tight text-forest">No basta con correr el algoritmo</h2>
            <p className="mt-2 text-[14px] leading-7 text-ink/80">
              Un clustering puede verse impecable y cambiar por completo si unos pocos precios atípicos mueven las distancias.
              Por eso el caso pide evaluar la <strong className="font-semibold text-ink">sensibilidad ante outliers provocados por anomalías climáticas</strong>.
              Nuestro pipeline ejecuta el análisis completo tres veces:
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {analysis.meta.scenarios.map((s) => (
                <div key={s.id} className="rounded-2xl border border-line bg-cream/60 p-3.5">
                  <div className="font-display text-[13px] font-semibold text-forest">{s.name}</div>
                  <p className="mt-1 text-[11.5px] leading-5 text-muted">{s.description}</p>
                </div>
              ))}
            </div>
            <Link to="/sensibilidad" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-leaf hover:underline">
              Ver resultados de sensibilidad <ArrowRight size={15} />
            </Link>
          </Card>

          <Card className="p-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-harvest/15 px-3 py-1 text-[11px] font-semibold text-[#8a5a0c]">
              <ClipboardList size={13} /> Nota metodológica
            </div>
            <h3 className="font-display text-[18px] font-semibold text-forest">Sobre las anomalías climáticas</h3>
            <p className="mt-2 text-[13px] leading-6 text-ink/80">
              El dataset de precios no incluye variables climáticas. Para no inventar causalidad, usamos los <strong>picos
              anómalos de precio</strong> detectados con mediana móvil y MAD como <em>proxy</em> de posibles choques de oferta
              (heladas, lluvias intensas, sequía), y lo declaramos como limitación.
            </p>
            <Callout variant="warn" title="Transparencia ante todo" className="mt-4">
              El objetivo no es demostrar que el clima causó cada pico, sino medir cuánto cambian los grupos al quitar o
              recortar esos valores extremos. Así sabemos qué conclusiones son robustas y cuáles son frágiles.
            </Callout>
            <div className="mt-4 flex items-center gap-2 text-[11.5px] text-muted">
              <GitBranch size={13} /> Código y datos abiertos en{' '}
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="font-semibold text-leaf hover:underline">
                GitHub ↗
              </a>
            </div>
          </Card>
        </section>

        <div className="flex justify-center">
          <Link to="/datos" className="btn-primary px-5 py-3">
            Siguiente: explorar los datos <ArrowDown size={16} />
          </Link>
        </div>
      </div>
    </ChapterShell>
  );
}
