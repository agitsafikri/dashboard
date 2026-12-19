import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canChooseEverpro,
  validateChannel,
  clearedSelection,
  buildChannelPayload,
  buildCreatePayload,
  buildUpdatePayload,
  deviceLabel,
  buildCreateDeviceOptions,
  channelNumberOf,
  providerBadgeOf,
  channelInfoText,
  gowaActivateHint,
  setupBannerOf,
  dedupeWarnings,
  EVERPRO_EMPTY_TEXT,
  CHANNEL_HELP_TEXT,
} from '../src/modules/pengaturan/workspace-management/logic.ts';

test('AC-W12 radio Everpro: modul aktif/belum diketahui + OWNER saja', () => {
  assert.equal(canChooseEverpro(true, 'OWNER'), true);
  assert.equal(canChooseEverpro(null, 'OWNER'), true);
  assert.equal(canChooseEverpro(false, 'OWNER'), false);
  assert.equal(canChooseEverpro(true, 'ADMIN'), false);
  assert.equal(canChooseEverpro(true, 'CUSTOMER_SERVICE'), false);
  assert.equal(canChooseEverpro(true, null), false);
});

test('validasi kanal wajib terisi', () => {
  assert.equal(validateChannel('GOWA', { wabaId: '' }), 'Pilih nomor GOWA');
  assert.equal(validateChannel('GOWA', { wabaId: 'w1' }), null);
  assert.equal(
    validateChannel('EVERPRO', { everproDeviceId: '' }),
    'Pilih device Everpro',
  );
  // pilihan GOWA tidak dihitung bila radio Everpro
  assert.equal(
    validateChannel('EVERPRO', { wabaId: 'w1' }),
    'Pilih device Everpro',
  );
  assert.equal(validateChannel('EVERPRO', { everproDeviceId: 'd1' }), null);
});

test('ganti radio mengosongkan pilihan', () => {
  assert.deepEqual(clearedSelection(), { wabaId: '', everproDeviceId: '' });
});

test('payload hanya satu kanal', () => {
  const both = { wabaId: 'w1', everproDeviceId: 'd1' };
  assert.deepEqual(buildChannelPayload('GOWA', both), { wabaId: 'w1' });
  assert.deepEqual(buildChannelPayload('EVERPRO', both), {
    everproDeviceId: 'd1',
  });
  const item = {
    id: 'x',
    namaWorkspace: 'WS',
    wabaId: 'w1',
    idUsers: [1],
    gudang: { namaGudang: 'G' },
  };
  const g = buildCreatePayload(item, 'GOWA', { wabaId: 'w1' });
  assert.equal(g.wabaId, 'w1');
  assert.equal('everproDeviceId' in g, false);
  assert.equal('id' in g, false);
  const e = buildCreatePayload(item, 'EVERPRO', { everproDeviceId: 'd1' });
  assert.equal(e.everproDeviceId, 'd1');
  assert.equal('wabaId' in e, false);
  assert.equal(e.namaWorkspace, 'WS');
  assert.deepEqual(e.idUsers, [1]);
});

test('label device + akun terputus nonaktif', () => {
  const d = {
    id: '1',
    phoneNumber: '6281234',
    deviceName: 'CS1',
    accountLabel: 'Akun A',
    accountStatus: 'CONNECTED',
  };
  assert.equal(deviceLabel(d), '+6281234 · CS1 (Akun A)');
  const opts = buildCreateDeviceOptions([
    d,
    { ...d, id: '2', accountStatus: 'DISCONNECTED' },
    { id: '3', phoneNumber: '+6285', accountStatus: 'CONNECTED' },
  ]);
  assert.equal(opts[0].disabled, false);
  assert.equal(opts[0].name, '+6281234 · CS1 (Akun A)');
  assert.equal(opts[1].disabled, true);
  assert.equal(opts[1].name, '+6281234 · CS1 (Akun A) (akun terputus)');
  assert.equal(opts[2].name, '+6285');
  assert.deepEqual(buildCreateDeviceOptions([]), []);
});

test('teks tetap sesuai spec', () => {
  assert.equal(
    EVERPRO_EMPTY_TEXT,
    'Belum ada device Everpro yang tersedia. Tambahkan akun di Pengaturan > WhatsApp Everpro.',
  );
  assert.equal(
    CHANNEL_HELP_TEXT,
    'Kanal lain dapat dipasang nanti di tab WhatsApp workspace.',
  );
});

test('AC-W13 daftar: nomorKanal fallback nomorWaba + penanda provider', () => {
  assert.equal(channelNumberOf({ nomorKanal: '62811', nomorWaba: '62822' }), '62811');
  assert.equal(channelNumberOf({ nomorKanal: null, nomorWaba: '62822' }), '62822');
  assert.equal(channelNumberOf({}), null);
  assert.equal(providerBadgeOf('EVERPRO')?.text, 'Everpro');
  assert.equal(providerBadgeOf('GOWA')?.text, 'GOWA');
  assert.equal(providerBadgeOf(undefined), null);
});

test('AC-W13 ubah workspace: info read-only + wabaId null', () => {
  assert.equal(
    channelInfoText({ wabaId: null, provider: 'EVERPRO', nomorKanal: '6281' }),
    'Kanal: Everpro - +6281. Kelola di tab WhatsApp',
  );
  assert.equal(channelInfoText({ wabaId: 'w1', provider: 'GOWA' }), null);
  const u = buildUpdatePayload({
    id: 'x',
    namaWorkspace: 'WS',
    wabaId: '',
    gudang: {},
    users: [],
    provider: 'EVERPRO',
    nomorKanal: '1',
    everproDeviceId: 'd',
  });
  assert.equal(u.wabaId, null);
  assert.deepEqual(Object.keys(u).sort(), ['id', 'namaWorkspace', 'wabaId']);
  assert.equal(buildUpdatePayload({ wabaId: 'w9' }).wabaId, 'w9');
});

test('tab WhatsApp: GOWA nonaktif bila tanpa waba', () => {
  assert.equal(gowaActivateHint(null), 'Pasang nomor GOWA dulu');
  assert.equal(gowaActivateHint('w1'), null);
});

test('AC-W14 banner setup dari switchBlockers', () => {
  assert.equal(setupBannerOf('EVERPRO', []), null);
  assert.equal(setupBannerOf('EVERPRO', null), null);
  assert.equal(setupBannerOf('GOWA', ['EVERPRO_WEBHOOK_NOT_CONFIGURED']), null);
  // blocker yang diabaikan tidak memicu banner
  assert.equal(
    setupBannerOf('EVERPRO', ['FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-COD']),
    null,
  );
  const b = setupBannerOf('EVERPRO', [
    'EVERPRO_WEBHOOK_NOT_CONFIGURED',
    'FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-COD',
    'FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-TRANSFER',
  ]);
  assert.equal(b.title, 'Setup Everpro belum lengkap');
  assert.equal(b.items.length, 2);
  assert.match(b.items[0].text, /Callback Key/);
  assert.equal(b.items[0].href, '/pengaturan/whatsapp-everpro');
  assert.equal(b.items[1].text, 'Variabel template Follow-up COD belum di-setup');
});

test('peringatan template yang sudah ada di daftar setup tidak dobel', () => {
  const b = setupBannerOf('EVERPRO', [
    'FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-COD',
  ]);
  assert.deepEqual(
    dedupeWarnings(
      [
        'FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-COD',
        'FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-TRANSFER',
      ],
      b,
    ),
    ['FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-TRANSFER'],
  );
  assert.deepEqual(dedupeWarnings(['x'], null), ['x']);
  assert.deepEqual(dedupeWarnings(undefined, b), []);
});
