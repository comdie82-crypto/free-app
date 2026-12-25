// WU-21: 사람이 자기 말로 짧게 쓴 최종 추리가 완벽 해결로 판정되는지 본다 (모범 답안은 variants.test.js가 본다).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { loadAllScenarios } from '../src/scenarios.js';
import { judgeFinal } from '../src/engine/judgeFinal.js';

// [범인, 동기, 방법, 은폐, 단서]
const ANSWERS = {
  'cafe-after-hours': {
    base: ['서지안', '같이 차린 가게를 몰래 팔아서', '탬퍼로 때림', '바닥에 물을 뿌림', '계피 커피 잔'],
    b: ['직원 이준호', '자기 이름으로 몰래 빚을 져서', '밀어서 머리를 부딪힘', '표지판을 옮겨 놓음', '젖은 우산'],
    c: ['배성찬', '밀린 원두값을 안 갚아서', '원두 자루로 내리침', '준호가 쏟은 것처럼 쪽지를 씀', '가짜 쪽지'],
  },
  'museum-after-close': {
    base: ['강도현', '그림을 가짜로 바꾼 걸 들켜서', '계단에서 밀었다', '불을 껐다', '물감 묻은 장갑'],
    b: ['관장', '그림을 원래 주인에게 돌려주려 해서', '조각상 팔로 때렸다', '계단 아래로 옮겼다', '장갑에 묻은 돌가루'],
    c: ['경비원', '지하 창고에 몰래 살던 걸 들켜서', '손전등으로 때렸다', '손전등을 옆에 놓아 떨어진 것처럼 했다', '손전등 번호가 다르다'],
  },
  'night-train': {
    base: ['동생', '형 대신 감옥에 갔는데 약속을 안 지켜서', '쿠션으로 얼굴을 눌렀다', '약통을 엎었다', '최명수 이름이 있는 단추'],
    b: ['비서 유다인', '위험한 난로를 못 팔게 하려고', '커튼 끈으로 목을 졸랐다', '깨우지 말라는 표를 걸었다', '봉투를 묶은 끈'],
    c: ['승무원', '공장에서 죽은 형의 복수', '비상 망치로 때렸다', '모자를 씌웠다', '은하 23호 단추'],
  },
  'night-laundry': {
    a: ['문태겸', '분점 낼 돈을 다 써 버려서', '계단에서 밀었다', '손전등 건전지를 뺐다', '단추가 뜯긴 옷'],
    b: ['하동욱', '빌려준 돈을 안 갚고 떠나려 해서', '낚시 추로 머리를 때렸다', '여행 가방을 숨겼다', '무거운 낚시 조끼'],
  },
  'small-post-office': {
    a: ['권도윤', '퇴직금을 안 줘서', '카메라로 때렸다', '선반에서 상자가 떨어진 것처럼 쏟아 놓았다', '깨진 카메라 소포'],
    b: ['마진철', '유명해진 사진 필름을 없애려 해서', '밀어서 선반에 부딪혔다', '상자를 쏟아 놓았다', '책이라고 속인 소포'],
  },
  'old-bookshop': {
    c: ['은별의 엄마', '은별이가 남의 아이인 게 알려질까 봐', '장부에 독을 묻혀 놓았다', '사다리를 눕혀 놓았다', '사다리에 묻은 노란 가루'],
  },
  'corner-store': {
    a: ['친구 박상도', '당첨된 복권을 혼자 가지려고 해서', '얼음으로 머리를 때림', '계단에 물을 뿌려 얼림', '얼음에 붙은 생선 가게 장갑'],
    b: ['3층 미란', '딸이 난간에서 다쳐서', '자전거 브레이크를 고장 냄', '고장 쪽지를 붙여 놓음', '3층 손님 영수증'],
  },
  'hotel-lobby': {
    a: ['비서 방시우', '자기를 버린 아버지라서', '지팡이로 때렸다', '외투를 입고 나가서 혼자 나간 것처럼 했다', '홍기표 이름이 있는 외투'],
    b: ['엄태섭', '포도밭을 주차장으로 만들려고 해서', '계단에서 밀었다', '모래를 쓸어 버렸다', '붉은 장갑'],
  },
};

