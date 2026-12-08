#!/usr/bin/env node
/** 临时诊断：读取真实浏览器中的全局状态与 DOM，定位 E2E 失败根因。 */
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const PORT = 9334;
const BASE = 'http://127.0.0.1:8765';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (url) => new Promise((res, rej) => http.get(url, (r) => {
  let b = ''; r.on('data', (d) => b += d); r.on('end', () => res(b));
}).on('error', rej));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'qra-probe-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
let ws, seq = 0; const pending = new Map(); const errors = [];
function send(method, params = {}) { return new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
}); }
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR: ' + String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 120);
  return r.result?.value;
}
try {
  for (let i = 0; i < 80; i++) { try { await get(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(150); } }
  const list = JSON.parse(await get(`http://127.0.0.1:${PORT}/json/list`));
  ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(String(m.params?.exceptionDetails?.exception?.description || '').slice(0, 140));
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
  await send('Runtime.enable'); await send('Page.enable');
  async function nav(p) { await send('Page.navigate', { url: BASE + p }); await sleep(500); }

  await nav('/index.html');
  console.log('INDEX consoleData:', await ev(`typeof window.ConsoleData`));
  console.log('INDEX keys:', await ev(`Object.keys(window.ConsoleData||{}).slice(0,8).join(',')`));
  console.log('INDEX qrTypes:', await ev(`(window.ConsoleData&&window.ConsoleData.QR_TYPES||[]).length`));
  console.log('INDEX qrInput:', await ev(`!!document.getElementById('qrInput')`));
  console.log('QR-long:', await ev(`(()=>{const i=document.getElementById('qrInput');i.value='x'.repeat(5000);i.dispatchEvent(new Event('input',{bubbles:true}));const n=document.getElementById('qrNote');return {note:n?n.textContent:'none',body:/too long|max/i.test(document.body.innerText)};})()`));
  console.log('THEME:', await ev(`(()=>{localStorage.removeItem('qrcode-theme');const b=document.querySelector('[data-theme-toggle]');if(!b)return 'no btn';b.click();return {key:localStorage.getItem('qrcode-theme'),attr:document.documentElement.getAttribute('data-theme')};})()`));
  console.log('INDEX canvas:', await ev(`(()=>{const c=document.getElementById('qrCanvas');return c?c.toDataURL().length:'none'})()`));
  console.log('INDEX svg:', await ev(`(()=>{const C=window.QRCodeCore;if(!C)return 'no core';const k=Object.keys(C).join(',');const q=C.create('https://e.com');const s=String(C.toSVGPath(q,{dotShape:'rounded'}));return k+' | len='+s.length+' | M='+(s.match(/M/g)||[]).length})()`));

  await nav('/sign-in.html');
  console.log('SIGNIN attrs:', await ev(`({dataEmail:!!document.querySelector('[data-auth-email]'),idEmail:!!document.getElementById('authEmail'),dataPass:!!document.querySelector('[data-auth-pass]'),root:!!document.querySelector('[data-auth]')})`));
  await nav('/utm-builder.html');
  console.log('UTM toast:', await ev(`typeof window.toast`));
  console.log('UTM buttons:', await ev(`!!document.getElementById('uBuild')`));
  await nav('/qr-code-art.html');
  console.log('ART canvas:', await ev(`!!document.getElementById('artCanvas')`));
  console.log('ART core:', await ev(`typeof window.QRCodeCore`));
  console.log('ART gen:', await ev(`!!document.getElementById('artGenerate')`));
  console.log('ART click:', await ev(`(()=>{const c=document.getElementById('artCanvas');const a=c.toDataURL().length;document.getElementById('artGenerate').click();return {before:a,after:c.toDataURL().length};})()`));
  await nav('/dashboard.html');
  console.log('DASH WSLogic:', await ev(`typeof window.WSLogic`));
  console.log('DASH WSLogic keys:', await ev(`Object.keys(window.WSLogic||{}).slice(0,6).join(',')`));
  console.log('DASH WSLinks:', await ev(`typeof window.WSLinks`));
  console.log('DASH WS:', await ev(`typeof window.WS`));
  console.log('DASH Session:', await ev(`typeof window.Session`));
  console.log('DASH WSLogic:', await ev(`typeof window.WSLogic`));
  console.log('DASH switch:', await ev(`!!document.querySelector('[data-i18n-switch]')`));
  console.log('DASH usage:', await ev(`(document.querySelector('[data-ws-usage]')||{}).textContent?.slice(0,180)||'none'`));
  console.log('DATA02:', await ev(`(()=>{const w=window.WS;if(!w)return 'no WS';const id='e2e-x';w.db.links=w.db.links||[];w.db.links.push({id:id,name:'E2E',slug:'e2e'});w.save();const t=(document.querySelector('[data-ws-usage]')||{}).textContent||'';const m=t.match(/(\\d+)\\s*\\/\\s*3/);w.db.links=w.db.links.filter(x=>x.id!==id);w.save();return {usage:JSON.stringify(w.usage?w.usage():null),text:t.slice(0,180),hasSmart:t.indexOf('Smart Links1 / 3')>=0,match:m?m[1]:null};})()`));
  const pages = ['/index.html', '/qr-code.html', '/custom-qr-code.html', '/qr-code-art.html',
    '/barcode-generator/editor.html', '/utm-builder.html', '/deep-link-generator.html',
    '/contextual-routing.html', '/app-download-link.html', '/pricing.html', '/dashboard.html',
    '/sign-in.html', '/sign-up.html', '/contact.html', '/affiliate-program.html',
    '/tracking.html', '/url-shortener.html', '/templates.html', '/features.html'];
  for (const p of pages) {
    const before = errors.length;
    await nav(p);
    const es = errors.slice(before);
    if (es.length) console.log('PAGE ' + p + ' -> ' + JSON.stringify(es.slice(0, 2)));
  }
  console.log('ERRORS TOTAL:', errors.length);
} catch (e) { console.error('probe failed:', e.message); }
finally { try { ws?.close(); } catch {} chrome.kill('SIGKILL'); }
