// 시나리오 로더 테스트 — 실제 시나리오가 통과하고, 형식이 틀린 파일은 거부되는지 본다.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ScenarioError,
  validateScenario,
  loadScenarioFile,
  loadAllScenarios,
} from '../src/scenarios.js';
import { hintsToReveal } from '../src/engine/hints.js';

// 엔진 형식 견본: WU-21 전의 카페 사건 파일. 게임에는 쓰지 않는다
const CAFE_PATH = fileURLToPath(new URL('./fixtures/cafe-after-hours.json', import.meta.url));
/** 첫 변형(엔진 형식)만. 변형 풀(variants) 검사는 variants.test.js */
const base = () => {
  const { variants: _v, people: _p, ...s } = JSON.parse(readFileSync(CAFE_PATH, 'utf8'));
  return s;
};

let tmp;
before(() => { tmp = mkdtempSync(join(tmpdir(), 'scenario-test-')); });
after(() => rmSync(tmp, { recursive: true, force: true }));

function writeScenario(dirName, fileName, content) {
  const dir = join(tmp, dirName);
  mkdirSync(dir, { recursive: true });
  const text = typeof content === 'string' ? content : JSON.stringify(content);
  writeFileSync(join(dir, fileName), text, 'utf8');
  return dir;
}

describe('엔진 형식 견본 cafe-after-hours', () => {
  test('형식 검사 통과', () => assert.deepEqual(validateScenario(base()), []));

  test('loadAllScenarios가 id로 찾아 준다', () => {
    const map = loadAllScenarios();
    assert.ok(map.has('cafe-after-hours'));
    const s = map.get('cafe-after-hours');
    assert.equal(s.title, '마감 후 카페');
    assert.equal(s.image, 'assets/scenarios/cafe-after-hours.png');
    assert.equal(s.maxTurns, 20);
  });

  test('읽은 시나리오는 고칠 수 없다(freeze)', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.ok(Object.isFrozen(s));
    assert.ok(Object.isFrozen(s.answerRules.yes));
  });

  test('힌트 4개가 5·10·14·17턴에 열린다', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.equal(s.hints.length, 4);
    assert.deepEqual(hintsToReveal(s, 4), []);
    assert.deepEqual(hintsToReveal(s, 5), [1]);
    assert.deepEqual(hintsToReveal(s, 9), [1]);
    assert.deepEqual(hintsToReveal(s, 10), [1, 2]);
    assert.deepEqual(hintsToReveal(s, 13), [1, 2]);
    assert.deepEqual(hintsToReveal(s, 14), [1, 2, 3]);
    assert.deepEqual(hintsToReveal(s, 16), [1, 2, 3]);
    assert.deepEqual(hintsToReveal(s, 17), [1, 2, 3, 4]);
    assert.deepEqual(hintsToReveal(s, 20), [1, 2, 3, 4]);
  });

  test('강한 힌트 2개, 1개당 질문 2번', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.deepEqual(s.strongHints.map((h) => h.no), [1, 2]);
    assert.equal(s.strongHintCost, 2);
  });

  test('캐릭터는 진행자 하린, 이미지 경로', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.deepEqual({ ...s.character }, { name: '진행자 하린', image: 'assets/characters/host-harin.png' });
  });

  test('근접 사진 7곳 (단서·미끼), 사진 안의 위치, 단서/미끼 구분 정보 없음', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.deepEqual(s.closeups.map((c) => c.id), ['receipt', 'memo', 'cups', 'cctv', 'tamper-holder', 'beans', 'menu']);
    for (const c of s.closeups) {
      assert.deepEqual(Object.keys(c).sort(), ['id', 'image', 'label', 'rect']);
      assert.equal(c.image, `assets/scenarios/closeups/${c.id}.svg`);
      assert.ok(c.rect.x + c.rect.w <= 100 && c.rect.y + c.rect.h <= 100);
    }
  });

  test('확장 옵션은 꺼져 있다', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.equal(s.options.hintPenalty.enabled, false);
    assert.equal(s.options.timeLimit.enabled, false);
  });

  test('단서 7개, 미끼 3개', () => {
    const s = loadScenarioFile(CAFE_PATH);
    assert.equal(s.clues.length, 7);
    assert.equal(s.decoys.length, 3);
  });
});

