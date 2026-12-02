import { describe, it, expect } from 'vitest';
import { formatWeeklyRecapWaText } from './weeklyRecap.js';

describe('formatWeeklyRecapWaText — Wave A5 1-tap Rekap Pekan WA digest', () => {
  it('formats Topi Pekan winner, sharpest TDM margin predictor, and <25% Underdog hits in Bahasa and English', () => {
    const sample = {
      leagueName: 'Tongkrongan Senayan',
      competitionLabel: 'Finals AFL',
      inviteUrl: 'https://www.gibol.co/g/Senayan88',
      topiPekan: {
        matchday: 2,
        winner_names: ['Raka'],
        points: 18,
      },
      sharpestTdm: {
        display_name: 'Sinta',
        margin_distance_avg: 4.5,
      },
      underdogHits: [
        { display_name: 'Bima', picked_team: 'HAW', pct: 18, match_label: 'BRI vs HAW' },
      ],
      leader: {
        display_name: 'Raka',
        points: 54,
      },
    };

    const idText = formatWeeklyRecapWaText({ ...sample, lang: 'id' });
    expect(idText).toContain('*REKAP PEKAN 2 · Tongkrongan Senayan*');
    expect(idText).toContain('🧢 *Topi Pekan 2:* Raka (18 poin)');
    expect(idText).toContain('🎯 *Paling Tajam (TDM):* Sinta (±4.5 selisih skor)');
    expect(idText).toContain('⚡ *Tebakan Underdog (<25% · ×1,5):* Bima → HAW (18%)');
    expect(idText).toContain('🏆 *Puncak Klasemen:* #1 Raka (54 poin)');
    expect(idText).toContain('https://www.gibol.co/g/Senayan88');

    const enText = formatWeeklyRecapWaText({ ...sample, lang: 'en' });
    expect(enText).toContain('Round 2 Yellow Cap');
    expect(enText).toContain('Sharpest Margin (TDM)');
    expect(enText).toContain('Underdog Hits (<25% · ×1.5)');
  });
});
