// 프론트엔드 설정 — 공개 값만 둔다 (비밀 키 금지).
// 배포 때는 Render 빌드 명령이 환경 변수로 이 파일을 만든다 (TECH_SPEC 11장).
export const CONFIG = Object.freeze({
  SUPABASE_URL: '',              // WU-07에서 채움 (공개)
  SUPABASE_PUBLISHABLE_KEY: '',  // WU-07에서 채움 (공개 키, anon)
  API_BASE_URL: 'http://localhost:3000',
});

// 목업 모드: 주소에 ?mock=1 을 붙이면 켜지고, ?mock=0 이면 꺼진다.
// 페이지를 옮겨 다녀도 유지되도록 sessionStorage에 기억한다.
const MOCK_FLAG = 'mockMode';

function readMockMode() {
  const param = new URLSearchParams(location.search).get('mock');
  if (param === '1') sessionStorage.setItem(MOCK_FLAG, '1');
  if (param === '0') sessionStorage.removeItem(MOCK_FLAG);
  return sessionStorage.getItem(MOCK_FLAG) === '1';
}

export const USE_MOCK = readMockMode();
