// Jalankan: pnpm test:everpro
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  resolveCallbackUrl,
  isUnreachableHost
} from '../src/modules/pengaturan/whatsapp-everpro/format.ts';

const detail = readFileSync(
  new URL(
    '../src/modules/pengaturan/whatsapp-everpro/components/DetailEverproAccount.vue',
    import.meta.url
  ),
  'utf8'
);
const rel = '/whatsapp-everpro/webhook/abc';

test('resolveCallbackUrl: relatif + base berakhir "/"', () => {
  assert.equal(
    resolveCallbackUrl(rel, 'https://api.x.com/'),
    'https://api.x.com/whatsapp-everpro/webhook/abc'
  );
});
test('resolveCallbackUrl: relatif + base tanpa "/"', () => {
  assert.equal(
    resolveCallbackUrl(rel, 'https://api.x.com'),
    'https://api.x.com/whatsapp-everpro/webhook/abc'
  );
});
test('resolveCallbackUrl: absolut tidak diubah', () => {
  const u = 'https://pub.example.com/whatsapp-everpro/webhook/abc';
  assert.equal(resolveCallbackUrl(u, 'http://localhost:8080/'), u);
  assert.equal(resolveCallbackUrl('http://a.b/x', 'https://c.d'), 'http://a.b/x');
});
test('resolveCallbackUrl: base kosong -> apa adanya', () => {
  assert.equal(resolveCallbackUrl(rel, ''), rel);
});
test('isUnreachableHost', () => {
  for (const u of [
    'http://localhost:8080/a',
    'http://127.0.0.1:8080/a',
    'http://0.0.0.0/a',
    'http://10.1.2.3/a',
    'http://192.168.1.5/a',
    'http://172.16.0.1/a',
    'http://172.31.9.9/a',
    'http://api/whatsapp-everpro/x',
    'http://saktiform-api:8080/x'
  ])
    assert.equal(isUnreachableHost(u), true, u);
  for (const u of [
    'https://api.saktiform.com/a',
    'http://172.15.0.1/a',
    'http://172.32.0.1/a',
    'http://8.8.8.8/a',
    '/whatsapp-everpro/webhook/abc'
  ])
    assert.equal(isUnreachableHost(u), false, u);
});
test('detail: input & salin memakai callbackUrlFull + peringatan', () => {
  assert.match(detail, /resolveCallbackUrl\(/);
  assert.match(detail, /import\.meta\.env\.VITE_BASE_URL/);
  assert.match(detail, /:value="callbackUrlFull"/);
  assert.match(detail, /writeText\(callbackUrlFull\.value\)/);
  assert.doesNotMatch(detail, /:value="account\.callbackUrl"/);
  assert.match(detail, /data-test="callback-warning"/);
  assert.match(detail, /role="note"/);
  assert.match(
    detail.replace(/\s+/g, ' '),
    /URL ini tidak bisa dijangkau Everpro \(localhost\/jaringan privat\)\. Pakai domain publik atau tunnel \(mis\. cloudflared\/ngrok\) untuk uji webhook\./
  );
});
