/**
 * BracketStudioOverlay4a.jsx — Orthogonal SVG Bracket Connectors, Quick-Fill Presets,
 * & Bird's-Eye Full-Screen Fit (Wave R3 · v3.0.0).
 *
 * Upgrades `/bagan` and `/simulasi` to UEFA Gaming & ESPN Tournament Challenge parity:
 *   - `buildOrthogonalElbowPath` — crisp rounded-elbow SVG paths between matchup cards
 *   - `extractTopologyEdges` — extracts `winnerOf` and `loserOf` DAG edges
 *   - `applyQuickFillPreset` — 1-tap `Unggulan` (Chalk), `2 Kejutan` (2 Upsets), & `Acak Chaos`
 *   - `BracketSvgConnectors4a` — `ResizeObserver`-measured live SVG overlay with `#10B981`
 *     Emerald champion path glow
 *   - `BracketQuickToolbar4a` — Quick-Fill + `Layar Penuh` Bird's-Eye Fit toggle
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  nodesForPhase,
  createEmptyTopologyState,
  resolveNodeTeams,
  applyTopologyPick,
  randomizeTopologyState,
} from '../playoffTopology.js';
import { IconSpark } from './icons4a.jsx';
import { IconBirdsEye, IconBoltUnderdog, IconCrownChamp } from './ArenaBadges4a.jsx';

/**
 * Build a crisp orthogonal SVG connector path from `(x1, y1)` (right edge of upstream
 * card) to `(x2, y2)` (left edge of downstream card) with smooth rounded corners.
 */
export function buildOrthogonalElbowPath({ x1, y1, x2, y2, radius = 8 }) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  if (Math.abs(dy) < 1.5) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  // Standard left-to-right progression
  if (dx > 8) {
    const midX = Math.round((x1 + x2) / 2);
    const r = Math.min(radius, Math.abs(dx) / 2.2, Math.abs(dy) / 2.2);
    const signY = dy > 0 ? 1 : -1;
    return [
      `M ${x1} ${y1}`,
      `H ${midX - r}`,
      `Q ${midX} ${y1} ${midX} ${y1 + signY * r}`,
      `V ${y2 - signY * r}`,
      `Q ${midX} ${y2} ${midX + r} ${y2}`,
      `H ${x2}`,
    ].join(' ');
  }

  // Same-column or backward drop (e.g., Upper Final loser -> Lower Final in same column)
  const jog = 14;
  const outX = x1 + jog;
  const inX = x2 - jog;
  const midY = Math.round((y1 + y2) / 2);
  return [
    `M ${x1} ${y1}`,
    `H ${outX}`,
    `V ${midY}`,
    `H ${inX}`,
    `V ${y2}`,
    `H ${x2}`,
  ].join(' ');
}

/**
 * Extract directed edges `{ fromNodeId, toNodeId, kind: 'winner' | 'loser', slot: 'a' | 'b' }`
 * across active nodes of a topology phase.
 */
export function extractTopologyEdges(topology, phaseKey = 'full') {
  const nodes = nodesForPhase(topology, phaseKey);
  if (!nodes.length) return [];
  const activeIds = new Set(nodes.map((n) => n.id));
  const edges = [];

  for (const node of nodes) {
    for (const slotKey of ['a', 'b']) {
      const src = node[slotKey];
      if (!src) continue;
      if (src.winnerOf && activeIds.has(src.winnerOf)) {
        edges.push({
          fromNodeId: src.winnerOf,
          toNodeId: node.id,
          kind: 'winner',
          slot: slotKey,
        });
      } else if (src.loserOf && activeIds.has(src.loserOf)) {
        edges.push({
          fromNodeId: src.loserOf,
          toNodeId: node.id,
          kind: 'loser',
          slot: slotKey,
        });
      }
    }
  }
  return edges;
}

/**
 * Apply 1-tap Quick-Fill presets (`'chalk'`, `'two_upsets'`, `'chaos'`) to a topology.
 */
