import { useMemo } from 'react';
import { analysis, clusterColor, clusterName } from '../lib/data';
import type { ScenarioId } from '../types';

interface NodeBox {
  id: number;
  children: [number, number] | null;
  height: number;
  y: number;
  x: number;
  leaf: number | null;
}

/**
 * Horizontal dendrogram (leaves at left, root at right).
 * Leaves are ordered by depth-first traversal to avoid crossing branches.
 */
export function Dendrogram({
  scenarioId,
  linkage,
  labels,
  k,
}: {
  scenarioId: ScenarioId;
  linkage: 'ward' | 'average';
  labels: number[];
  k: number;
}) {
  const layout = useMemo(() => {
    const n = analysis.products.length;
    const merges = analysis.scenarios[scenarioId].agnes[linkage].merges;
    const nodes = new Map<number, { id: number; children: [number, number] | null; height: number; leaves: number[] }>();
    for (let i = 0; i < n; i++) nodes.set(i, { id: i, children: null, height: 0, leaves: [i] });
    merges.forEach((m, idx) => {
      const id = n + idx;
      const a = nodes.get(m.a)!;
      const b = nodes.get(m.b)!;
      nodes.set(id, { id, children: [m.a, m.b], height: m.h, leaves: [...a.leaves, ...b.leaves] });
    });
    const root = 2 * n - 2;
    let order = 0;
    const orderMap = new Map<number, number>();
    const visit = (id: number) => {
      const node = nodes.get(id)!;
      if (!node.children) {
        orderMap.set(id, order++);
        return;
      }
      visit(node.children[0]);
      visit(node.children[1]);
    };
    visit(root);

    const marginLeft = 252;
    const marginTop = 22;
    const rowH = 16.5;
    const plotW = 1120;
    const maxH = Math.max(...merges.map((m) => m.h));
    const box = new Map<number, NodeBox>();
    for (const node of nodes.values()) {
      if (!node.children) {
        const leafOrder = orderMap.get(node.id)!;
        box.set(node.id, {
          id: node.id,
          children: null,
          height: 0,
          x: marginLeft,
          y: marginTop + leafOrder * rowH,
          leaf: node.id,
        });
      }
    }
    const compute = (id: number): NodeBox => {
      const existing = box.get(id);
      if (existing) return existing;
      const node = nodes.get(id)!;
      const a = compute(node.children![0]);
      const b = compute(node.children![1]);
      const y = (a.y + b.y) / 2;
      const x = marginLeft + (node.height / maxH) * plotW;
      const bx: NodeBox = { id, children: node.children!, height: node.height, x, y, leaf: null };
      box.set(id, bx);
      return bx;
    };
    compute(root);
    const mergeNodes = merges.map((_, idx) => box.get(n + idx)!);
    const leaves = Array.from({ length: n }, (_, i) => box.get(i)!);
    return {
      mergeNodes,
      leaves,
      width: marginLeft + plotW + 40,
      height: marginTop + n * rowH + 26,
      maxH,
    };
  }, [scenarioId, linkage]);

  const { mergeNodes, leaves, width, height } = layout;
  const n = analysis.products.length;

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 pb-3 text-[11px] text-muted">
      {Array.from({ length: k }, (_, c) => (
        <span key={c} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: clusterColor(c) }} />
          {clusterName(c, k)}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="h-0.5 w-4 rounded-full bg-[#9FB0A7]" /> fusión
      </span>
      <div className="h-0 w-full" />
      <div className="thin-scroll max-h-[540px] w-full overflow-auto rounded-2xl border border-line bg-[#FBF9F4]">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Dendrograma AGNES ${linkage} para K=${k}`}>
          {/* horizontal guide lines every 5 leaves */}
          {leaves
            .filter((l) => l.leaf! % 5 === 0)
            .map((l) => (
              <line key={`g-${l.id}`} x1={252} x2={width - 24} y1={l.y} y2={l.y} stroke="#E8E4D9" strokeWidth={1} strokeDasharray="2 6" />
            ))}
          {mergeNodes.map((node) => {
            const [aId, bId] = node.children!;
            const a = aId < n ? leaves[aId] : mergeNodes[aId - n];
            const b = bId < n ? leaves[bId] : mergeNodes[bId - n];
            const aIsLeaf = aId < n;
            const bIsLeaf = bId < n;
            return (
              <g key={`m-${node.id}`}>
                <line
                  x1={a.x}
                  x2={node.x}
                  y1={a.y}
                  y2={a.y}
                  stroke={aIsLeaf ? clusterColor(labels[aId]) : '#9FB0A7'}
                  strokeWidth={aIsLeaf ? 1.8 : 1.4}
                  strokeOpacity={aIsLeaf ? 0.95 : 0.85}
                />
                <line
                  x1={b.x}
                  x2={node.x}
                  y1={b.y}
                  y2={b.y}
                  stroke={bIsLeaf ? clusterColor(labels[bId]) : '#9FB0A7'}
                  strokeWidth={bIsLeaf ? 1.8 : 1.4}
                  strokeOpacity={bIsLeaf ? 0.95 : 0.85}
                />
                <line x1={node.x} x2={node.x} y1={Math.min(a.y, b.y)} y2={Math.max(a.y, b.y)} stroke="#9FB0A7" strokeWidth={1.4} />
                <circle cx={node.x} cy={node.y} r={2.6} fill="#FBF9F4" stroke="#7E9388" strokeWidth={1.1}>
                  <title>{`Fusión de dos grupos · altura ${node.height.toFixed(2)}`}</title>
                </circle>
              </g>
            );
          })}
          {leaves.map((leaf) => {
            const id = leaf.leaf!;
            const name = analysis.products[id].name;
            const color = clusterColor(labels[id]);
            return (
              <g key={`l-${id}`}>
                <circle cx={252} cy={leaf.y} r={3.2} fill={color} />
                <text
                  x={240}
                  y={leaf.y + 3.5}
                  textAnchor="end"
                  fontSize={10.5}
                  fill="#2c3d35"
                  fontFamily="Inter Variable, Inter, sans-serif"
                >
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
