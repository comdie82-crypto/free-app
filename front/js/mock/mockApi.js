// 목업 백엔드. TECH_SPEC 7장의 API를 브라우저 안에서 흉내 낸다.
// 판 상태는 localStorage에 사용자별로 저장해서 새로고침해도 이어진다 (R11).
// 응답 모양: 성공이면 { status, body }, 실패면 { status, body: { error: '안내 문구' } }.
import { MOCK_SCENARIOS, MOCK_DIFFICULTIES, MOCK_DIFFICULTY_LABEL, MOCK_FINAL, mockLevel } from './mockScenarios.js';

const STORE_KEY = 'mock_games_v3'; // v3: 변형·재수사·단계 (WU-17)
const OLD_STORE_KEY = 'mock_games_v2'; // v2 판은 처음 읽을 때 v3로 옮긴다 (v2는 지우지 않는다)
const MAX_LEN = 200;
const LATENCY_MS = 300; // 연타 테스트를 위해 일부러 조금 늦게 응답

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (body, status = 200) => ({ status, body });
const fail = (status, error) => ({ status, body: { error } });

function loadAll() {
  try {
    const now = localStorage.getItem(STORE_KEY);
    if (now) return JSON.parse(now) || {};
    const moved = migrate(JSON.parse(localStorage.getItem(OLD_STORE_KEY)) || {});
    saveAll(moved);
    return moved;
  } catch {
    return {};
  }
}
/** v2 → v3: 변형·모드·단계가 없던 판은 첫 변형·일반·1단계로 (백엔드 DB 기본값과 같은 규칙) */
function migrate(all) {
  for (const games of Object.values(all)) {
    for (const [id, g] of Object.entries(games || {})) {
      if (!g || !findScenario(g.scenarioId)) delete games[id];
      else Object.assign(g, { variant: g.variant ?? null, mode: g.mode ?? 'normal', stage: g.stage ?? 1 });
    }
  }
  return all;
}
function saveAll(all) {
  localStorage.setItem(STORE_KEY, JSON.stringify(all));
}

const findScenario = (id) => MOCK_SCENARIOS.find((s) => s.id === id);
const levelOf = (game) => (MOCK_DIFFICULTIES.includes(game.difficulty) ? game.difficulty : 'normal');
const variantOf = (s, id) => s.variants.find((v) => v.id === id) || s.variants[0];
/** 판의 변형·난이도·단계·재수사를 적용한 시나리오 */
function gameScenario(game) {
  const base = findScenario(game.scenarioId);
  const { id: _id, ...variant } = variantOf(base, game.variant);
  const s = mockLevel({ ...base, ...variant }, levelOf(game));
  if (game.mode === 'cold') {
    return { ...s, maxTurns: 12, hints: s.hints.slice(0, 1).map((h) => ({ ...h, afterTurn: 7 })), strongHints: [], closeupSpots: false };
  }
  return { ...s, hints: s.hints.map((h) => ({ ...h, afterTurn: h.afterTurn + game.stage - 1 })), closeupSpots: s.closeupSpots && game.stage === 1 };
}
const isPerfect = (g) => g.phase === 'done' && g.result.verdict === 'perfect';
function progressOf(s, games) {
  const mine = games.filter((g) => g.scenarioId === s.id);
  const solved = new Set(mine.filter(isPerfect).map((g) => variantOf(s, g.variant).id)).size;
  const best = (list) =>
    list.filter(isPerfect).map((g) => ({ turns: g.turn, hints: g.openHints.length + g.strongHints.length }))
      .sort((a, b) => a.turns - b.turns || a.hints - b.hints)[0] || null;
  const cold = mine.filter((g) => g.mode === 'cold');
  const master = solved >= s.variants.length;
  return {
    variantsTotal: s.variants.length, variantsSolved: solved, master, coldUnlocked: master,
    best: best(mine.filter((g) => g.mode !== 'cold')), coldCleared: cold.some(isPerfect), coldBest: best(cold),
  };
}
const stageFor = (games, d) => Math.min(3, 1 + games.filter((g) => isPerfect(g) && g.mode !== 'cold' && levelOf(g) === d).length);
const normalize = (s) => String(s).toLowerCase().replace(/\s+/g, '');

function judgeQuestion(scenario, question) {
  const q = normalize(question);
  for (const rule of scenario.rules) {
    if (rule.words.some((w) => q.includes(normalize(w)))) return rule.answer;
  }
  return 'irrelevant';
}

function judgeFinal(scenario, acc) {
  const items = {};
  for (const { key } of MOCK_FINAL) {
    const text = normalize(acc[key] || '');
    items[key] = text !== '' && scenario.final[key].some((w) => text.includes(normalize(w)));
  }
  const met = Object.values(items).filter(Boolean).length;
  const verdict = met === 5 ? 'perfect' : met >= 3 ? 'partial' : 'unsolved';
  return { verdict, itemResults: items };
}