// 같은 정답을 사람마다 다르게 쓴 말. 한 변형에 여러 개를 적는다
const MORE = {
  'last-encore a': [
    ['제자 임하루', '자기가 연주한 음반인데 이름을 안 넣어 줘서', '초콜릿 줄을 바꿔서 땅콩을 먹였다', '깨우지 말라고 써 붙였다', '초콜릿 위아래가 바뀐 것'],
    ['임하루', '대신 피아노를 쳐 준 걸 비밀로 하려고 해서', '땅콩 알레르기로 죽게 했다', '주사기를 숨겼다', '임하루 주머니의 주사'],
  ],
  'last-encore b': [
    ['조율사', '딸이 연습 때문에 손을 다쳐서', '피아노 줄로 목을 졸랐다', '자는 것처럼 엎드려 놓았다', '피아노 줄 하나가 없어진 것'],
    ['수아 아빠', '딸의 복수', '줄로 목 조름', '옷깃을 올려서 목 자국을 가렸다', '스카프 자국'],
  ],
  'last-subway a': [
    ['전산 담당', '일자리를 잃게 돼서', '서버실에 가둬 숨을 못 쉬게 했다', '시체를 책상으로 옮겼다', '공기 마스크'],
    ['오현석', '회사에서 잘리게 돼서', '가스로 질식시켰다', '수레에 실어 자리로 옮겨 놓음', '배성우의 사원증'],
  ],
  'last-subway b': [
    ['남기태 부장', '이사 승진을 빼앗겨서', '우산으로 머리를 때렸다', '가방과 외투를 숨겼다', '회사 우산'],
    ['영업부장', '자기 대신 배성우가 이사가 돼서', '우산 손잡이로 침', '퇴근 안 한 것처럼 꾸몄다', '버려진 이사 명함'],
  ],
  'old-bookshop a': [
    ['점원', '할머니 시집을 안 돌려줘서', '수화기로 머리를 때렸다', '사다리에서 떨어진 것처럼 책을 흩어 놓았다', '시집에 쓴 할머니 글씨'],
    ['한소리', '할머니 책을 싸게 사서 비싸게 팔려고 해서', '전화기로 때림', '사다리를 넘어뜨려 놓음', '아래 칸 책만 떨어져 있는 것'],
  ],
  'old-bookshop b': [
    ['조카', '건물을 상속받으려고', '사다리에 왁스를 발랐다', '손님인 척 책을 주문했다', '전화번호가 같다'],
    ['윤가람', '빚 때문에 책방을 팔려고', '발판을 미끄럽게 했다', '가짜 주문을 넣었다', '주문서의 연락처'],
  ],
  'rooftop-greenhouse a': [
    ['투자자', '난초를 혼자 갖고 싶어서', '전기로 감전시켰다', '선반을 쓰러뜨렸다', '전선 자른 가위'],
    ['구본석', '난초가 많아지면 값이 떨어지니까', '물을 뿌려서 감전', '선반에 깔린 것처럼 했다', '뜯어 간 모종'],
  ],
  'rooftop-greenhouse b': [
    ['조수', '자기가 키운 식물을 버리려고 해서', '화분으로 머리를 때렸다', '선반을 눕혀 놓았다', '옮겨진 화분'],
    ['백다온', '5년 키운 꽃을 버린다고 해서', '화분으로 침', '선반에 깔린 것처럼 꾸몄다', '2번 화분만 멀쩡한 것'],
  ],
  // 이름 대신 관계로 부른 범인
  'night-train c': [['박태진의 동생', '형의 복수', '망치로 때렸다', '모자를 씌웠다', '제복 단추']],
  'hotel-lobby a': [['홍기표의 아들', '자기를 버려서', '지팡이로 때렸다', '외투를 입고 나갔다', '홍기표의 외투']],
  'corner-store b': [['다친 아이의 엄마', '난간을 안 고쳐 줘서', '브레이크 줄을 잘랐다', '고장 쪽지를 붙였다', '물티슈 영수증']],
};

const all = loadAllScenarios();
for (const [id, table] of Object.entries(ANSWERS)) {
  describe(id, () => {
    for (const [variantId, [culprit, motive, method, cover, contradiction]] of Object.entries(table)) {
      const s = all.get(id).variants.find((v) => v.variantId === variantId);
      const answer = { culprit, motive, method, cover, contradiction };
      test(`${variantId}: 자기 말로 쓴 정답 → 완벽 해결`, () => {
        const r = judgeFinal(s, answer);
        assert.equal(r.verdict, 'perfect', JSON.stringify(r.items));
      });
      test(`${variantId}: 범인을 틀리면 완벽 해결이 아님, 빈 답은 미제`, () => {
        assert.notEqual(judgeFinal(s, { ...answer, culprit: '모르겠다' }).verdict, 'perfect');
        assert.equal(judgeFinal(s, {}).verdict, 'unsolved');
      });
    }
  });
}

describe('같은 정답을 다른 말로 써도 완벽 해결', () => {
  for (const [key, list] of Object.entries(MORE)) {
    const [id, variantId] = key.split(' ');
    const s = all.get(id).variants.find((v) => v.variantId === variantId);
    list.forEach(([culprit, motive, method, cover, contradiction], i) => test(`${key} ${i + 1}`, () => {
      const r = judgeFinal(s, { culprit, motive, method, cover, contradiction });
      assert.equal(r.verdict, 'perfect', JSON.stringify(r.items));
    }));
  }
  test('모든 변형에 자기 말로 쓴 정답이 있다', () => {
    const missing = [...all.values()].flatMap((s) => s.variants.map((v) => [s.id, v.variantId])).filter(([id, v]) => !ANSWERS[id]?.[v] && !MORE[`${id} ${v}`]);
    assert.deepEqual(missing, []);
  });
});
