// node shoot.mjs <baseUrl> <outDir> <w>x<h> [--dark] [--auth] path1 path2 ...
// Minimal CDP driver: optional fake token in localStorage, then a full-page PNG per path.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [base, outDir, size, ...rest] = process.argv.slice(2);
const dark = rest.includes('--dark');
const auth = rest.includes('--auth');
const paths = rest.filter((a) => !a.startsWith('--'));
const [w, h] = size.split('x').map(Number);
mkdirSync(outDir, { recursive: true });

const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') logs.push('EXC ' + msg.params.exceptionDetails.exception?.description);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') logs.push('ERR ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
if (dark) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
await send('Page.navigate', { url: base + '/login' }); await sleep(2500);
await send('Runtime.evaluate', { expression: auth ? "localStorage.setItem('el_access_token','mock')" : "localStorage.clear()" });

for (const p of paths) {
  await send('Page.navigate', { url: base + p }); await sleep(3500);
  const { result } = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true });
  const fullH = Math.min(result.result.value, 6000);
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: fullH, scale: 1 } });
  const name = (p.replace(/\W+/g, '_').replace(/^_|_$/g, '') || 'home') + `-${w}${dark ? '-dark' : ''}.png`;
  writeFileSync(join(outDir, name), Buffer.from(shot.result.data, 'base64'));
  console.log(name, 'height', fullH);
}
if (logs.length) console.log('console:', [...new Set(logs)].slice(0, 10).join('\n'));
ws.close(); chrome.kill();