describe('형식이 틀린 시나리오는 거부한다', () => {
  const broken = [
    ['객체가 아님', () => []],
    ['id 없음', (s) => { delete s.id; }],
    ['id에 대문자·공백', (s) => { s.id = 'Cafe After'; }],
    ['title 빈 문자열', (s) => { s.title = '  '; }],
    ['intro 없음', (s) => { delete s.intro; }],
    ['sceneText 없음', (s) => { delete s.sceneText; }],
    ['truth 숫자', (s) => { s.truth = 3; }],
    ['image가 폴더 밖을 가리킴', (s) => { s.image = '../secret.svg'; }],
    ['image가 외부 주소', (s) => { s.image = 'https://example.com/a.svg'; }],
    ['maxTurns 0', (s) => { s.maxTurns = 0; }],
    ['maxTurns 문자열', (s) => { s.maxTurns = '10'; }],
    ['maxTurns가 DB 상한 50 초과', (s) => { s.maxTurns = 51; }],
    ['options 없음', (s) => { delete s.options; }],
    ['options.hintPenalty.enabled 문자열', (s) => { s.options.hintPenalty.enabled = 'no'; }],
    ['answerRules 없음', (s) => { delete s.answerRules; }],
    ['answerRules.yes 비어 있음', (s) => { s.answerRules.yes = []; }],
    ['answerRules.no가 문자열', (s) => { s.answerRules.no = '사고'; }],
    ['키워드가 문장부호뿐', (s) => { s.answerRules.partial.push('?!'); }],
    ['조합 규칙 answer가 잘못됨', (s) => { s.answerRules.combos[0].answer = 'maybe'; }],
    ['조합 규칙 all이 비어 있음', (s) => { s.answerRules.combos[0].all = []; }],
    ['조합 규칙 그룹이 비어 있음', (s) => { s.answerRules.combos[0].all = [[], ['a']]; }],
    ['hints 비어 있음', (s) => { s.hints = []; }],
    ['힌트 번호 중복', (s) => { s.hints[1].no = 1; }],
    ['힌트 afterTurn이 maxTurns보다 큼', (s) => { s.hints[0].afterTurn = 21; }],
    ['힌트 text 없음', (s) => { delete s.hints[0].text; }],
    ['strongHints 없음', (s) => { delete s.strongHints; }],
    ['strongHints가 객체', (s) => { s.strongHints = { no: 1 }; }],
    ['강한 힌트 번호 중복', (s) => { s.strongHints[1].no = 1; }],
    ['강한 힌트 text 빈 문자열', (s) => { s.strongHints[0].text = ' '; }],
    ['강한 힌트에 알 수 없는 항목', (s) => { s.strongHints[0].answer = '서지안'; }],
    ['strongHintCost 없음', (s) => { delete s.strongHintCost; }],
    ['strongHintCost 0', (s) => { s.strongHintCost = 0; }],
    ['strongHintCost가 maxTurns보다 큼', (s) => { s.strongHintCost = 21; }],
    ['character 없음', (s) => { delete s.character; }],
    ['character.name 없음', (s) => { delete s.character.name; }],
    ['character.image가 폴더 밖', (s) => { s.character.image = '../secret.png'; }],
    ['character.image가 외부 주소', (s) => { s.character.image = 'https://example.com/a.png'; }],
    ['closeups 없음', (s) => { delete s.closeups; }],
    ['근접 사진 id 중복', (s) => { s.closeups[1].id = s.closeups[0].id; }],
    ['근접 사진 label 없음', (s) => { delete s.closeups[0].label; }],
    ['근접 사진 image가 다른 폴더', (s) => { s.closeups[0].image = 'assets/scenarios/receipt.svg'; }],
    ['근접 사진 rect가 사진 밖', (s) => { s.closeups[0].rect.x = 98; }],
    ['근접 사진 rect 음수', (s) => { s.closeups[0].rect.y = -1; }],
    ['근접 사진 rect 너비 0', (s) => { s.closeups[0].rect.w = 0; }],
    ['근접 사진 rect 숫자가 문자열', (s) => { s.closeups[0].rect.h = '5'; }],
    ['근접 사진에 단서/미끼 구분 항목', (s) => { s.closeups[0].kind = 'clue'; }],
    ['final.method 없음', (s) => { delete s.final.method; }],
    ['final 조건 type 잘못됨', (s) => { s.final.culprit.type = 'some'; }],
    ['final any 키워드 비어 있음', (s) => { s.final.contradiction.keywords = []; }],
    ['final allGroups 그룹 비어 있음', (s) => { s.final.method = { type: 'allGroups', groups: [['탬퍼'], []] }; }],
    ['final.motive 없음', (s) => { delete s.final.motive; }],
    ['finalQuestions 없음', (s) => { delete s.finalQuestions; }],
    ['finalQuestions 한 개 비어 있음', (s) => { s.finalQuestions.cover = ' '; }],
    ['clues 비어 있음', (s) => { s.clues = []; }],
    ['decoy에 explanation 없음', (s) => { delete s.decoys[0].explanation; }],
    ['알 수 없는 최상위 항목', (s) => { s.answer = '서지안'; }],
  ];

  for (const [name, mutate] of broken) {
    test(name, () => {
      let s = base();
      const replaced = mutate(s);
      if (replaced !== undefined) s = replaced;
      assert.ok(validateScenario(s).length > 0, `${name}: 오류가 나와야 함`);
    });
  }

  test('JSON 문법 오류 파일 → ScenarioError', () => {
    const dir = writeScenario('bad-json', 'cafe-after-hours.json', '{ "id": "cafe-after-hours", ');
    assert.throws(() => loadScenarioFile(join(dir, 'cafe-after-hours.json')), ScenarioError);
  });

  test('파일 이름과 id가 다르면 거부', () => {
    const dir = writeScenario('id-mismatch', 'other-name.json', base());
    assert.throws(() => loadScenarioFile(join(dir, 'other-name.json')), /파일 이름과 같아야/);
  });

  test('폴더에 틀린 파일이 하나라도 있으면 loadAllScenarios 전체 거부', () => {
    const s = base();
    s.id = 'broken-one';
    delete s.final;
    const dir = writeScenario('mixed', 'cafe-after-hours.json', base());
    writeScenario('mixed', 'broken-one.json', s);
    assert.throws(() => loadAllScenarios(dir), (err) => err instanceof ScenarioError && err.source === 'broken-one.json');
  });

  test('시나리오 파일이 없는 폴더 → 거부', () => {
    const dir = join(tmp, 'empty');
    mkdirSync(dir, { recursive: true });
    assert.throws(() => loadAllScenarios(dir), ScenarioError);
  });

  test('올바른 파일만 있는 임시 폴더는 통과', () => {
    const dir = writeScenario('ok', 'cafe-after-hours.json', base());
    assert.deepEqual([...loadAllScenarios(dir).keys()], ['cafe-after-hours']);
  });
});
