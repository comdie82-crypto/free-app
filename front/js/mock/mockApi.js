// 목업 백엔드. TECH_SPEC 7장의 API를 브라우저 안에서 흉내 낸다.
// 판 상태는 localStorage에 사용자별로 저장해서 새로고침해도 이어진다 (R11).
// 응답 모양: 성공이면 { status, body }, 실패면 { status, body: { error: '안내 문구' } }.
import { MOCK_SCENARIOS } from './mockScenarios.js';

const STORE_KEY = 'mock_games_v1';
const MAX_LEN = 200;
const LATENCY_MS = 300; // 연타 테스트를 위해 일부러 조금 늦게 응답

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (body, status = 200) => ({ status, body });
const fail = (status, error) => ({ status, body: { error } });

function loadAll() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
}
function saveAll(all) {
  localStorage.setItem(STORE_KEY, JSON.stringify(all));
}

const findScenario = (id) => MOCK_SCENARIOS.find((s) => s.id === id);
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
  for (const key of ['culprit', 'method', 'contradiction']) {
    const text = normalize(acc[key] || '');
    items[key] = text !== '' && scenario.final[key].some((w) => text.includes(normalize(w)));
  }
  const met = Object.values(items).filter(Boolean).length;
  const verdict = met === 3 ? 'perfect' : met === 2 ? 'partial' : 'unsolved';
  return { verdict, itemResults: items };
}

// 브라우저로 보내도 되는 '공개 상태'만 만든다 (답 규칙·잠긴 힌트·정답은 넣지 않음).
function publicState(game) {
  const s = findScenario(game.scenarioId);
  const state = {
    id: game.id,
    phase: game.phase,
    turn: game.history.length,
    maxTurns: s.maxTurns,
    remaining: s.maxTurns - game.history.length,
    scenario: { title: s.title, intro: s.intro, image: s.image, sceneText: s.sceneText },
    history: game.history.map((h) => ({ ...h })),
    hints: s.hints.filter((h) => game.openHints.includes(h.no)).map((h) => ({ no: h.no, text: h.text })),
  };
  if (game.phase === 'done') {
    Object.assign(state, {
      verdict: game.result.verdict,
      itemResults: game.result.itemResults,
      accusation: game.accusation,
      truth: s.truth,
      clueExplanations: s.clues.map((c) => ({ ...c })),
      decoyExplanations: s.decoys.map((d) => ({ ...d })),
    });
  }
  return state;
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
    return ok(
      MOCK_SCENARIOS.map((s) => {
        const list = games.filter((g) => g.scenarioId === s.id);
        const inProgress = list.find((g) => g.phase !== 'done');
        const best = list
          .filter((g) => g.phase === 'done')
          .map((g) => g.result.verdict)
          .sort((a, b) => rank[b] - rank[a])[0];
        return { id: s.id, title: s.title, inProgressGameId: inProgress ? inProgress.id : null, bestVerdict: best || null };
      }),
    );
  }

  if (method === 'POST' && path === '/api/games') {
    const scenario = typeof body.scenarioId === 'string' && findScenario(body.scenarioId);
    if (!scenario) return fail(400, '알 수 없는 시나리오입니다.');
    let game = games.find((g) => g.scenarioId === scenario.id && g.phase !== 'done');
    if (!game) {
      game = { id: newId(), scenarioId: scenario.id, phase: 'asking', history: [], openHints: [], accusation: null, result: null };
      mine[game.id] = game;
      saveAll(all);
      return ok(publicState(game), 201);
    }
    return ok(publicState(game));
  }

  const m = path.match(/^\/api\/games\/([^/]+)(\/questions|\/finalize|\/accusation)?$/);
  if (!m) return fail(404, '찾을 수 없습니다.');
  const game = Object.prototype.hasOwnProperty.call(mine, m[1]) ? mine[m[1]] : null;
  if (!game) return fail(404, '게임을 찾을 수 없습니다.'); // 남의 판이어도 같은 응답
  const scenario = findScenario(game.scenarioId);
  const action = m[2] || '';

  if (method === 'GET' && action === '') return ok(publicState(game));

  if (method === 'POST' && action === '/questions') {
    const err = checkText(body.question, '질문', { required: true });
    if (err) return fail(400, err);
    if (game.phase !== 'asking' || game.history.length >= scenario.maxTurns) {
      return fail(409, '지금은 질문할 수 없는 단계입니다.');
    }
    const turn = game.history.length + 1;
    const answer = judgeQuestion(scenario, body.question);
    game.history.push({ turn, question: body.question, answer });
    const hint = scenario.hints.find((h) => h.afterTurn === turn);
    if (hint) game.openHints.push(hint.no);
    if (turn >= scenario.maxTurns) game.phase = 'accusing'; // R6
    saveAll(all);
    return ok({ answer, newHint: hint ? { no: hint.no, text: hint.text } : null, state: publicState(game) });
  }

  if (method === 'POST' && action === '/finalize') {
    if (game.phase !== 'asking') return fail(409, '이미 최종 추리 단계입니다.');
    game.phase = 'accusing';
    saveAll(all);
    return ok(publicState(game));
  }

  if (method === 'POST' && action === '/accusation') {
    for (const [key, label] of [['culprit', '범인'], ['method', '범행 방식'], ['contradiction', '결정적 모순']]) {
      const err = checkText(body[key] ?? '', label, { required: false });
      if (err) return fail(400, err);
    }
    if (game.phase !== 'accusing') return fail(409, '지금은 최종 추리를 제출할 수 없는 단계입니다.');
    game.accusation = { culprit: body.culprit ?? '', method: body.method ?? '', contradiction: body.contradiction ?? '' };
    game.result = judgeFinal(scenario, game.accusation);
    game.phase = 'done';
    saveAll(all);
    return ok(publicState(game));
  }

  return fail(404, '찾을 수 없습니다.');
}
