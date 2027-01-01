// 시나리오 JSON 로더와 형식 검사 (PRD 4.5~4.6, TECH_SPEC 9).
// 서버가 켜질 때 loadAllScenarios()로 모든 파일을 읽는다. 하나라도 틀리면 오류를 던져 서버를 시작하지 않는다.
// 시나리오에는 정답이 들어 있으므로 이 모듈이 돌려준 객체를 그대로 브라우저에 보내지 않는다.

import { readFileSync, readdirSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { normalize } from './engine/normalize.js';
import { ANSWERS } from './engine/judgeQuestion.js';
import { FINAL_ITEMS } from './engine/judgeFinal.js';
import { DIFFICULTIES, levelScenario } from './engine/difficulty.js';
import {
  BASE_VARIANT, checkCompactShape, checkCrime, checkVariantLogic, compileVariant,
} from './engine/variants.js';

export const SCENARIO_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'scenarios');

const TOP_KEYS = [
  'id', 'title', 'intro', 'image', 'detail', 'sceneText', 'maxTurns', 'options',
  'answerRules', 'hints', 'strongHints', 'strongHintCost', 'character', 'closeups', 'difficulties',
  'final', 'finalQuestions', 'truth', 'clues', 'decoys',
  'summary', 'people', 'variants', // WU-17: 변형 풀 (engine/variants.js)
  'crime', // 살인이 아닌 사건
];
/** 엔진 형식의 첫 변형(base)이 파일 위쪽에 있을 때 함께 있는 항목 */
const CONTENT_KEYS = ['answerRules', 'hints', 'strongHints', 'strongHintCost', 'difficulties', 'final', 'truth', 'clues', 'decoys'];
/** DB 제약 games.turn 0~50, game_questions.turn 1~50 */
export const MAX_TURNS_LIMIT = 50;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_PATTERN = /^assets\/scenarios\/[a-z0-9][a-z0-9-]*\.(svg|png|jpg|jpeg|webp)$/;
const CHARACTER_IMAGE_PATTERN = /^assets\/characters\/[a-z0-9][a-z0-9-]*\.(svg|png|jpg|jpeg|webp)$/;
const CLOSEUP_IMAGE_PATTERN = /^assets\/scenarios\/closeups\/[a-z0-9][a-z0-9-]*\.(svg|png|jpg|jpeg|webp)$/;

