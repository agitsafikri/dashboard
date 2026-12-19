// Jalankan: pnpm test:everpro
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describeBlocker } from '../src/modules/pengaturan/workspace-management/whatsapp/labels.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const W = 'src/modules/pengaturan/whatsapp-everpro/';
const form = read(W + 'components/FormEverproAccount.vue');
const detail = read(W + 'components/DetailEverproAccount.vue');

test('form: hanya Label, API Key, API Secret Key; tanpa callback/encryption', () => {
  assert.match(form, /label="API Key"/);
  assert.match(form, /label="API Secret Key"/);
  assert.doesNotMatch(form, /label="Callback Key"|label="Encryption Key"/);
  assert.doesNotMatch(form, /form\.callbackKey|form\.encryptionKey/);
  assert.match(form, /API Key wajib diisi/);
  assert.match(form, /API Secret Key wajib diisi/);
  assert.match(form, /\['clientKey', 'clientSecret'\] as const/);
  assert.match(
    form.replace(/\s+/g, ' '),
    /Callback Key dan Encryption Key diisi setelah akun berhasil ditambahkan, di halaman detail akun \(setelah Webhook URL dipasang di Everpro\)\./
  );
});

test('detail: kartu Pengaturan Webhook di bawah Callback URL, payload hanya field terisi', () => {
  const iUrl = detail.indexOf('<!-- Callback URL -->');
  const iWh = detail.indexOf('<!-- Pengaturan Webhook -->');
  const iDev = detail.indexOf('<!-- Device -->');
  assert.ok(iUrl > 0 && iWh > iUrl && iDev > iWh);
  assert.match(detail, /Webhook belum aktif: pesan masuk akan ditolak sampai Callback Key dan\s+Encryption Key diisi\./);
  assert.match(detail, /if \(cb\) payload\.callbackKey = cb;/);
  assert.match(detail, /if \(ek\) payload\.encryptionKey = ek;/);
  assert.match(detail, /hasCallbackKey \? 'Terisi' : 'Belum diisi'/);
  assert.match(detail, /API Key: /);
  assert.doesNotMatch(detail, /'terisi' : 'belum'/);
  // input dikosongkan setelah simpan, tak peduli hasil
  assert.match(detail, /webhookForm\.callbackKey = '';[\s\S]*if \(res\.success\)/);
});

test('blocker EVERPRO_WEBHOOK_NOT_CONFIGURED berpesan Indonesia + tautan', () => {
  const b = describeBlocker('EVERPRO_WEBHOOK_NOT_CONFIGURED');
  assert.equal(
    b.text,
    'Isi Callback Key dan Encryption Key akun Everpro (Pengaturan -> Whatsapp Everpro -> detail akun)'
  );
  assert.equal(b.href, '/pengaturan/whatsapp-everpro');
});

test('errors.ts: EVERPRO_AUTH_FAILED memakai istilah baru', () => {
  assert.match(read(W + 'errors.ts'), /Periksa API Key dan API Secret Key\./);
});

test('tidak ada sisa "Client Key"/"Client Secret" di src & tests', () => {
  const walk = (d) =>
    readdirSync(d).flatMap((f) => {
      const p = join(d, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  const root = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const files = [...walk(join(root, 'src')), ...walk(join(root, 'tests'))].filter(
    (f) => !f.endsWith('everpro-r2.test.mjs')
  );
  const hits = files.filter((f) => /Client (Key|Secret)/i.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
