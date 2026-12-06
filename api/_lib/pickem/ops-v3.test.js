import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import enterResultHandler from './enter-result.js';
import opsPlayoffHandler, { OPS_PRESET_SEEDS } from './ops-playoff.js';

function makeMockRes() {
  return {
    statusCode: 200,
    headers: {},
    payload: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(data) { this.payload = data; return this; },
  };
}

describe('LiveOps v3 — enter-result live_update & ops-playoff contracts', () => {
  const prevToken = process.env.PICKEM_ADMIN_TOKEN;

  beforeEach(() => {
    process.env.PICKEM_ADMIN_TOKEN = 'test-ops-token-v3';
  });

  afterEach(() => {
    if (prevToken === undefined) delete process.env.PICKEM_ADMIN_TOKEN;
    else process.env.PICKEM_ADMIN_TOKEN = prevToken;
  });

  it('rejects unauthenticated enter-result calls with 401', async () => {
    const res = makeMockRes();
    await enterResultHandler({ method: 'POST', headers: {}, body: {} }, res);
    expect(res.statusCode).toBe(401);
  });

  it('validates live_update payload fields before touching Supabase', async () => {
    const res = makeMockRes();
    await enterResultHandler(
      {
        method: 'POST',
        headers: { 'x-admin-token': 'test-ops-token-v3' },
        body: { live_update: { fixture_id: '', home_score: -1, away_score: 0 } },
      },
      res,
    );
    expect(res.statusCode).toBe(400);
    expect(res.payload?.error).toMatch(/live_update requires fixture_id/i);
  });

  it('exposes official preset seeds for Proliga Final Four and NRL Finals', () => {
    expect(OPS_PRESET_SEEDS['PROLIGA-FF-2027']?.seedOrder).toEqual(['LAV', 'BHY', 'SBS', 'BSB']);
    expect(OPS_PRESET_SEEDS['NRL-FINALS-2027']?.seedOrder).toHaveLength(8);
    expect(typeof opsPlayoffHandler).toBe('function');
  });
});