export class ScenarioError extends Error {
  constructor(source, errors) {
    super(`시나리오 형식 오류 (${source}):\n- ${errors.join('\n- ')}`);
    this.name = 'ScenarioError';
    this.source = source;
    this.errors = errors;
  }
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isInt = (v, min, max = Infinity) => Number.isInteger(v) && v >= min && v <= max;

/** 키워드 목록: 비어 있지 않은 배열, 각 항목은 정리 후에도 글자가 남는 문자열 */
function checkKeywords(list, path, errors, { allowEmpty = false } = {}) {
  if (!Array.isArray(list)) {
    errors.push(`${path}: 배열이어야 합니다`);
    return;
  }
  if (!allowEmpty && list.length === 0) errors.push(`${path}: 키워드가 1개 이상 있어야 합니다`);
  list.forEach((kw, i) => {
    if (typeof kw !== 'string' || normalize(kw).length === 0) {
      errors.push(`${path}[${i}]: 공백·문장부호만이 아닌 문자열이어야 합니다`);
    }
  });
}

function checkGroups(groups, path, errors) {
  if (!Array.isArray(groups) || groups.length === 0) {
    errors.push(`${path}: 그룹이 1개 이상 있는 배열이어야 합니다`);
    return;
  }
  groups.forEach((g, i) => checkKeywords(g, `${path}[${i}]`, errors));
}

function checkOptions(options, errors) {
  if (!isObject(options)) {
    errors.push('options: 객체여야 합니다');
    return;
  }
  const specs = { hintPenalty: 'points', timeLimit: 'seconds' };
  for (const [name, numKey] of Object.entries(specs)) {
    const opt = options[name];
    if (!isObject(opt)) {
      errors.push(`options.${name}: 객체여야 합니다`);
      continue;
    }
    if (typeof opt.enabled !== 'boolean') errors.push(`options.${name}.enabled: true/false여야 합니다`);
    if (!isInt(opt[numKey], 0)) errors.push(`options.${name}.${numKey}: 0 이상의 정수여야 합니다`);
  }
}

function checkAnswerRules(rules, errors) {
  if (!isObject(rules)) {
    errors.push('answerRules: 객체여야 합니다');
    return;
  }
  if (rules.combos !== undefined) {
    if (!Array.isArray(rules.combos)) {
      errors.push('answerRules.combos: 배열이어야 합니다');
    } else {
      rules.combos.forEach((c, i) => {
        const p = `answerRules.combos[${i}]`;
        if (!isObject(c)) {
          errors.push(`${p}: 객체여야 합니다`);
          return;
        }
        checkGroups(c.all, `${p}.all`, errors);
        if (!ANSWERS.includes(c.answer)) errors.push(`${p}.answer: ${ANSWERS.join('/')} 중 하나여야 합니다`);
      });
    }
  }
  for (const key of ['no', 'partial', 'yes']) checkKeywords(rules[key], `answerRules.${key}`, errors);
}

function checkHints(hints, maxTurns, errors) {
  if (!Array.isArray(hints) || hints.length === 0) {
    errors.push('hints: 힌트가 1개 이상 있는 배열이어야 합니다');
    return;
  }
  const seen = new Set();
  hints.forEach((h, i) => {
    const p = `hints[${i}]`;
    if (!isObject(h)) {
      errors.push(`${p}: 객체여야 합니다`);
      return;
    }
    if (!isInt(h.no, 1)) errors.push(`${p}.no: 1 이상의 정수여야 합니다`);
    else if (seen.has(h.no)) errors.push(`${p}.no: 번호 ${h.no}가 중복됩니다`);
    else seen.add(h.no);
    const limit = Number.isInteger(maxTurns) ? maxTurns : Infinity;
    if (!isInt(h.afterTurn, 1, limit)) errors.push(`${p}.afterTurn: 1 이상 maxTurns 이하의 정수여야 합니다`);
    if (!isText(h.text)) errors.push(`${p}.text: 비어 있지 않은 문자열이어야 합니다`);
  });
}

function checkStrongHints(list, cost, maxTurns, errors) {
  if (!Array.isArray(list)) {
    errors.push('strongHints: 배열이어야 합니다 (없으면 [])');
  } else {
    const seen = new Set();
    list.forEach((h, i) => {
      const p = `strongHints[${i}]`;
      if (!isObject(h)) {
        errors.push(`${p}: 객체여야 합니다`);
        return;
      }
      for (const key of Object.keys(h)) if (!['no', 'text'].includes(key)) errors.push(`${p}.${key}: 알 수 없는 항목입니다`);
      if (!isInt(h.no, 1)) errors.push(`${p}.no: 1 이상의 정수여야 합니다`);
      else if (seen.has(h.no)) errors.push(`${p}.no: 번호 ${h.no}가 중복됩니다`);
      else seen.add(h.no);
      if (!isText(h.text)) errors.push(`${p}.text: 비어 있지 않은 문자열이어야 합니다`);
    });
  }
  const limit = Number.isInteger(maxTurns) ? maxTurns : Infinity;
  if (!isInt(cost, 1, limit)) errors.push('strongHintCost: 1 이상 maxTurns 이하의 정수여야 합니다');
}

function checkCharacter(c, errors) {
  if (!isObject(c)) {
    errors.push('character: 객체여야 합니다');
    return;
  }
  for (const key of Object.keys(c)) if (!['name', 'image'].includes(key)) errors.push(`character.${key}: 알 수 없는 항목입니다`);
  if (!isText(c.name)) errors.push('character.name: 비어 있지 않은 문자열이어야 합니다');
  if (typeof c.image !== 'string' || !CHARACTER_IMAGE_PATTERN.test(c.image)) {
    errors.push('character.image: assets/characters/<이름>.png 형식의 경로여야 합니다');
  }
}

/** 근접 사진: 사진 속 위치(rect, 사진 크기에 대한 %)와 근접 사진 경로. 단서·미끼 구분은 넣지 않는다 (정답 노출) */
function checkCloseups(list, errors) {
  if (!Array.isArray(list)) {
    errors.push('closeups: 배열이어야 합니다 (없으면 [])');
    return;
  }
  const seen = new Set();
  const isPct = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
  list.forEach((c, i) => {
    const p = `closeups[${i}]`;
    if (!isObject(c)) {
      errors.push(`${p}: 객체여야 합니다`);
      return;
    }
    for (const key of Object.keys(c)) {
      if (!['id', 'label', 'rect', 'image'].includes(key)) errors.push(`${p}.${key}: 알 수 없는 항목입니다`);
    }
    if (typeof c.id !== 'string' || !ID_PATTERN.test(c.id)) errors.push(`${p}.id: 영문 소문자·숫자·하이픈만 쓴 문자열이어야 합니다`);
    else if (seen.has(c.id)) errors.push(`${p}.id: "${c.id}"가 중복됩니다`);
    else seen.add(c.id);
    if (!isText(c.label)) errors.push(`${p}.label: 비어 있지 않은 문자열이어야 합니다`);
    if (typeof c.image !== 'string' || !CLOSEUP_IMAGE_PATTERN.test(c.image)) {
      errors.push(`${p}.image: assets/scenarios/closeups/<이름>.svg 형식의 경로여야 합니다`);
    }
    const r = c.rect;
    if (!isObject(r) || Object.keys(r).sort().join() !== 'h,w,x,y') {
      errors.push(`${p}.rect: x, y, w, h 네 값만 있는 객체여야 합니다`);
      return;
    }
    if (![r.x, r.y, r.w, r.h].every(isPct) || r.w <= 0 || r.h <= 0) {
      errors.push(`${p}.rect: 0~100 사이의 숫자(%)여야 하고 w, h는 0보다 커야 합니다`);
    } else if (r.x + r.w > 100 || r.y + r.h > 100) {
      errors.push(`${p}.rect: 사진 밖으로 나갑니다 (x + w, y + h ≤ 100)`);
    }
  });
}

const LEVEL_KEYS = ['label', 'hints', 'strongHints', 'strongHintCost', 'closeups', 'closeupSpots'];

/**
 * 난이도 (TECH_SPEC 9): easy·normal·hard 세 개 모두 있어야 한다. 각각 label과 바꿀 값만 적는다.
 * 바꾼 결과(levelScenario)도 위쪽과 같은 규칙으로 검사한다.
 */
function checkDifficulties(s, errors) {
  const d = s.difficulties;
  if (!isObject(d)) {
    errors.push('difficulties: easy, normal, hard가 있는 객체여야 합니다');
    return;
  }
  for (const key of Object.keys(d)) if (!DIFFICULTIES.includes(key)) errors.push(`difficulties.${key}: 알 수 없는 난이도입니다`);
  const closeupIds = new Set(Array.isArray(s.closeups) ? s.closeups.map((c) => c?.id) : []);
  for (const id of DIFFICULTIES) {
    const p = `difficulties.${id}`;
    const level = d[id];
    if (!isObject(level)) {
      errors.push(`${p}: 객체여야 합니다`);
      continue;
    }
    for (const key of Object.keys(level)) if (!LEVEL_KEYS.includes(key)) errors.push(`${p}.${key}: 알 수 없는 항목입니다`);
    if (!isText(level.label)) errors.push(`${p}.label: 비어 있지 않은 문자열이어야 합니다`);
    if (level.closeupSpots !== undefined && typeof level.closeupSpots !== 'boolean') {
      errors.push(`${p}.closeupSpots: true/false여야 합니다`);
    }
    if (level.closeups !== undefined) {
      if (!Array.isArray(level.closeups)) errors.push(`${p}.closeups: 근접 사진 id 배열이어야 합니다`);
      else {
        const seen = new Set();
        level.closeups.forEach((cid, i) => {
          if (typeof cid !== 'string' || !closeupIds.has(cid)) errors.push(`${p}.closeups[${i}]: closeups에 없는 id입니다`);
          else if (seen.has(cid)) errors.push(`${p}.closeups[${i}]: "${cid}"가 중복됩니다`);
          else seen.add(cid);
        });
      }
    }
    const resolved = levelScenario(s, id);
    const sub = [];
    if (level.hints !== undefined) checkHints(resolved.hints, s.maxTurns, sub);
    if (level.strongHints !== undefined || level.strongHintCost !== undefined) {
      checkStrongHints(resolved.strongHints, resolved.strongHintCost, s.maxTurns, sub);
    }
    sub.forEach((e) => errors.push(`${p}.${e}`));
  }
}

function checkFinal(final, errors) {
  if (!isObject(final)) {
    errors.push('final: 객체여야 합니다');
    return;
  }
  for (const key of FINAL_ITEMS) {
    const cond = final[key];
    const p = `final.${key}`;
    if (!isObject(cond)) errors.push(`${p}: 객체여야 합니다`);
    else if (cond.type === 'any') checkKeywords(cond.keywords, `${p}.keywords`, errors);
    else if (cond.type === 'allGroups') checkGroups(cond.groups, `${p}.groups`, errors);
    else errors.push(`${p}.type: any 또는 allGroups여야 합니다`);
  }
}

/** 최종 추리 질문 문장: 항목 5개 모두 */
function checkFinalQuestions(q, errors) {
  if (!isObject(q)) {
    errors.push('finalQuestions: 최종 추리 질문 5개가 있는 객체여야 합니다');
    return;
  }
  for (const key of Object.keys(q)) if (!FINAL_ITEMS.includes(key)) errors.push(`finalQuestions.${key}: 알 수 없는 항목입니다`);
  for (const key of FINAL_ITEMS) if (!isText(q[key])) errors.push(`finalQuestions.${key}: 비어 있지 않은 문자열이어야 합니다`);
}

function checkNamedList(list, path, errors, { allowEmpty }) {
  if (!Array.isArray(list) || (!allowEmpty && list.length === 0)) {
    errors.push(`${path}: ${allowEmpty ? '' : '항목이 1개 이상 있는 '}배열이어야 합니다`);
    return;
  }
  list.forEach((item, i) => {
    if (!isObject(item) || !isText(item.name) || !isText(item.explanation)) {
      errors.push(`${path}[${i}]: name과 explanation이 비어 있지 않은 문자열이어야 합니다`);
    }
  });
}

/**
 * 펼친 시나리오(엔진 형식) 하나의 형식을 검사한다. 변형 풀(variants)은 compileScenario가 따로 검사한다.
 * @param {unknown} s
 * @returns {string[]} 오류 목록. 비어 있으면 통과.
 */
export function validateScenario(s) {
  const errors = [];
  if (!isObject(s)) return ['시나리오는 JSON 객체여야 합니다'];

  for (const key of Object.keys(s)) {
    if (!TOP_KEYS.includes(key)) errors.push(`${key}: 알 수 없는 항목입니다`);
  }
  if (typeof s.id !== 'string' || !ID_PATTERN.test(s.id)) {
    errors.push('id: 영문 소문자·숫자·하이픈만 쓴 문자열이어야 합니다');
  }
  for (const key of ['title', 'intro', 'sceneText', 'truth']) {
    if (!isText(s[key])) errors.push(`${key}: 비어 있지 않은 문자열이어야 합니다`);
  }
  if (typeof s.image !== 'string' || !IMAGE_PATTERN.test(s.image)) {
    errors.push('image: assets/scenarios/<이름>.svg 형식의 경로여야 합니다');
  }
  if (s.detail !== undefined && typeof s.detail !== 'boolean') errors.push('detail: true/false여야 합니다 (글자를 그린 그림이 있으면 true)');
  // DB games.turn 상한(50)과 맞춘다
  if (!isInt(s.maxTurns, 1, MAX_TURNS_LIMIT)) errors.push(`maxTurns: 1~${MAX_TURNS_LIMIT} 사이의 정수여야 합니다`);

  checkOptions(s.options, errors);
  checkAnswerRules(s.answerRules, errors);
  checkHints(s.hints, s.maxTurns, errors);
  checkStrongHints(s.strongHints, s.strongHintCost, s.maxTurns, errors);
  checkCharacter(s.character, errors);
  checkCloseups(s.closeups, errors);
  checkDifficulties(s, errors);
  checkFinal(s.final, errors);
  checkFinalQuestions(s.finalQuestions, errors);
  checkNamedList(s.clues, 'clues', errors, { allowEmpty: false });
  checkNamedList(s.decoys, 'decoys', errors, { allowEmpty: true });
  return errors;
}

const DEFAULT_OPTIONS = { hintPenalty: { enabled: false, points: 0 }, timeLimit: { enabled: false, seconds: 0 } };
const DEFAULT_CHARACTER = { name: '진행자 하린', image: 'assets/characters/host-harin.png' };

/**
 * 사건 파일 → 엔진 형식. variants에 펼친 변형을 모두 담고, 위쪽 값은 첫 변형과 같다.
 * - 위쪽에 answerRules가 있으면 그것이 첫 변형 'base' (WU-15까지의 파일 형식)
 * - variants에는 간단 양식으로 적는다 (docs/guide-add-case.md)
 * @returns {{ scenario: object|null, errors: string[] }}
 */
export function compileScenario(data) {
  if (!isObject(data)) return { scenario: null, errors: ['시나리오는 JSON 객체여야 합니다'] };
  const errors = [];
  for (const key of Object.keys(data)) if (!TOP_KEYS.includes(key)) errors.push(`${key}: 알 수 없는 항목입니다`);
  if (!isText(data.summary)) errors.push('summary: 사건 카드에 쓸 한 줄 요약이 있어야 합니다');
  errors.push(...checkCrime(data.crime));
  if (data.crime !== undefined && data.answerRules !== undefined) errors.push('crime: 위쪽에 answerRules가 있는 옛 형식에는 쓸 수 없습니다');
  if (data.variants !== undefined && !Array.isArray(data.variants)) errors.push('variants: 배열이어야 합니다');
  const shared = { options: DEFAULT_OPTIONS, character: DEFAULT_CHARACTER, maxTurns: 20, ...data };
  if (!Array.isArray(shared.closeups)) errors.push('closeups: 배열이어야 합니다 (없으면 [])');
  if (errors.length) return { scenario: null, errors };

  const variants = [];
  if (data.answerRules !== undefined) {
    const { variants: _v, people: _p, ...base } = shared;
    errors.push(...validateScenario(base));
    variants.push({ ...base, variantId: BASE_VARIANT });
  } else {
    for (const key of CONTENT_KEYS) if (data[key] !== undefined) errors.push(`${key}: answerRules 없이 위쪽에 둘 수 없습니다 (variants 안에 적으세요)`);
  }

  const compact = [];
  const seen = new Set(variants.map((v) => v.variantId));
  (data.variants ?? []).forEach((raw, i) => {
    const p = `variants[${i}]${raw?.id ? `(${raw.id})` : ''}`;
    const shape = isObject(raw) ? checkCompactShape(shared, raw) : ['객체여야 합니다'];
    if (shape.length === 0 && seen.has(raw.id)) shape.push(`id "${raw.id}"가 중복됩니다`);
    if (shape.length > 0) {
      errors.push(...shape.map((x) => `${p}.${x}`));
      return;
    }
    seen.add(raw.id);
    const compiled = compileVariant(shared, raw);
    const { variantId: _id, ...flat } = compiled;
    errors.push(...validateScenario(flat).map((x) => `${p}.${x}`));
    variants.push(compiled);
    compact.push({ raw, compiled });
  });
  if (variants.length === 0) errors.push('variants: 변형이 1개 이상 있어야 합니다');
  if (errors.length === 0) errors.push(...checkVariantLogic(shared, compact));
  if (errors.length) return { scenario: null, errors };
  return { scenario: { ...variants[0], summary: data.summary, variants }, errors };
}

function deepFreeze(obj) {
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object') deepFreeze(v);
  }
  return Object.freeze(obj);
}