// 브라우저로 보내도 되는 '공개 상태'만 만든다 (답 규칙·잠긴 힌트·정답은 넣지 않음).
function publicState(game, games = []) {
  const s = gameScenario(game);
  const state = {
    id: game.id,
    phase: game.phase,
    difficulty: levelOf(game),
    mode: game.mode,
    stage: game.stage,
    finalQuestions: MOCK_FINAL.filter((q) => !game.result || q.key in game.result.itemResults),
    turn: game.turn,
    maxTurns: s.maxTurns,
    remaining: Math.max(0, s.maxTurns - game.turn),
    hintsTotal: s.hints.length,
    hintTurns: s.hints.map((h) => h.afterTurn),
    scenario: {
      title: s.title,
      intro: s.intro,
      image: s.image,
      imageHd: s.imageHd,
      detail: s.detail,
      sceneText: s.sceneText,
      character: { ...s.character },
      closeupSpots: s.closeupSpots === true,
      closeups: s.closeups.map((c) => ({ id: c.id, label: c.label, rect: { ...c.rect }, image: c.image })),
    },
    history: game.history.map((h) => ({ ...h })),
    hints: s.hints.filter((h) => game.openHints.includes(h.no)).map((h) => ({ no: h.no, text: h.text })),
    strongHints: s.strongHints.filter((h) => game.strongHints.includes(h.no)).map((h) => ({ no: h.no, text: h.text })),
    strongHintsLeft: s.strongHints.length - game.strongHints.length,
    strongHintCost: s.strongHintCost,
  };
  if (game.phase === 'done') {
    Object.assign(state, {
      verdict: game.result.verdict,
      itemResults: game.result.itemResults,
      accusation: game.accusation,
      progress: progressOf(findScenario(game.scenarioId), games),
      truth: s.truth,
      clueExplanations: s.clues.map((c) => ({ ...c })),
      decoyExplanations: s.decoys.map((d) => ({ ...d })),
    });
  }
  return state;
}

/** afterTurn이 지금 턴 이하인데 아직 안 열린 힌트를 연다. 새로 열린 것을 돌려준다. */
function revealHints(scenario, game) {
  const opened = scenario.hints.filter((h) => h.afterTurn <= game.turn && !game.openHints.includes(h.no));
  for (const h of opened) game.openHints.push(h.no);
  return opened;
}

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return 'mock-' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function checkText(value, label, { required }) {
  if (typeof value !== 'string') return `${label}이(가) 올바르지 않습니다.`;
  if (required && value.trim() === '') return `${label}을(를) 입력하세요.`;
  if (value.length > MAX_LEN) return `${label}은(는) ${MAX_LEN}자까지 입력할 수 있습니다.`;
  return null;
}

/**
 * 목업 요청 처리.
 * @param {string|null} userKey 로그인한 사용자 구분 값 (없으면 401)
 */
