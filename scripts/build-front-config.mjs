// Render Static Site 빌드 명령 (TECH_SPEC 11장): 환경 변수로 front/js/config.js의 공개 값 3개를 바꾼다.
// 실행: node scripts/build-front-config.mjs  (Render에서는 rootDir=front, `node ../scripts/build-front-config.mjs`)
// 필요한 환경 변수: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, API_BASE_URL — 모두 공개 값.
// 비밀 키(sb_secret_…)가 들어오면 빌드를 멈춘다. 값은 로그에 찍지 않는다.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'front', 'js', 'config.js');

function fail(message) {
  console.error(`front 설정 생성 실패: ${message}`);
  process.exit(1);
}

const values = {};
for (const name of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'API_BASE_URL']) {
  const value = (process.env[name] || '').trim();
  if (!value) fail(`환경 변수가 없습니다: ${name}`);
  values[name] = value;
}

for (const name of ['SUPABASE_URL', 'API_BASE_URL']) {
  values[name] = values[name].replace(/\/+$/, '');
  if (!/^https:\/\/[^\s/'"]+$/.test(values[name])) fail(`${name}는 https:// 주소여야 합니다 (경로 없이)`);
}

const key = values.SUPABASE_PUBLISHABLE_KEY;
if (/sb_secret_|service_role/i.test(key)) fail('SUPABASE_PUBLISHABLE_KEY에 비밀 키가 들어 있습니다');
if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) fail('SUPABASE_PUBLISHABLE_KEY는 sb_publishable_ 공개 키여야 합니다');

let source = readFileSync(CONFIG_FILE, 'utf8');
for (const [name, value] of Object.entries(values)) {
  const pattern = new RegExp(`(^\\s*${name}:\\s*)'[^']*'`, 'm');
  if (!pattern.test(source)) fail(`config.js에서 ${name} 줄을 찾지 못했습니다`);
  source = source.replace(pattern, (_m, prefix) => `${prefix}'${value}'`);
}

writeFileSync(CONFIG_FILE, source);
console.log('front/js/config.js에 배포용 공개 값 3개를 넣었습니다 (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, API_BASE_URL).');