export function applyQuickFillPreset(
  topology,
  preset = 'chalk',
  phaseKey = 'full',
  rng = Math.random,
) {
  if (!topology) return { nodes: {}, groups: {} };
  if (preset === 'chaos') {
    return randomizeTopologyState(topology, rng);
  }

  let state = createEmptyTopologyState(topology);
  const nodes = nodesForPhase(topology, phaseKey);

  // Pick 2 early/mid nodes to flip when preset === 'two_upsets'
  const nonFinalIds = nodes.filter((n) => !n.isFinal).map((n) => n.id);
  const upsetSet = new Set();
  if (preset === 'two_upsets' && nonFinalIds.length > 0) {
    const firstIdx = Math.min(1, nonFinalIds.length - 1);
    upsetSet.add(nonFinalIds[firstIdx]);
    if (nonFinalIds.length >= 3) {
      upsetSet.add(nonFinalIds[Math.min(3, nonFinalIds.length - 1)]);
    }
  }

  for (const node of nodes) {
    const [a, b] = resolveNodeTeams(topology, state, node.id);
    if (!a && !b) continue;
    const isUpset = upsetSet.has(node.id);
    const winner = isUpset ? b || a : a || b;
    const opts = node.detailOptions || [];
    const detail = opts.length
      ? opts[isUpset ? Math.min(opts.length - 1, 1) : 0]
      : null;
    state = applyTopologyPick(topology, state, node.id, winner, detail);
  }
  return state;
}