export async function mockRequest(userKey, method, path, body = {}) {
  await sleep(LATENCY_MS);
  if (path === '/api/health' && method === 'GET') return ok({ ok: true });
  if (!userKey) return fail(401, '로그인이 필요합니다.');

  const all = loadAll();
  const mine = (all[userKey] ||= {});
  const games = Object.values(mine);

  if (method === 'GET' && path === '/api/scenarios') {
    const rank = { perfect: 3, partial: 2, unsolved: 1 };
    const free = MOCK_SCENARIOS.filter((s) => !games.some((g) => g.scenarioId === s.id && g.phase !== 'done'));
    const next = free.find((s) => !progressOf(s, games).master) || free[0];
    return ok(
      MOCK_SCENARIOS.map((s) => {
        const list = games.filter((g) => g.scenarioId === s.id);
        const inProgress = list.find((g) => g.phase !== 'done');
        const bestOf = (gs) =>
          gs.filter((g) => g.phase === 'done').map((g) => g.result.verdict).sort((a, b) => rank[b] - rank[a])[0] || null;
        return {
          id: s.id,
          title: s.title,
          summary: s.summary,
          progress: progressOf(s, games),
          recommended: s === next ? (progressOf(s, games).master ? 'cold' : 'normal') : null,
          inProgressMode: inProgress ? inProgress.mode : null,
          inProgressGameId: inProgress ? inProgress.id : null,
          inProgressDifficulty: inProgress ? levelOf(inProgress) : null,
          inProgressUpdatedAt: null, // 목업은 시각을 기록하지 않음 → 첫 화면은 첫 판으로 이어 감
          bestVerdict: bestOf(list),
          bestVerdicts: Object.fromEntries(MOCK_DIFFICULTIES.map((d) => [d, bestOf(list.filter((g) => levelOf(g) === d))])),
          difficulties: MOCK_DIFFICULTIES.map((d) => {
            const l = mockLevel(s, d);
            return {
              id: d, stage: stageFor(games, d), label: MOCK_DIFFICULTY_LABEL[d], hintCount: l.hints.length, strongHintCount: l.strongHints.length,
              strongHintCost: l.strongHintCost, closeupCount: l.closeups.length, closeupSpots: l.closeupSpots === true,
            };
          }),
        };
      }),
    );
  }

  if (method === 'POST' && path === '/api/games') {
    const scenario = typeof body.scenarioId === 'string' && findScenario(body.scenarioId);
    if (!scenario) return fail(400, '알 수 없는 시나리오입니다.');
    const difficulty = body.difficulty === undefined ? 'normal' : body.difficulty;
    if (!MOCK_DIFFICULTIES.includes(difficulty)) return fail(400, '난이도는 이지·노멀·하드 중 하나를 고르세요.');
    let game = games.find((g) => g.scenarioId === scenario.id && g.phase !== 'done');
    if (!game) {
      const cold = body.mode === 'cold';
      if (cold && !progressOf(scenario, games).coldUnlocked) return fail(400, '이 사건의 변형을 모두 해결하면 재수사할 수 있습니다.');
      const done = games.filter((g) => g.scenarioId === scenario.id && isPerfect(g)).map((g) => variantOf(scenario, g.variant).id);
      const variant = (scenario.variants.find((v) => !done.includes(v.id)) || scenario.variants[0]).id;
      const level = cold ? 'normal' : difficulty;
      game = {
        id: newId(), scenarioId: scenario.id, difficulty: level, variant, mode: cold ? 'cold' : 'normal', stage: cold ? 1 : stageFor(games, level), phase: 'asking', turn: 0,
        history: [], openHints: [], strongHints: [], accusation: null, result: null,
      };
      mine[game.id] = game;
      saveAll(all);
      return ok(publicState(game), 201);
    }
    return ok(publicState(game));
  }

  const m = path.match(/^\/api\/games\/([^/]+)(\/questions|\/strong-hints|\/finalize|\/accusation)?$/);
  if (!m) return fail(404, '찾을 수 없습니다.');
  const game = Object.prototype.hasOwnProperty.call(mine, m[1]) ? mine[m[1]] : null;
  if (!game) return fail(404, '게임을 찾을 수 없습니다.'); // 남의 판이어도 같은 응답
  const scenario = gameScenario(game);
  const action = m[2] || '';

  if (method === 'GET' && action === '') return ok(publicState(game, games));

  if (method === 'POST' && action === '/questions') {
    const err = checkText(body.question, '질문', { required: true });
    if (err) return fail(400, err);
    if (game.phase !== 'asking' || game.turn >= scenario.maxTurns) {
      return fail(409, '지금은 질문할 수 없는 단계입니다.');
    }
    const answer = judgeQuestion(scenario, body.question);
    if (answer === 'irrelevant') return ok({ answer, newHint: null, state: publicState(game) }); // 턴을 쓰지 않는다 (R2)
    game.turn += 1;
    game.history.push({ turn: game.turn, question: body.question, answer });
    const [hint] = revealHints(scenario, game);
    if (game.turn >= scenario.maxTurns) game.phase = 'accusing'; // R6
    saveAll(all);
    return ok({ answer, newHint: hint ? { no: hint.no, text: hint.text } : null, state: publicState(game) });
  }

  if (method === 'POST' && action === '/strong-hints') {
    // R13: 강한 힌트 하나를 열고 턴을 strongHintCost만큼 올린다. 질문 기록은 만들지 않는다.
    if (game.phase !== 'asking') return fail(409, '지금은 강한 힌트를 쓸 수 없는 단계입니다.');
    const next = scenario.strongHints.find((h) => !game.strongHints.includes(h.no));
    if (!next) return fail(409, '강한 힌트를 모두 썼습니다.');
    if (scenario.maxTurns - game.turn < scenario.strongHintCost) {
      return fail(409, `남은 질문이 ${scenario.strongHintCost}번보다 적어 강한 힌트를 쓸 수 없습니다.`);
    }
    game.turn += scenario.strongHintCost;
    game.strongHints.push(next.no);
    const newHints = revealHints(scenario, game).map((h) => ({ no: h.no, text: h.text }));
    if (game.turn >= scenario.maxTurns) game.phase = 'accusing';
    saveAll(all);
    return ok({ strongHint: { no: next.no, text: next.text }, newHints, state: publicState(game) });
  }

  if (method === 'POST' && action === '/finalize') {
    if (game.phase !== 'asking') return fail(409, '이미 최종 추리 단계입니다.');
    game.phase = 'accusing';
    saveAll(all);
    return ok(publicState(game));
  }

  if (method === 'POST' && action === '/accusation') {
    for (const { key, label } of MOCK_FINAL) {
      const err = checkText(body[key] ?? '', label, { required: false });
      if (err) return fail(400, err);
    }
    if (game.phase !== 'accusing') return fail(409, '지금은 최종 추리를 제출할 수 없는 단계입니다.');
    game.accusation = Object.fromEntries(MOCK_FINAL.map(({ key }) => [key, body[key] ?? '']));
    game.result = judgeFinal(scenario, game.accusation);
    game.phase = 'done';
    saveAll(all);
    return ok(publicState(game, games));
  }

  return fail(404, '찾을 수 없습니다.');
}