/**
 * 파일 하나를 읽고 검사한다. 파일 이름(확장자 제외)과 id가 같아야 한다.
 * @param {string} filePath
 * @returns {object} 고정(freeze)된 시나리오 객체
 * @throws {ScenarioError}
 */
export function loadScenarioFile(filePath) {
  const source = basename(filePath);
  let data;
  try {
    data = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new ScenarioError(source, [`JSON을 읽을 수 없습니다: ${err.message}`]);
  }
  const { scenario, errors } = compileScenario(data);
  const expectedId = source.replace(/\.json$/i, '');
  if (errors.length === 0 && data.id !== expectedId) {
    errors.push(`id: 파일 이름과 같아야 합니다 (기대 "${expectedId}", 실제 "${data.id}")`);
  }
  if (errors.length > 0) throw new ScenarioError(source, errors);
  return deepFreeze(scenario);
}

/**
 * 폴더의 모든 *.json 시나리오를 읽는다. 하나라도 틀리면 오류를 던진다.
 * @param {string} [dir]
 * @returns {Map<string, object>} id → 시나리오
 * @throws {ScenarioError}
 */
export function loadAllScenarios(dir = SCENARIO_DIR) {
  const files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.json')).sort();
  if (files.length === 0) throw new ScenarioError(dir, ['시나리오 파일이 하나도 없습니다']);
  const map = new Map();
  for (const file of files) {
    const scenario = loadScenarioFile(join(dir, file));
    if (map.has(scenario.id)) throw new ScenarioError(file, [`id "${scenario.id}"가 중복됩니다`]);
    map.set(scenario.id, scenario);
  }
  return map;
}
