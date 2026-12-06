import { describe, it, expect } from 'vitest';
import { getTopology, summarizeTopologyState } from '../playoffTopology.js';
import {
  buildOrthogonalElbowPath,
  extractTopologyEdges,
  applyQuickFillPreset,
} from './BracketStudioOverlay4a.jsx';

describe('BracketStudioOverlay4a geometry & Quick-Fill engine', () => {
  it('builds rounded orthogonal SVG elbow paths and straight horizontal paths', () => {
    const straight = buildOrthogonalElbowPath({ x1: 100, y1: 50, x2: 200, y2: 50 });
    expect(straight).toBe('M 100 50 L 200 50');

    const elbow = buildOrthogonalElbowPath({ x1: 100, y1: 40, x2: 220, y2: 140, radius: 8 });
    expect(elbow).toContain('M 100 40');
    expect(elbow).toContain('Q 160');
    expect(elbow).toContain('H 220');
  });

  it('extracts both winnerOf and loserOf edges for double-elimination M8', () => {
    const m8 = getTopology('M8-KO-2027');
    const edges = extractTopologyEdges(m8, 'full');
    expect(edges.some((e) => e.kind === 'winner')).toBe(true);
    expect(edges.some((e) => e.kind === 'loser')).toBe(true);
    expect(edges.length).toBeGreaterThanOrEqual(12);
  });

  it('fills complete valid brackets for chalk, two_upsets, and chaos presets', () => {
    const ucl = getTopology('UCL-KO-2026-27');
    const chalk = applyQuickFillPreset(ucl, 'chalk', 'full');
    const upsets = applyQuickFillPreset(ucl, 'two_upsets', 'full');
    const chaos = applyQuickFillPreset(ucl, 'chaos', 'full', () => 0.7);

    const sChalk = summarizeTopologyState(ucl, chalk, 'full');
    const sUpsets = summarizeTopologyState(ucl, upsets, 'full');
    const sChaos = summarizeTopologyState(ucl, chaos, 'full');

    expect(sChalk.complete).toBe(true);
    expect(sUpsets.complete).toBe(true);
    expect(sChaos.complete).toBe(true);
    expect(sChalk.champion?.code).toBeTruthy();
    expect(JSON.stringify(chalk.nodes)).not.toBe(JSON.stringify(upsets.nodes));
  });
});
