// 그림을 만들 때만 쓰는 창 없는 브라우저 (Edge나 Chrome을 DevTools 프로토콜로 다룬다. 따로 설치할 것 없음).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EXES = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

export async function openBrowser() {
  const exe = EXES.find(existsSync);
  if (!exe) throw new Error('Edge나 Chrome이 필요합니다');
  const dir = mkdtempSync(join(tmpdir(), 'scene-paint-'));
  const child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--window-size=1500,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await wait(200);
  await wait(200);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path.trim()}`);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let no = 0; const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data); const w = waiting.get(m.id); if (!w) return;
    waiting.delete(m.id); if (m.error) w[1](new Error(m.error.message)); else w[0](m.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => { const id = ++no; waiting.set(id, [ok, fail]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  return {
    async page() {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const run = async (expression) => {
        const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      };
      return { run, call: (fn, ...args) => run(`${fn}(${args.map((a) => JSON.stringify(a)).join(',')})`), shot: async (width, height) => {
        await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
        return Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }, sessionId)).data, 'base64');
      } };
    },
    close() { send('Browser.close').catch(() => {}); setTimeout(() => { spawn('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); try { rmSync(dir, { recursive: true, force: true }); } catch { /* 임시 폴더 */ } process.exit(process.exitCode || 0); }, 800); },
  };
}
