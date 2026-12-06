import { describe, it, expect } from 'vitest';
import {
  resolveClubColors,
  deriveMonogram,
  dualClubMeshStyle,
} from './ClubShield4a.jsx';

describe('ClubShield4a kit resolver & floodlight mesh', () => {
  it('resolves curated Indonesian, EPL, NBA, and M8 clubs deterministically', () => {
    const persib = resolveClubColors('Persib Bandung');
    expect(persib.primary).toBe('#005BAC');
    expect(persib.code).toBe('PSB');

    const arsenal = resolveClubColors('Arsenal');
    expect(arsenal.primary).toBe('#EF0107');
    expect(arsenal.code).toBe('ARS');

    const onic = resolveClubColors('ONIC ID');
    expect(onic.primary).toBe('#FACC15');
    expect(onic.code).toBe('ONC');
  });

  it('produces deterministic fallback colors and 3-letter monograms for unknown teams', () => {
    const a = resolveClubColors('Garuda Nusantara');
    const b = resolveClubColors('Garuda Nusantara');
    expect(a).toEqual(b);
    expect(a.primary).toMatch(/^#[0-9A-F]{6}$/i);
    expect(deriveMonogram('Garuda Nusantara')).toBe('GNU');
    expect(deriveMonogram('FC')).toBe('FC');
  });

  it('builds a dual radial-gradient floodlight wash for home vs away', () => {
    const mesh = dualClubMeshStyle('Persija Jakarta', 'Persib Bandung');
    expect(mesh.backgroundImage).toContain('radial-gradient');
    expect(mesh.backgroundImage).toContain('rgba(226, 35, 26');
    expect(mesh.backgroundImage).toContain('rgba(0, 91, 172');
  });
});
