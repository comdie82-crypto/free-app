// 환경 변수 읽기·검사 (TECH_SPEC 11장).
// 로컬에서는 back/.env(git 제외)를 읽고, Render에서는 서비스 환경 변수를 쓴다.
// 비밀 값은 이 모듈 밖으로 로그·응답에 내보내지 않는다.

import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENV_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '.env');

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ supabaseUrl: string, supabaseSecretKey: string, allowedOrigins: string[], port: number }}
 * @throws {ConfigError} 값이 없거나 형식이 틀리면 (값 자체는 메시지에 넣지 않는다)
 */
export function readConfig(env = process.env) {
  const missing = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'ALLOWED_ORIGINS'].filter(
    (name) => !env[name] || !env[name].trim(),
  );
  if (missing.length > 0) throw new ConfigError(`환경 변수가 없습니다: ${missing.join(', ')}`);

  const supabaseUrl = env.SUPABASE_URL.trim();
  if (!/^https?:\/\/[^\s/]+/.test(supabaseUrl)) throw new ConfigError('SUPABASE_URL 형식이 올바르지 않습니다');

  const allowedOrigins = env.ALLOWED_ORIGINS.split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (allowedOrigins.length === 0 || allowedOrigins.some((o) => o === '*' || !/^https?:\/\/[^\s/]+$/.test(o))) {
    throw new ConfigError('ALLOWED_ORIGINS는 쉼표로 구분한 http(s) 주소여야 합니다 (* 금지)');
  }

  const port = env.PORT && env.PORT.trim() ? Number(env.PORT) : 3000;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new ConfigError('PORT 형식이 올바르지 않습니다');

  return { supabaseUrl, supabaseSecretKey: env.SUPABASE_SECRET_KEY.trim(), allowedOrigins, port };
}

/** back/.env가 있으면 process.env에 읽어 들인다 (이미 있는 값은 덮어쓰지 않음). */
export function loadEnvFile(path = ENV_FILE) {
  if (existsSync(path)) process.loadEnvFile(path);
}
