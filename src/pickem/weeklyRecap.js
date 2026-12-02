/**
 * weeklyRecap.js — Wave A5 Regional WhatsApp Grup Digest Builder.
 *
 * Pure formatter for the 1-tap "Rekap Pekan WA" digest on `GrupHome.jsx`,
 * highlighting:
 *   1. `🧢 Topi Pekan` weekly round winner(s)
 *   2. `🎯 TDM` sharpest margin predictor (`±margin_distance_avg`)
 *   3. `⚡ ×1.5` `< 25%` Underdog hits
 *   4. `#1` Grup Klasemen leader + invite link
 */

export function formatWeeklyRecapWaText({
  leagueName = 'Grup Gibol',
  competitionLabel = '',
  inviteUrl = 'https://www.gibol.co',
  topiPekan = null,
  sharpestTdm = null,
  underdogHits = [],
  leader = null,
  lang = 'id',
} = {}) {
  const isId = lang === 'id';
  const roundNum = topiPekan?.matchday || null;
  const headerTitle = roundNum
    ? (isId
        ? `*REKAP PEKAN ${roundNum} · ${leagueName}*`
        : `*ROUND ${roundNum} RECAP · ${leagueName}*`)
    : (isId
        ? `*REKAP GRUP · ${leagueName}*`
        : `*GRUP RECAP · ${leagueName}*`);

  const lines = [headerTitle];
  if (competitionLabel) {
    lines.push(competitionLabel);
  }
  lines.push('');

  if (topiPekan && Array.isArray(topiPekan.winner_names) && topiPekan.winner_names.length > 0) {
    const winners = topiPekan.winner_names.join(' & ');
    lines.push(
      isId
        ? `🧢 *Topi Pekan ${topiPekan.matchday}:* ${winners} (${topiPekan.points} poin)`
        : `🧢 *Round ${topiPekan.matchday} Yellow Cap:* ${winners} (${topiPekan.points} pts)`
    );
  }

  if (sharpestTdm && sharpestTdm.display_name && sharpestTdm.margin_distance_avg != null) {
    lines.push(
      isId
        ? `🎯 *Paling Tajam (TDM):* ${sharpestTdm.display_name} (±${sharpestTdm.margin_distance_avg} selisih skor)`
        : `🎯 *Sharpest Margin (TDM):* ${sharpestTdm.display_name} (±${sharpestTdm.margin_distance_avg} avg diff)`
    );
  }

  if (Array.isArray(underdogHits) && underdogHits.length > 0) {
    const items = underdogHits
      .slice(0, 3)
      .map((u) => `${u.display_name} → ${u.picked_team} (${u.pct}%)`)
      .join(', ');
    lines.push(
      isId
        ? `⚡ *Tebakan Underdog (<25% · ×1,5):* ${items}`
        : `⚡ *Underdog Hits (<25% · ×1.5):* ${items}`
    );
  }

  if (leader && leader.display_name) {
    lines.push(
      isId
        ? `🏆 *Puncak Klasemen:* #1 ${leader.display_name} (${leader.points ?? 0} poin)`
        : `🏆 *Grup Leader:* #1 ${leader.display_name} (${leader.points ?? 0} pts)`
    );
  }

  lines.push('');
  lines.push(
    isId
      ? `Cek klasemen & kunci tebakan pekan berikutnya di grupmu: ${inviteUrl}`
      : `Check standings & lock your next picks in your grup: ${inviteUrl}`
  );

  return lines.join('\n');
}
