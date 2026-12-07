/**
 * /api/pickem — single dispatcher for Pick'em endpoints.
 *
 * v0.15.0. Consolidated from /api/pickem/{create,create-league,
 * join-league,pick,score}.js to stay under Vercel Hobby's 12-function
 * limit. Dispatches by ?_action=...
 *
 * Backward-compatible URL surface: vercel.json rewrites
 *   /api/pickem/create        → /api/pickem?_action=create
 *   /api/pickem/create-league → /api/pickem?_action=create-league
 *   /api/pickem/join-league   → /api/pickem?_action=join-league
 *   /api/pickem/pick          → /api/pickem?_action=pick
 *   /api/pickem/score         → /api/pickem?_action=score
 * Existing clients (BracketEditor, BracketNew, LeagueNew, LeagueJoin)
 * continue to POST to the original URLs unchanged.
 *
 * Each handler still lives in api/_lib/pickem/*.js — moved there
 * (underscore prefix → not deployed as a function) and imported here.
 * Same logic, no behavior change.
 */

import createHandler from './_lib/pickem/create.js';
import createLeagueHandler from './_lib/pickem/create-league.js';
import joinLeagueHandler from './_lib/pickem/join-league.js';
import pickHandler from './_lib/pickem/pick.js';
import scoreHandler from './_lib/pickem/score.js';

// v0.66.0 — Pick'em P1 match-prediction endpoints. Live in the same
// dispatcher to stay under Vercel Hobby's 12-function limit (still 11/12).
import fixturesHandler from './_lib/pickem/fixtures.js';
import predictHandler from './_lib/pickem/predict.js';
import leaderboardHandler from './_lib/pickem/leaderboard.js';
import scoreFixtureHandler from './_lib/pickem/score-fixture.js';

// v0.68.0 — Pick'em P3 grup endpoint (still 11/12 functions).
import listGrupsHandler from './_lib/pickem/list-grups.js';

// v0.70.0 — Pick'em P5 profile endpoint (still 11/12 functions).
import listProfileHandler from './_lib/pickem/list-profile.js';

// v0.72.0 — Pick'em P4.5 server-side bracket scoring (still 11/12).
import upsertBracketHandler from './_lib/pickem/upsert-bracket.js';
import scoreBracketHandler  from './_lib/pickem/score-bracket.js';

// v0.73.0 — Pick'em P5.5 Survivor server-side persistence (still 11/12).
import upsertSurvivorHandler from './_lib/pickem/upsert-survivor.js';
import listSurvivorHandler   from './_lib/pickem/list-survivor.js';

// v0.79.9 — closes the rehydration gap. Returns the authenticated
// user's predictions so PredictingHub can re-mark them as selected on
// page reload + competition switch.
import listPredictionsHandler from './_lib/pickem/list-predictions.js';

// v0.80.1 — Flagship Track A ticket A3: pool-first commissioner layer
// (still 11/12 functions; everything dispatches here per handover §4.1).
import leagueSettingsHandler   from './_lib/pickem/league-settings.js';
import leagueDetailHandler     from './_lib/pickem/league-detail.js';
import survivorBoardHandler    from './_lib/pickem/survivor-board.js';
import mergeGuestHandler       from './_lib/pickem/merge-guest.js';
import approveMemberHandler    from './_lib/pickem/approve-member.js';
import grantEntitlementHandler from './_lib/pickem/grant-entitlement.js';

// v0.87.0 — S1 (doc 17 §2.3): single-row reads for the pick sheet and the
// one profile write path, so screens stop hitting Supabase directly.
import getFixtureHandler    from './_lib/pickem/get-fixture.js';
import getPredictionHandler from './_lib/pickem/get-prediction.js';
import updateProfileHandler from './_lib/pickem/update-profile.js';

// v0.89.0 — S3: Papan Nasional + streak board.
import leaderboardNationalHandler from './_lib/pickem/leaderboard-national.js';
import enterResultHandler from './_lib/pickem/enter-result.js';
// v0.90.0 — Playoff Pick'em v3 universal 5-shape bracket reader.
import getBracketHandler from './_lib/pickem/get-bracket.js';
// v0.91.0 — Peer bracket X-ray, 1-tap Grup Rollover/Clone, and Mobile Ops Console.
import peerBracketHandler from './_lib/pickem/peer-bracket.js';
import rolloverLeagueHandler from './_lib/pickem/rollover-league.js';
import opsPlayoffHandler from './_lib/pickem/ops-playoff.js';
import fixtureConsensusHandler from './_lib/pickem/fixture-consensus.js';
import upsertTablePredictionHandler from './_lib/pickem/upsert-table-prediction.js';
import listTableLeaderboardHandler from './_lib/pickem/list-table-leaderboard.js';
import grupMatrixHandler from './_lib/pickem/grup-matrix.js';
import liveAutosyncHandler from './_lib/pickem/live-autosync.js';