export function BracketSvgConnectors4a({
  containerRef,
  topology,
  state,
  phaseKey = 'full',
  championCode = null,
}) {
  const probeRef = useRef(null);
  const [paths, setPaths] = useState([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    if (!topology) return undefined;

    function resolveHost() {
      return containerRef?.current || probeRef.current?.parentElement || null;
    }

    function measure() {
      const container = resolveHost();
      if (!container) return;
      const edges = extractTopologyEdges(topology, phaseKey);
      const w = container.scrollWidth || container.clientWidth || 0;
      const h = container.scrollHeight || container.clientHeight || 0;
      setSize({ w, h });

      const cRect = container.getBoundingClientRect();
      // Compensate if parent has a CSS scale transform (Bird's-Eye Fit)
      const scaleX = cRect.width > 0 && container.offsetWidth > 0
        ? cRect.width / container.offsetWidth
        : 1;
      const scaleY = cRect.height > 0 && container.offsetHeight > 0
        ? cRect.height / container.offsetHeight
        : 1;

      const computed = [];
      for (const edge of edges) {
        const fromEl = container.querySelector(`[data-node-id="${edge.fromNodeId}"]`);
        const toEl = container.querySelector(`[data-node-id="${edge.toNodeId}"]`);
        if (!fromEl || !toEl) continue;

        const r1 = fromEl.getBoundingClientRect();
        const r2 = toEl.getBoundingClientRect();

        const x1 = (r1.right - cRect.left) / scaleX + container.scrollLeft;
        const y1 = (r1.top + r1.height * 0.56 - cRect.top) / scaleY + container.scrollTop;
        const x2 = (r2.left - cRect.left) / scaleX + container.scrollLeft;
        const y2Offset = edge.slot === 'a' ? 0.42 : 0.76;
        const y2 = (r2.top + r2.height * y2Offset - cRect.top) / scaleY + container.scrollTop;

        const fromPick = state?.nodes?.[edge.fromNodeId]?.winner || null;
        const toPick = state?.nodes?.[edge.toNodeId]?.winner || null;
        const isChampLine =
          edge.kind === 'winner' &&
          Boolean(championCode) &&
          fromPick === championCode &&
          (toPick === championCode || !toPick);
        const isPickedLine = edge.kind === 'winner' && Boolean(fromPick);

        computed.push({
          key: `${edge.fromNodeId}->${edge.toNodeId}:${edge.slot}:${edge.kind}`,
          d: buildOrthogonalElbowPath({ x1, y1, x2, y2, radius: 8 }),
          kind: edge.kind,
          isChampLine,
          isPickedLine,
        });
      }
      setPaths(computed);
    }

    measure();
    const rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(measure) : null;
    let ro = null;
    const host = resolveHost();
    if (host && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(host);
    }
    window.addEventListener('resize', measure);
    return () => {
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [containerRef, topology, state, phaseKey, championCode]);

  if (!paths.length || size.w === 0 || size.h === 0) {
    return <span ref={probeRef} aria-hidden="true" style={{ display: 'none' }} />;
  }

  return (
    <svg
      ref={probeRef}
      width={size.w}
      height={size.h}
      viewBox={`0 0 ${size.w} ${size.h}`}
      fill="none"
      aria-hidden="true"
      className="g4-bracket-connectors-svg"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: size.w,
        height: size.h,
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {paths.map((p) => {
        const stroke = p.isChampLine
          ? '#10B981'
          : p.kind === 'loser'
            ? 'rgba(148, 163, 184, 0.35)'
            : p.isPickedLine
              ? 'var(--g4-accent)'
              : 'var(--g4-border-strong)';
        return (
          <path
            key={p.key}
            d={p.d}
            stroke={stroke}
            strokeWidth={p.isChampLine ? 2.6 : p.isPickedLine ? 1.85 : 1.35}
            strokeDasharray={p.kind === 'loser' ? '4 4' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

export function BracketQuickToolbar4a({
  locked = false,
  readOnly = false,
  showQuickFill = true,
  birdsEye = false,
  onToggleBirdsEye,
  onPreset,
  onReset,
  lang = 'id',
}) {
  const tx = (en, id) => (lang === 'id' ? id : en);
  const canFill = showQuickFill && !locked && !readOnly && typeof onPreset === 'function';

  return (
    <div style={S.bar}>
      {canFill ? (
        <div style={S.presetGroup}>
          <span style={S.quickLabel}>{tx('QUICK FILL:', 'ISI CEPAT:')}</span>
          <button
            type="button"
            onClick={() => onPreset('chalk')}
            style={S.presetBtn}
          >
            <IconCrownChamp size={12} />
            <span>{tx('Top Seeds', 'Unggulan')}</span>
          </button>
          <button
            type="button"
            onClick={() => onPreset('two_upsets')}
            style={S.presetBtn}
          >
            <IconBoltUnderdog size={12} />
            <span>{tx('2 Upsets', '2 Kejutan')}</span>
          </button>
          <button
            type="button"
            onClick={() => onPreset('chaos')}
            style={S.presetBtn}
          >
            <IconSpark size={12} />
            <span>{tx('Chaos', 'Acak Chaos')}</span>
          </button>
          {onReset && (
            <button type="button" onClick={onReset} style={S.resetBtn}>
              {tx('Clear', 'Kosongkan')}
            </button>
          )}
        </div>
      ) : (
        <span />
      )}

      {onToggleBirdsEye && (
        <button
          type="button"
          onClick={onToggleBirdsEye}
          aria-pressed={birdsEye}
          style={{
            ...S.fitBtn,
            ...(birdsEye ? S.fitBtnOn : null),
          }}
        >
          <IconBirdsEye size={13} />
          <span>{birdsEye ? tx('100% Zoom', 'Ukuran Asli') : tx('Fit Screen', 'Layar Penuh')}</span>
        </button>
      )}
    </div>
  );
}

const S = {
  bar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: '8px 10px',
    borderRadius: 11,
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
  },
  presetGroup: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  quickLabel: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
    color: 'var(--g4-text-muted)',
    marginRight: 2,
  },
  presetBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    padding: '6px 10px',
    font: '600 11.5px/1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    cursor: 'pointer',
  },
  resetBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'transparent',
    color: 'var(--g4-text-muted)',
    borderRadius: 8,
    padding: '6px 9px',
    font: '600 11.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  fitBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    padding: '6px 10px',
    font: '700 11.5px/1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    cursor: 'pointer',
  },
  fitBtnOn: {
    background: 'var(--g4-win-bg)',
    borderColor: 'var(--g4-win)',
    color: 'var(--g4-win)',
  },
};
