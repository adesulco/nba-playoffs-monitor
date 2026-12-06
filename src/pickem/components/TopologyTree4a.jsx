/**
 * TopologyTree4a.jsx — Hybrid 5-Shape Playoff Bracket UI in Sistem 4a
 * (v0.91.0, Decision P2).
 *
 * Dual-view architecture:
 *   1. `cards` — 1-thumb mobile stage cards for fast picking at 390px
 *   2. `tree`  — Connected Visual Bracket Tree (multi-column round lanes with
 *                connector rails, Upper + Lower lanes for double-elim, live
 *                green/red official result highlights, and desktop auto-default)
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  nodesForPhase,
  resolveNodeTeams,
  createEmptyTopologyState,
} from '../playoffTopology.js';
import { IconCheck, IconLock } from './icons4a.jsx';
import ClubShield4a from './ClubShield4a.jsx';
import {
  BracketSvgConnectors4a,
  BracketQuickToolbar4a,
  applyQuickFillPreset,
} from './BracketStudioOverlay4a.jsx';

export default function TopologyTree4a({
  topology,
  skin,
  state,
  official = null,
  phaseKey = 'full',
  locked = false,
  readOnly = false,
  defaultView,
  lang = 'id',
  onPickWinner,
  onPickDetail,
  onPromoteGroup,
  onApplyState,
}) {
  const tx = (en, id) => (lang === 'id' ? id : en);
  const accent = skin?.accent || 'var(--g4-scarlet)';
  const isLocked = locked || readOnly;
  const treeRef = useRef(null);
  const outerWrapRef = useRef(null);
  const [birdsEye, setBirdsEye] = useState(false);
  const [fitScale, setFitScale] = useState({ scale: 1, height: null });

  const [viewMode, setViewMode] = useState(() => {
    if (defaultView) return defaultView;
    if (readOnly) return 'tree';
    if (typeof window !== 'undefined' && window.innerWidth >= 900) return 'tree';
    return 'cards';
  });

  const activeNodes = useMemo(
    () => nodesForPhase(topology, phaseKey),
    [topology, phaseKey]
  );

  const visibleStages = useMemo(() => {
    if (!topology?.stages) return [];
    const nodeStages = new Set(activeNodes.map((n) => n.stage));
    return topology.stages.filter((st) => {
      if (st.key === 'groups') return phaseKey === 'full' && !!topology.groups;
      return nodeStages.has(st.key);
    });
  }, [topology, activeNodes, phaseKey]);

  const [activeStage, setActiveStage] = useState(() => visibleStages[0]?.key || '');

  useEffect(() => {
    if (!visibleStages.some((s) => s.key === activeStage)) {
      setActiveStage(visibleStages[0]?.key || '');
    }
  }, [visibleStages, activeStage]);

  const finalNode = useMemo(
    () => topology?.nodes?.find((n) => n.isFinal) || topology?.nodes?.[topology.nodes.length - 1] || null,
    [topology],
  );
  const championCode = finalNode ? state?.nodes?.[finalNode.id]?.winner || null : null;

  useEffect(() => {
    if (!birdsEye || viewMode !== 'tree') {
      setFitScale({ scale: 1, height: null });
      return undefined;
    }
    function recomputeScale() {
      const outer = outerWrapRef.current;
      const inner = treeRef.current;
      if (!outer || !inner) return;
      const availW = Math.max(260, outer.clientWidth - 28);
      const naturalW = Math.max(availW, inner.scrollWidth || availW);
      const naturalH = inner.scrollHeight || 360;
      const s = Math.min(1, availW / naturalW);
      setFitScale({ scale: s, height: Math.ceil(naturalH * s) + 12 });
    }
    const id = setTimeout(recomputeScale, 25);
    window.addEventListener('resize', recomputeScale);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', recomputeScale);
    };
  }, [birdsEye, viewMode, topology, state]);

  if (!topology) return null;

  const phaseObj = topology.phases?.find((p) => p.key === phaseKey) || { multiplier: 1 };
  const mult = phaseObj.multiplier ?? 1;

  const stageCounts = (stageKey) => {
    if (stageKey === 'groups') {
      const total = Object.keys(topology.groups || {}).length;
      return { done: total, total };
    }
    const list = activeNodes.filter((n) => n.stage === stageKey);
    const done = list.filter((n) => !!state?.nodes?.[n.id]?.winner).length;
    return { done, total: list.length };
  };

  const describeSlotPlaceholder = (src) => {
    if (!src) return 'TBD';
    if (src.seed) return src.seed;
    if (src.groupRankOf) {
      return tx(
        `Group ${src.groupRankOf.group} #${src.groupRankOf.rank}`,
        `Grup ${src.groupRankOf.group} #${src.groupRankOf.rank}`
      );
    }
    if (src.winnerOf) {
      const up = topology.nodes.find((n) => n.id === src.winnerOf);
      const label = up ? (lang === 'id' ? up.roundLabel.id : up.roundLabel.en).split('·')[0].trim() : src.winnerOf;
      return tx(`Winner ${label}`, `Pemenang ${label}`);
    }
    if (src.loserOf) {
      const up = topology.nodes.find((n) => n.id === src.loserOf);
      const label = up ? (lang === 'id' ? up.roundLabel.id : up.roundLabel.en).split('·')[0].trim() : src.loserOf;
      return tx(`Drop ${label}`, `Turun ${label}`);
    }
    if (src.reseedOf) {
      return src.reseedOf.side === 'low'
        ? tx('Lowest remaining seed', 'Unggulan terendah sisa')
        : tx('Highest remaining seed', 'Unggulan tertinggi sisa');
    }
    return 'TBD';
  };

  const slotVisualState = (node, slotCode, isSelected) => {
    const actualWinner = official?.nodes?.[node.id]?.winner || null;
    if (actualWinner && isSelected) {
      if (actualWinner === slotCode) {
        return {
          background: 'var(--g4-win)',
          color: '#fff',
          borderColor: 'var(--g4-win)',
          badge: 'hit',
        };
      }
      return {
        background: 'var(--g4-lose-bg)',
        color: 'var(--g4-lose)',
        borderColor: 'var(--g4-lose)',
        badge: 'miss',
      };
    }
    if (isSelected) {
      return { background: accent, color: '#fff', borderColor: accent, badge: 'picked' };
    }
    if (slotCode) {
      return { background: 'var(--g4-bg)', color: 'var(--g4-text)', borderColor: 'var(--g4-border-strong)', badge: null };
    }
    return {
      background: 'var(--g4-locked-chip-bg)',
      color: 'var(--g4-locked-chip-fg)',
      borderColor: 'transparent',
      badge: null,
    };
  };

  // Group tree columns by stage (excluding 'groups' which renders as a compact strip above tree)
  const treeColumns = useMemo(() => {
    const koStages = visibleStages.filter((s) => s.key !== 'groups');
    if (topology.shape === 'double-elim') {
      // Split Upper rounds, Lower rounds, and Finals cleanly into visual tree columns
      return koStages.map((st) => ({
        key: st.key,
        label: lang === 'id' ? st.label.id : st.label.en,
        nodes: activeNodes.filter((n) => n.stage === st.key),
      }));
    }
    return koStages.map((st) => ({
      key: st.key,
      label: lang === 'id' ? st.label.id : st.label.en,
      nodes: activeNodes.filter((n) => n.stage === st.key),
    }));
  }, [visibleStages, activeNodes, topology.shape, lang]);

  const stageNodes = activeNodes.filter((n) => n.stage === activeStage);

  return (
    <div style={S.wrap}>
      {/* Quick-Fill Presets (`Unggulan`, `2 Kejutan`, `Acak Chaos`) + Bird's-Eye Fit */}
      <BracketQuickToolbar4a
        locked={locked}
        readOnly={readOnly}
        showQuickFill={Boolean(onApplyState)}
        birdsEye={birdsEye && viewMode === 'tree'}
        onToggleBirdsEye={() => {
          setBirdsEye((prev) => {
            const next = !prev;
            if (next && viewMode !== 'tree') setViewMode('tree');
            return next;
          });
        }}
        onPreset={
          onApplyState
            ? (preset) => onApplyState(applyQuickFillPreset(topology, preset, phaseKey))
            : undefined
        }
        onReset={
          onApplyState
            ? () => onApplyState(createEmptyTopologyState(topology))
            : undefined
        }
        lang={lang}
      />

      {/* Top bar: View Mode switcher (Cards vs Connected Tree) */}
      <div style={S.modeRow}>
        <div style={S.modeToggle} role="group" aria-label={tx('Bracket view', 'Tampilan bagan')}>
          <button
            type="button"
            onClick={() => {
              setBirdsEye(false);
              setViewMode('cards');
            }}
            style={{
              ...S.modeBtn,
              ...(viewMode === 'cards'
                ? { background: 'var(--g4-ink-block)', color: 'var(--g4-on-ink)' }
                : {}),
            }}
          >
            {tx('Stage Cards', 'Kartu Babak')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tree')}
            style={{
              ...S.modeBtn,
              ...(viewMode === 'tree'
                ? { background: 'var(--g4-ink-block)', color: 'var(--g4-on-ink)' }
                : {}),
            }}
          >
            {tx('Bracket Tree', 'Pohon Bagan')}
          </button>
        </div>
        {topology.shape === 'double-elim' && (
          <span style={S.shapeTag}>{tx('Upper + Lower', 'Upper + Lower')}</span>
        )}
        {topology.shape !== 'double-elim' && topology.nodes?.some((n) => n.doubleChance) && (
          <span style={S.shapeTag}>{tx('Top-4 Double Chance', 'Top-4 Double Chance')}</span>
        )}
      </div>

      {/* ══ MODE 1: CONNECTED VISUAL BRACKET TREE ═══════════════════════════ */}
      {viewMode === 'tree' && (
        <div
          ref={outerWrapRef}
          className={birdsEye ? 'g4-bracket-birdseye' : undefined}
          style={S.treeOuter}
        >
          {phaseKey === 'full' && topology.groups && (
            <div style={S.treeGroupsStrip}>
              {Object.keys(topology.groups).map((g) => {
                const ord = state?.groups?.[g] || topology.groups[g];
                return (
                  <div key={g} style={S.treeGroupMini}>
                    <span style={{ ...S.treeGroupTitle, color: accent }}>
                      {tx(`GRP ${g}`, `GRUP ${g}`)}
                    </span>
                    <span style={S.treeGroupQual}>
                      1.{ord[0]} · 2.{ord[1]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div
            style={
              birdsEye && fitScale.height
                ? { height: fitScale.height, overflow: 'hidden', position: 'relative' }
                : undefined
            }
          >
            <div
              ref={treeRef}
              className={birdsEye ? 'g4-bracket-birdseye-stage' : undefined}
              style={{
                ...S.treeScroller,
                position: 'relative',
                gap: 28,
                ...(birdsEye
                  ? {
                      overflowX: 'visible',
                      width: 'max-content',
                      transform: `scale(${fitScale.scale})`,
                    }
                  : null),
              }}
            >
              <BracketSvgConnectors4a
                containerRef={treeRef}
                topology={topology}
                state={state}
                phaseKey={phaseKey}
                championCode={championCode}
              />

              {treeColumns.map((col) => (
                <div key={col.key} style={{ ...S.treeCol, position: 'relative', zIndex: 1 }}>
                  <div style={S.treeColHeader}>{col.label}</div>
                  <div style={S.treeColBody}>
                    {col.nodes.map((node) => {
                      const [codeA, codeB] = resolveNodeTeams(topology, state, node.id);
                      const teamA = codeA ? (topology.teams[codeA] || { code: codeA, name: codeA }) : null;
                      const teamB = codeB ? (topology.teams[codeB] || { code: codeB, name: codeB }) : null;
                      const pick = state?.nodes?.[node.id] || null;
                      const actual = official?.nodes?.[node.id] || null;
                      const ready = !!(codeA && codeB);

                      return (
                        <div key={node.id} style={S.treeNodeWrap}>
                          <div
                            data-node-id={node.id}
                            style={{
                              ...S.treeNodeCard,
                              ...(node.isFinal ? { border: `2px solid ${championCode ? '#10B981' : accent}` } : {}),
                            }}
                          >
                            <div style={S.treeNodeHead}>
                              <span style={S.treeNodeLabel}>
                                {(lang === 'id' ? node.roundLabel.id : node.roundLabel.en).split('·')[0].trim()}
                              </span>
                              {pick?.detail && (
                                <span style={S.treeDetailBadge}>
                                  {topology.shape === 'playoff-series' ? `${pick.detail}G` : pick.detail}
                                </span>
                              )}
                            </div>
                            {[
                              { code: codeA, team: teamA, src: node.a },
                              { code: codeB, team: teamB, src: node.b },
                            ].map((sl, idx) => {
                              const isSel = !!sl.code && pick?.winner === sl.code;
                              const vis = slotVisualState(node, sl.code, isSel);
                              const canTap = !isLocked && ready && !!sl.code && !!onPickWinner;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={!canTap}
                                  onClick={canTap ? () => onPickWinner(node.id, sl.code) : undefined}
                                  style={{
                                    ...S.treeSlot,
                                    background: vis.background,
                                    color: vis.color,
                                    borderColor: vis.borderColor,
                                    cursor: canTap ? 'pointer' : 'default',
                                  }}
                                >
                                  {sl.team ? (
                                    <ClubShield4a name={sl.team.name} code={sl.team.code} size={17} />
                                  ) : (
                                    <span style={S.treeSlotCode}>—</span>
                                  )}
                                  <span style={S.treeSlotName}>
                                    {sl.team ? sl.team.name : describeSlotPlaceholder(sl.src)}
                                  </span>
                                  {vis.badge === 'hit' && <span style={S.hitMark}>✓</span>}
                                  {vis.badge === 'miss' && <span style={S.missMark}>✕</span>}
                                  {actual?.winner === sl.code && !isSel && (
                                    <span style={S.actualDot} title={tx('Official winner', 'Pemenang resmi')}>●</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {!isLocked && (
            <p style={S.treeFootHint}>
              {tx(
                'Tap any team in the tree to advance them, or switch to Stage Cards to pick exact series scores.',
                'Ketuk tim langsung di pohon bagan, atau pindah ke Kartu Babak untuk mengisi bonus skor seri.'
              )}
            </p>
          )}
        </div>
      )}

      {/* ══ MODE 2: 1-THUMB STAGE CARDS ═════════════════════════════════════ */}
      {viewMode === 'cards' && (
        <>
          <div style={S.stageBar} role="tablist" aria-label={tx('Tournament stages', 'Babak turnamen')}>
            {visibleStages.map((st) => {
              const isCur = st.key === activeStage;
              const { done, total } = stageCounts(st.key);
              const allIn = total > 0 && done === total && st.key !== 'groups';
              return (
                <button
                  key={st.key}
                  type="button"
                  role="tab"
                  aria-selected={isCur}
                  onClick={() => setActiveStage(st.key)}
                  style={{
                    ...S.stagePill,
                    ...(isCur
                      ? { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)', borderColor: 'var(--g4-ink-block)' }
                      : {}),
                  }}
                >
                  <span>{lang === 'id' ? st.label.id : st.label.en}</span>
                  {st.key !== 'groups' && (
                    <span
                      style={{
                        ...S.stageCount,
                        background: allIn ? 'var(--g4-win)' : isCur ? 'rgba(255,255,255,0.18)' : 'var(--g4-border-soft)',
                        color: allIn ? '#fff' : isCur ? 'var(--g4-paper)' : 'var(--g4-text-muted)',
                      }}
                    >
                      {done}/{total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeStage === 'groups' && topology.groups && (
            <div style={S.list}>
              <p style={S.stageHint}>
                {tx(
                  'Tap #1 or #2 to set which two nations qualify for the knockout bracket.',
                  'Ketuk #1 atau #2 untuk memilih dua tim yang lolos ke bagan fase gugur.'
                )}
              </p>
              {Object.keys(topology.groups).map((letter) => {
                const order = state?.groups?.[letter] || topology.groups[letter];
                return (
                  <div key={letter} style={S.card}>
                    <div style={S.cardHead}>
                      <span style={{ ...S.eyebrow, color: accent }}>
                        {tx(`GROUP ${letter}`, `GRUP ${letter}`)}
                      </span>
                      <span style={S.ptsBadge}>
                        {tx('Top 2 advance · +5 / +3 pts', '2 teratas lolos · +5 / +3 poin')}
                      </span>
                    </div>
                    {order.map((code, idx) => {
                      const team = topology.teams[code] || { code, name: code };
                      const qualifies = idx < 2;
                      return (
                        <div
                          key={code}
                          style={{
                            ...S.groupRow,
                            borderTop: idx === 0 ? 'none' : '1px solid var(--g4-border-soft)',
                            background: qualifies ? 'var(--g4-win-bg)' : 'transparent',
                          }}
                        >
                          <span
                            style={{
                              ...S.rankBadge,
                              background: qualifies ? 'var(--g4-win)' : 'var(--g4-border-soft)',
                              color: qualifies ? '#fff' : 'var(--g4-text-muted)',
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <ClubShield4a name={team.name} code={team.code} size={20} />
                          <span style={S.teamName}>{team.name}</span>
                          {!isLocked && (
                            <span style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                type="button"
                                onClick={() => onPromoteGroup && onPromoteGroup(letter, code, 1)}
                                style={{
                                  ...S.miniRankBtn,
                                  ...(idx === 0 ? { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)' } : {}),
                                }}
                              >
                                #1
                              </button>
                              <button
                                type="button"
                                onClick={() => onPromoteGroup && onPromoteGroup(letter, code, 2)}
                                style={{
                                  ...S.miniRankBtn,
                                  ...(idx === 1 ? { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)' } : {}),
                                }}
                              >
                                #2
                              </button>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {activeStage !== 'groups' && (
            <div className={stageNodes.length > 1 ? 'g4-cards-grid' : undefined} style={stageNodes.length > 1 ? undefined : S.list}>
              {stageNodes.map((node) => {
                const [codeA, codeB] = resolveNodeTeams(topology, state, node.id);
                const teamA = codeA ? (topology.teams[codeA] || { code: codeA, name: codeA }) : null;
                const teamB = codeB ? (topology.teams[codeB] || { code: codeB, name: codeB }) : null;
                const pick = state?.nodes?.[node.id] || null;
                const actual = official?.nodes?.[node.id] || null;
                const basePts = Math.round((node.points || 0) * mult);
                const bonusPts = Math.round((node.detailBonus || 0) * mult);
                const ready = !!(codeA && codeB);

                return (
                  <div
                    key={node.id}
                    style={{
                      ...S.card,
                      ...(node.isFinal ? { border: '2px solid var(--g4-text)' } : {}),
                    }}
                  >
                    <div style={S.cardHead}>
                      <span style={{ ...S.eyebrow, color: accent }}>
                        {lang === 'id' ? node.roundLabel.id : node.roundLabel.en}
                      </span>
                      <span style={S.ptsBadge}>
                        {actual?.winner
                          ? `${tx('Result:', 'Hasil:')} ${actual.winner}${actual.detail ? ` (${actual.detail})` : ''}`
                          : `+${basePts}${bonusPts > 0 ? ` (+${bonusPts})` : ''} pts`}
                      </span>
                    </div>

                    <div style={S.matchupCol}>
                      {[
                        { code: codeA, team: teamA, src: node.a },
                        { code: codeB, team: teamB, src: node.b },
                      ].map((slot, sIdx) => {
                        const isSelected = !!slot.code && pick?.winner === slot.code;
                        const vis = slotVisualState(node, slot.code, isSelected);
                        const canTap = !isLocked && ready && !!slot.code;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            disabled={!canTap}
                            onClick={canTap ? () => onPickWinner && onPickWinner(node.id, slot.code) : undefined}
                            style={{
                              ...S.slotBtn,
                              background: vis.background,
                              color: vis.color,
                              borderColor: vis.borderColor,
                              cursor: canTap ? 'pointer' : 'default',
                            }}
                          >
                            <span style={S.slotLeft}>
                              {slot.team ? (
                                <ClubShield4a name={slot.team.name} code={slot.team.code} size={20} />
                              ) : null}
                              {slot.team?.seed && (
                                <span
                                  style={{
                                    ...S.seedChip,
                                    background: isSelected ? 'rgba(255,255,255,0.22)' : 'var(--g4-surface)',
                                    color: isSelected ? '#fff' : 'var(--g4-text-muted)',
                                  }}
                                >
                                  {slot.team.seed}
                                </span>
                              )}
                              <span
                                style={{
                                  ...S.slotName,
                                  color: vis.badge === 'miss' ? 'var(--g4-lose)' : isSelected ? '#fff' : slot.team ? 'var(--g4-text)' : 'var(--g4-text-muted)',
                                }}
                              >
                                {slot.team ? slot.team.name : describeSlotPlaceholder(slot.src)}
                              </span>
                            </span>
                            <span style={S.slotRight}>
                              {isLocked && isSelected && !actual?.winner && <IconLock size={14} />}
                              {vis.badge === 'hit' && <IconCheck size={16} />}
                              {vis.badge === 'picked' && !isLocked && <IconCheck size={16} />}
                              {vis.badge === 'miss' && <span style={{ fontWeight: 800, fontSize: 12 }}>✕</span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {pick?.winner && Array.isArray(node.detailOptions) && node.detailOptions.length > 0 && (
                      <div style={S.detailRow}>
                        <span style={S.detailLabel}>
                          {topology.detailLabel
                            ? (lang === 'id' ? topology.detailLabel.id : topology.detailLabel.en)
                            : tx('Bonus', 'Bonus')}
                          {bonusPts > 0 ? ` (+${bonusPts})` : ''}
                        </span>
                        <div style={S.detailPills}>
                          {node.detailOptions.map((opt) => {
                            const isDetail = pick.detail === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={isLocked}
                                onClick={isLocked ? undefined : () => onPickDetail && onPickDetail(node.id, opt)}
                                style={{
                                  ...S.detailChip,
                                  ...(isDetail
                                    ? { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)', borderColor: 'var(--g4-ink-block)' }
                                    : {}),
                                  cursor: isLocked ? 'default' : 'pointer',
                                }}
                              >
                                {topology.shape === 'playoff-series' ? `${opt}G` : opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {visibleStages.length > 1 && (() => {
            const curIdx = visibleStages.findIndex((s) => s.key === activeStage);
            const nextStage = curIdx >= 0 && curIdx < visibleStages.length - 1 ? visibleStages[curIdx + 1] : null;
            if (!nextStage) return null;
            return (
              <button
                type="button"
                onClick={() => setActiveStage(nextStage.key)}
                style={S.nextStageBtn}
              >
                {tx(
                  `Next round: ${nextStage.label.en} →`,
                  `Lanjut ke ${nextStage.label.id} →`
                )}
              </button>
            );
          })()}
        </>
      )}
    </div>
  );
}

const S = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 10 },
  modeRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  modeToggle: {
    display: 'inline-flex',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 9,
    padding: 3,
    background: 'var(--g4-surface)',
  },
  modeBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text)',
    font: '600 11.5px/1 var(--g4-font-ui)',
    padding: '6px 12px',
    borderRadius: 6,
    cursor: 'pointer',
  },
  shapeTag: {
    font: '600 10.5px/1 var(--g4-font-mono)',
    color: 'var(--g4-muted)',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  treeOuter: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '16px',
    boxShadow: 'var(--g4-shadow-card)',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  treeGroupsStrip: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 6,
    borderBottom: '1px dashed var(--g4-border)',
  },
  treeGroupMini: {
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    borderRadius: 10,
    padding: '6px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    whiteSpace: 'nowrap',
  },
  treeGroupTitle: { font: '800 9px/1 var(--g4-font-display)', letterSpacing: '0.4px' },
  treeGroupQual: { font: '700 11px/1.2 var(--g4-font-ui)', color: 'var(--g4-text)' },
  treeScroller: {
    display: 'flex',
    alignItems: 'stretch',
    gap: 14,
    overflowX: 'auto',
    paddingBottom: 6,
  },
  treeCol: {
    minWidth: 162,
    flex: '1 0 162px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  treeColHeader: {
    font: '800 11px/1.1 var(--g4-font-display)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    color: 'var(--g4-text-muted)',
    borderBottom: '1.5px solid var(--g4-text)',
    paddingBottom: 5,
  },
  treeColBody: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-around',
    gap: 10,
  },
  treeNodeWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  treeNodeCard: {
    width: '100%',
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    borderRadius: 12,
    padding: '7px 8px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  treeNodeHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  treeNodeLabel: {
    font: '700 9px/1 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  treeDetailBadge: {
    font: '800 9px/1 var(--g4-font-display)',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    padding: '2px 5px',
    borderRadius: 999,
  },
  treeSlot: {
    appearance: 'none',
    width: '100%',
    border: '1px solid var(--g4-border)',
    borderRadius: 8,
    padding: '6px 8px',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    textAlign: 'left',
    boxSizing: 'border-box',
  },
  treeSlotCode: { font: '800 11px/1 var(--g4-font-display)', minWidth: 28, flex: 'none' },
  treeSlotName: {
    font: '600 11px/1.15 var(--g4-font-ui)',
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  hitMark: { font: '800 11px/1 var(--g4-font-ui)', flex: 'none' },
  missMark: { font: '800 11px/1 var(--g4-font-ui)', flex: 'none' },
  actualDot: { font: '800 9px/1 var(--g4-font-ui)', color: 'var(--g4-win)', flex: 'none' },
  connectorArm: {
    position: 'absolute',
    right: -14,
    top: '50%',
    width: 14,
    height: 2,
    background: 'var(--g4-border)',
  },
  treeFootHint: {
    font: '500 11px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
  stageBar: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 4,
    scrollbarWidth: 'none',
  },
  stagePill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 9,
    padding: '7px 12px',
    font: '600 12px/1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  stageCount: {
    font: '600 10px/1 var(--g4-font-mono)',
    padding: '3px 6px',
    borderRadius: 6,
  },
  stageHint: {
    font: '400 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '0 0 2px',
  },
  list: { display: 'flex', flexDirection: 'column', gap: 10 },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    boxShadow: 'var(--g4-shadow-card)',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  cardHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  eyebrow: {
    font: '600 10.5px/1.2 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  ptsBadge: {
    font: '600 10.5px/1 var(--g4-font-mono)',
    color: 'var(--g4-muted)',
  },
  matchupCol: { display: 'flex', flexDirection: 'column', gap: 6 },
  slotBtn: {
    appearance: 'none',
    width: '100%',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 10,
    padding: '10px 12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    textAlign: 'left',
    boxSizing: 'border-box',
  },
  slotLeft: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 },
  seedChip: {
    font: '700 9px/1 var(--g4-font-ui)',
    padding: '3px 6px',
    borderRadius: 'var(--g4-radius-pill)',
    flex: 'none',
  },
  slotCode: {
    font: '800 13px/1 var(--g4-font-display)',
    letterSpacing: '-0.2px',
    minWidth: 32,
    flex: 'none',
  },
  slotName: {
    font: '600 13px/1.2 var(--g4-font-ui)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  slotRight: { display: 'inline-flex', alignItems: 'center', flex: 'none' },
  detailRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
    borderTop: '1px dashed var(--g4-border)',
    flexWrap: 'wrap',
  },
  detailLabel: {
    font: '600 11px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  detailPills: { display: 'inline-flex', gap: 5, flexWrap: 'wrap' },
  detailChip: {
    appearance: 'none',
    border: '1px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '5px 10px',
    font: '700 11px/1 var(--g4-font-ui)',
  },
  groupRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 6px',
    borderRadius: 8,
  },
  rankBadge: {
    font: '800 10px/1 var(--g4-font-display)',
    padding: '4px 6px',
    borderRadius: 'var(--g4-radius-pill)',
    flex: 'none',
  },
  teamCode: { font: '800 12px/1 var(--g4-font-display)', minWidth: 30 },
  teamName: { font: '600 13px/1.2 var(--g4-font-ui)', flex: 1, minWidth: 0 },
  miniRankBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-text)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '4px 8px',
    font: '700 10px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  nextStageBtn: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '11px 16px',
    font: '700 13px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    textAlign: 'center',
  },
};