const CAPACITOR_ORIGINS = new Set([
  'https://www.gibol.co',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
]);

function applyNativeCors(req, res) {
  const origin = req.headers?.origin || req.headers?.Origin || '';
  if (origin && CAPACITOR_ORIGINS.has(origin) && typeof res.setHeader === 'function') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, x-admin-token');
    res.setHeader('Vary', 'Origin');
  }
}

export default async function handler(req, res) {
  applyNativeCors(req, res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  const action = String(req.query?._action || req.query?.action || '').trim().toLowerCase();
  switch (action) {
    // Legacy NBA-series Pick'em (bracket + league + pick + score).
    case 'create':            return createHandler(req, res);
    case 'create-league':     return createLeagueHandler(req, res);
    case 'join-league':       return joinLeagueHandler(req, res);
    case 'pick':              return pickHandler(req, res);
    case 'score':             return scoreHandler(req, res);
    // v0.66.0 match-prediction layer (Pickem-Gamification-Spec §5–§7).
    case 'list-fixtures':     return fixturesHandler(req, res);
    case 'upsert-prediction': return predictHandler(req, res);
    case 'list-leaderboard':  return leaderboardHandler(req, res);
    case 'score-fixture':     return scoreFixtureHandler(req, res);
    // v0.68.0 P3 — grup endpoints (create-league extended in place).
    case 'list-grups':        return listGrupsHandler(req, res);
    // v0.70.0 P5 — profile aggregator (stats + streak + badges + history).
    case 'list-profile':      return listProfileHandler(req, res);
    // v0.72.0 P4.5 — server-side WC bracket lifecycle (save + lock + score).
    case 'upsert-bracket':       return upsertBracketHandler(req, res);
    case 'score-bracket':        return scoreBracketHandler(req, res);
    // v0.73.0 P5.5 — server-side Survivor persistence.
    case 'upsert-survivor-pick': return upsertSurvivorHandler(req, res);
    case 'list-survivor':        return listSurvivorHandler(req, res);
    // v0.79.9 — read user's predictions for rehydration on reload.
    case 'list-predictions':     return listPredictionsHandler(req, res);
    // v0.80.1 A3 — pool-first commissioner layer (flagship R1).
    case 'update-league-settings': return leagueSettingsHandler(req, res);
    case 'league-detail':          return leagueDetailHandler(req, res);
    case 'survivor-board':         return survivorBoardHandler(req, res);
    case 'merge-guest':            return mergeGuestHandler(req, res);
    case 'approve-member':         return approveMemberHandler(req, res);
    case 'grant-entitlement':      return grantEntitlementHandler(req, res);

    case 'get-fixture':            return getFixtureHandler(req, res);
    case 'get-prediction':         return getPredictionHandler(req, res);
    case 'update-profile':         return updateProfileHandler(req, res);
    case 'leaderboard-national':   return leaderboardNationalHandler(req, res);
    case 'enter-result':           return enterResultHandler(req, res);
    case 'get-bracket':            return getBracketHandler(req, res);
    case 'peer-bracket':           return peerBracketHandler(req, res);
    case 'rollover-league':        return rolloverLeagueHandler(req, res);
    case 'ops-playoff':            return opsPlayoffHandler(req, res);
    case 'fixture-consensus':      return fixtureConsensusHandler(req, res);
    case 'upsert-table-prediction': return upsertTablePredictionHandler(req, res);
    case 'list-table-leaderboard': return listTableLeaderboardHandler(req, res);
    case 'grup-matrix':            return grupMatrixHandler(req, res);
    case 'sync-live':              return liveAutosyncHandler(req, res);
    default:
      return res.status(400).json({
        error: 'unknown_action',
        allowed: [
          'create', 'create-league', 'join-league', 'pick', 'score',
          'list-fixtures', 'upsert-prediction', 'list-leaderboard', 'score-fixture',
          'list-grups', 'list-profile',
          'upsert-bracket', 'score-bracket', 'get-bracket', 'peer-bracket',
          'upsert-survivor-pick', 'list-survivor',
          'list-predictions',
          'update-league-settings', 'league-detail', 'survivor-board', 'merge-guest',
          'approve-member', 'grant-entitlement', 'rollover-league', 'ops-playoff',
          'get-fixture', 'get-prediction', 'fixture-consensus', 'update-profile', 'leaderboard-national', 'enter-result',
          'upsert-table-prediction', 'list-table-leaderboard', 'grup-matrix', 'sync-live',
        ],
      });
  }
}
