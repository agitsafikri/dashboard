import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isOfficialMenuActive,
  showGowaBanner,
  canManageOfficial,
  isConfigurable,
  disabledReason,
  setupStatusOf,
  validateSyncName,
  describeSyncResult,
  variableGroups,
  buildDraft,
  draftComplete,
  draftHasOrderVariable,
  renderDraftPreview,
  OFFICIAL_ROLE_PERMISSION,
} from '../src/modules/template-official/logic.ts';
import { everproErrorMessage } from '../src/modules/pengaturan/whatsapp-everpro/errors.ts';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const err = (code) => ({ response: { data: { data: { code } } } });

test('menu Official aktif hanya bila everproChannelAttached === true (K-OT1)', () => {
  assert.equal(isOfficialMenuActive({ everproChannelAttached: true }), true);
  assert.equal(isOfficialMenuActive({ everproChannelAttached: false }), false);
  assert.equal(isOfficialMenuActive({}), false);
  assert.equal(isOfficialMenuActive(null), false);
  assert.equal(isOfficialMenuActive({ everproChannelAttached: 'true' }), false);
  // provider tidak menentukan
  assert.equal(
    isOfficialMenuActive({ everproChannelAttached: true, whatsappProvider: 'GOWA' }),
    true
  );
});

test('banner GOWA hanya saat aktif + provider GOWA', () => {
  assert.equal(showGowaBanner({ everproChannelAttached: true, whatsappProvider: 'GOWA' }), true);
  assert.equal(showGowaBanner({ everproChannelAttached: true, whatsappProvider: 'EVERPRO' }), false);
  assert.equal(showGowaBanner({ everproChannelAttached: false, whatsappProvider: 'GOWA' }), false);
});

