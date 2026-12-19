// Jalankan: pnpm test:everpro  (node --test; belum ada vitest di proyek)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildEverproOptions,
  formatDeviceOption,
  EMPTY_DEVICE_TEXT,
  activeChannelMessage,
} from '../src/modules/pengaturan/workspace-management/whatsapp/utils/deviceOptions.ts';
import { formatUsedBy } from '../src/modules/pengaturan/whatsapp-everpro/format.ts';

const devs = [
  { id: '1', phoneNumber: '6281', accountLabel: 'Toko A' },
  { id: '2', phoneNumber: '+6282', accountLabel: 'Toko B' },
];

test('opsi device berformat "nomor — label akun" dari semua akun', () => {
  assert.equal(formatDeviceOption(devs[0]), '+6281 — Toko A');
  assert.deepEqual(
    buildEverproOptions(devs, null).map((o) => o.name),
    ['+6281 — Toko A', '+6282 — Toko B']
  );
});

test('device terpasang tetap muncul walau tidak ada di available-devices', () => {
  const o = buildEverproOptions(devs, { deviceId: '9', phoneNumber: '6289' });
  assert.equal(o.length, 3);
  assert.deepEqual(o[0], { name: '+6289', value: '9' });
  assert.equal(
    buildEverproOptions(devs, { deviceId: '1', phoneNumber: '6281' }).length,
    2
  );
});

test('teks kosong & pesan error Indonesia', () => {
  assert.equal(
    EMPTY_DEVICE_TEXT,
    'Belum ada nomor Everpro tersedia. Tambahkan akun di Pengaturan → Whatsapp Everpro, lalu Sinkron Device.'
  );
  assert.match(activeChannelMessage('x'), /Pindah ke Gateway dulu/);
});

test('usedBy dirender nama workspace + nomor', () => {
  assert.equal(
    formatUsedBy({ workspaceId: 1, workspaceName: 'Toko A', phoneNumber: '6281' }),
    'Toko A (6281)'
  );
});

test('form akun tidak memuat workspace', () => {
  const dir = new URL('../src/modules/pengaturan/whatsapp-everpro/', import.meta.url);
  const form = readFileSync(new URL('components/FormEverproAccount.vue', dir), 'utf8');
  assert.doesNotMatch(form, /workspaceId|SelectCustom|onWorkspaceOptions|ALREADY_ASSIGNED/);
  assert.match(form, /Pengaturan Workspace/);
  const types = readFileSync(new URL('types.ts', dir), 'utf8');
  const payload = types.match(/interface EverproAccountPayload \{[^}]*\}/)[0];
  assert.doesNotMatch(payload, /workspaceId/);
  const store = readFileSync(new URL('stores/everproStore.ts', dir), 'utf8');
  assert.doesNotMatch(store, /onWorkspaceOptions|workspaces:/);
});
