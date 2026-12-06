/**
 * WhatsNewModal4a.jsx — Lightweight Skippable "What's New in v3.0" Card.
 *
 * Implements KAS Studio's In-App Update Continuity standard:
 *   - Never interrupts brand-new Day-1 visitors (if no prior Gibol localStorage
 *     footprint exists, marks `3.0.0` seen silently).
 *   - Surfaces once for returning players upgrading into `v3.0.0` ("Floodlight Arena"),
 *     plus re-openable anytime from `/profil`.
 *   - 1-tap jump buttons directly into Rapid-Pick Deck (`/`), M8 Bracket Studio
 *     (`/simulasi/M8-KO-2027`), Super League Standings (`/tools/super-league`),
 *     and Grup Clubhouse (`/grup`).
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WHATS_NEW_V3 } from '../../release/storeListing.js';
import Logo4a from './Logo4a.jsx';
import {
  IconRocketPublish,
  IconCrownChamp,
  IconTargetExact,
  IconStoryCard,
} from './ArenaBadges4a.jsx';
import { IconChevronRight } from './icons4a.jsx';

const SEEN_KEY = 'gibol:whats-new:seen-version';
const PRIOR_FOOTPRINT_KEYS = [
  'gibol:pickem:guest',
  'gibol:pickem:competition',
  'gibol:nick-dismissed',
  'gibol:push:playoff_lock',
];

const MISSION_ICONS = {
  rapid: IconTargetExact,
  bracket: IconCrownChamp,
  standings: IconRocketPublish,
  grup: IconStoryCard,
};

export function useWhatsNewAutoTrigger({ hasSession = false } = {}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const seen = localStorage.getItem(SEEN_KEY);
      if (seen === WHATS_NEW_V3.version) return;

      const hasPriorFootprint =
        hasSession ||
        PRIOR_FOOTPRINT_KEYS.some((k) => Boolean(localStorage.getItem(k)));

      if (!hasPriorFootprint) {
        // Day-1 visitor: never interrupt first-pick flow; mark current version seen.
        localStorage.setItem(SEEN_KEY, WHATS_NEW_V3.version);
        return;
      }

      setOpen(true);
    } catch {
      // storage blocked — skip silently
    }
  }, [hasSession]);

  const dismiss = () => {
    try {
      localStorage.setItem(SEEN_KEY, WHATS_NEW_V3.version);
    } catch {}
    setOpen(false);
  };

  return { open, setOpen, dismiss };
}

export default function WhatsNewModal4a({ open, onClose, lang = 'id' }) {
  const navigate = useNavigate();
  if (!open) return null;

  const isId = lang === 'id';
  const pick = (obj) => (isId ? obj.id : obj.en);

  const handleJump = (to) => {
    onClose?.();
    navigate(to);
  };

  return (
    <div
      className="g4-modal-sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={pick(WHATS_NEW_V3.title)}
    >
      <div
        className="g4-modal-sheet-panel"
        style={S.panel}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={S.topRow}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Logo4a size={12} />
            <span style={S.badge}>{pick(WHATS_NEW_V3.badge)}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={S.closeBtn}
            aria-label={isId ? 'Tutup' : 'Close'}
          >
            ✕
          </button>
        </div>

        <h2 style={S.title}>{pick(WHATS_NEW_V3.title)}</h2>
        <p style={S.hook}>{pick(WHATS_NEW_V3.hook)}</p>

        <div style={S.missionList}>
          {WHATS_NEW_V3.missions.map((m) => {
            const Icon = MISSION_ICONS[m.key] || IconRocketPublish;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => handleJump(m.to)}
                style={S.missionBtn}
              >
                <span style={S.iconBox}>
                  <Icon size={17} />
                </span>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <div style={S.missionTitle}>{pick(m.title)}</div>
                  <div style={S.missionDesc}>{pick(m.desc)}</div>
                </div>
                <span style={S.ctaChip}>
                  <span>{pick(m.cta)}</span>
                  <IconChevronRight size={13} />
                </span>
              </button>
            );
          })}
        </div>

        <button type="button" onClick={onClose} style={S.dismissBtn}>
          {isId ? 'Lanjut ke Arena' : 'Continue to Arena'}
        </button>
      </div>
    </div>
  );
}

const S = {
  panel: {
    padding: '20px 18px 22px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    backgroundImage:
      'radial-gradient(circle at 15% 0%, rgba(255, 82, 56, 0.16) 0%, transparent 55%), radial-gradient(circle at 88% 0%, rgba(56, 189, 248, 0.12) 0%, transparent 50%)',
  },
  topRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    padding: '4px 9px',
    borderRadius: 999,
    background: 'var(--g4-lose-bg)',
    color: 'var(--g4-accent)',
    border: '1px solid rgba(255, 82, 56, 0.35)',
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
  },
  closeBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    width: 30,
    height: 30,
    borderRadius: 8,
    fontWeight: 700,
    cursor: 'pointer',
  },
  title: {
    font: '800 22px/1.15 var(--g4-font-display)',
    letterSpacing: '-0.02em',
    margin: '2px 0 0',
    color: 'var(--g4-text)',
  },
  hook: {
    font: '500 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
  missionList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 2,
  },
  missionBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 12,
    padding: '11px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    width: '100%',
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-accent)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  missionTitle: {
    font: '700 13px/1.25 var(--g4-font-display)',
    color: 'var(--g4-text)',
    marginBottom: 2,
  },
  missionDesc: {
    font: '500 11.5px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  ctaChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    padding: '5px 8px',
    borderRadius: 999,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-accent)',
    font: '700 10.5px/1 var(--g4-font-ui)',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  dismissBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderRadius: 10,
    padding: '12px 16px',
    font: '700 13px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
    marginTop: 2,
  },
};