test('canManage: OWNER & ADMIN saja (K-OT2)', () => {
  assert.equal(canManageOfficial('OWNER'), true);
  assert.equal(canManageOfficial('ADMIN'), true);
  assert.equal(canManageOfficial('CUSTOMER_SERVICE'), false);
  assert.equal(canManageOfficial(null), false);
  assert.deepEqual(OFFICIAL_ROLE_PERMISSION, ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']);
});

test('alasan tombol nonaktif: PENDING/REJECTED/AUTHENTICATION', () => {
  assert.equal(disabledReason({ status: 'APPROVED', category: 'UTILITY' }), null);
  assert.equal(disabledReason({ status: 'APPROVED', category: 'MARKETING' }), null);
  assert.equal(disabledReason({ status: 'PENDING', category: 'UTILITY' }), 'Belum disetujui Meta');
  assert.equal(disabledReason({ status: 'REJECTED', category: 'UTILITY' }), 'Belum disetujui Meta');
  assert.equal(
    disabledReason({ status: 'APPROVED', category: 'AUTHENTICATION' }),
    'Kategori Authentication tidak dapat dikirim'
  );
  assert.equal(isConfigurable({ status: 'APPROVED', category: 'UTILITY' }), true);
  assert.equal(isConfigurable({ status: 'PENDING', category: 'UTILITY' }), false);
  // canConfigure dari backend menang
  assert.equal(isConfigurable({ status: 'APPROVED', category: 'UTILITY', canConfigure: false }), false);
});

test('status setup: Siap / Belum di-setup / Perlu diperbarui', () => {
  const base = { status: 'APPROVED', category: 'UTILITY' };
  assert.equal(setupStatusOf({ ...base, setupStatus: 'READY' }).label, 'Siap');
  assert.equal(setupStatusOf({ ...base, setupStatus: 'NOT_CONFIGURED' }).label, 'Belum di-setup');
  assert.equal(setupStatusOf({ ...base, setupStatus: 'OUTDATED' }).label, 'Perlu diperbarui');
  assert.equal(setupStatusOf({ ...base }).label, 'Belum di-setup');
  assert.equal(setupStatusOf({ status: 'PENDING', category: 'UTILITY', setupStatus: 'READY' }), null);
});

test('sinkron satu template: min 3 karakter, di-trim', () => {
  assert.equal(validateSyncName('').ok, false);
  assert.equal(validateSyncName('  ab ').ok, false);
  assert.match(validateSyncName('ab').message, /minimal 3/);
  assert.deepEqual(validateSyncName(' abc '), { ok: true, name: 'abc' });
  assert.equal(
    describeSyncResult({ total: 5, created: 1, updated: 2, removed: 0 }),
    'Total 5 · Baru 1 · Diperbarui 2 · Dihapus 0'
  );
  assert.equal(describeSyncResult(null), 'Total 0 · Baru 0 · Diperbarui 0 · Dihapus 0');
});

test('variabel dikelompokkan Order/Kontak; tanpa source = Order', () => {
  const g = variableGroups([
    { key: 'kode_order', source: 'ORDER' },
    { key: 'nama_kontak', source: 'CONTACT' },
    { key: 'lama' },
  ]);
  assert.deepEqual(g.order.map((v) => v.key), ['kode_order', 'lama']);
  assert.deepEqual(g.contact.map((v) => v.key), ['nama_kontak']);
});

test('draft mapping: ukuran sesuai template, Simpan butuh semua slot terisi', () => {
  const t = { headerParamCount: 1, bodyParamCount: 2, buttons: [{ index: 0, count: 1 }, { index: 1, count: 0 }] };
  const d = buildDraft(t);
  assert.deepEqual(d.header, ['']);
  assert.deepEqual(d.body, ['', '']);
  assert.deepEqual(d.buttons, [{ index: '0', params: [''] }]);
  assert.equal(draftComplete(d), false);
  d.header[0] = 'nama_kontak';
  d.body = ['nama_kontak', 'kode_order'];
  assert.equal(draftComplete(d), false);
  d.buttons[0].params[0] = 'kode_order';
  assert.equal(draftComplete(d), true);
  // template tanpa variabel → langsung lengkap
  assert.equal(draftComplete(buildDraft({ headerParamCount: 0, bodyParamCount: 0 })), true);
  // dimuat dari mapping lama
  const re = buildDraft(t, { header: ['a'], body: ['b'], buttons: [{ index: '0', params: ['c'] }] });
  assert.deepEqual(re.body, ['b', '']);
  assert.deepEqual(re.buttons[0].params, ['c']);
});

test('catatan "butuh order aktif" hanya bila ada variabel Order terpilih', () => {
  const vars = [{ key: 'kode_order', source: 'ORDER' }, { key: 'nama_kontak', source: 'CONTACT' }];
  assert.equal(draftHasOrderVariable({ header: [], body: ['nama_kontak'], buttons: [] }, vars), false);
  assert.equal(draftHasOrderVariable({ header: [], body: ['nama_kontak', 'kode_order'], buttons: [] }, vars), true);
});

test('pratinjau mengganti {{n}} dengan {variabel}', () => {
  const out = renderDraftPreview('Halo {{1}}, pesanan {{2}}', ['nama_kontak', '']);
  assert.equal(out.map((p) => p.text).join(''), 'Halo {nama_kontak}, pesanan {{2}}');
});

test('kode error baru dipetakan ke teks Indonesia', () => {
  for (const c of ['TARGET_CHANNEL_NOT_READY', 'MAPPING_IN_USE', 'TEMPLATE_PARAM_MISMATCH', 'FORBIDDEN']) {
    const m = everproErrorMessage(err(c));
    assert.notEqual(m, 'Jaringan Bermasalah', c);
    assert.doesNotMatch(m, /^[A-Z_]+$/);
  }
  assert.match(everproErrorMessage(err('TARGET_CHANNEL_NOT_READY')), /Pasang nomor Everpro/);
  assert.match(everproErrorMessage(err('MAPPING_IN_USE')), /Template Binding/);
});

test('sidebar: Template Chat tingkat atas tepat di bawah Chat, bukan anak Chat', () => {
  const src = read('../src/stores/sidebarStore.ts');
  const chat = src.indexOf("label: 'Chat'");
  const tc = src.indexOf("label: 'Template Chat'");
  const settings = src.indexOf("label: 'Pengaturan'");
  assert.ok(chat > 0 && tc > chat && tc < settings);
  const chatBlock = src.slice(chat, tc);
  assert.doesNotMatch(chatBlock, /Template Chat/);
  assert.match(src, /label: 'Template Reguler'[\s\S]*template-chat-reguler/);
  assert.match(src, /label: 'Template Official'[\s\S]*template-chat-official/);
});

test('route: reguler & official punya rolePermission seperti Chat; /template-chat redirect', () => {
  for (const f of ['reguler', 'official']) {
    const s = read(`../src/pages/template-chat/${f}.vue`);
    assert.match(s, /rolePermission: \['OWNER', 'ADMIN', 'CUSTOMER_SERVICE'\]/);
    assert.match(s, new RegExp(`name: template-chat-${f}`));
  }
  assert.match(read('../src/pages/template-chat/index.vue'), /redirect: \/template-chat\/reguler/);
  assert.match(read('../src/pages/template-chat/reguler.vue'), /<ListWorkspaceTemplateChat/);
});

test('authStore punya setter & store memanggilnya setelah PUT channel', () => {
  assert.match(read('../src/modules/auth/stores/authStore.ts'), /setWorkspaceEverproAttached/);
  const s = read('../src/modules/pengaturan/workspace-management/whatsapp/stores/workspaceWhatsappStore.ts');
  assert.match(s, /setWorkspaceEverproAttached\(\s*workspaceId,\s*!!this\.setting\?\.everpro\?\.deviceId/);
});
