import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createButtonState,
  listTemplateInfo,
  categoryBadgeOf,
  reasonText,
  templateOptionsOf,
  hasEligibleTemplate,
  showMappingLink,
  stepPesanLayout,
  canNextPesan,
  renderTemplatePreview,
  variableLabelsOf,
  buildCreatePayload,
  canSubmitReview,
  estimateDurationText,
  blastErrorText,
  pauseBannerOf,
  isAmbiguousError,
  recipientReasonText,
  retryNeedsAmbiguousConfirm,
  NO_CHANNEL_HINT,
  EVERPRO_HELP_TEXT,
  COST_ACK_LABEL,
  AMBIGUOUS_CONFIRM_TEXT,
} from '../src/modules/campaign/utils/everproBlast.ts';

const tpl = (o = {}) => ({
  id: 't1',
  name: 'promo',
  category: 'MARKETING',
  bodyText: 'Halo {{1}}, nomor {{2}}',
  variables: [
    { key: 'nama_kontak', label: 'Nama kontak' },
    { key: 'nomor_kontak', label: 'Nomor kontak' },
  ],
  eligible: true,
  reasons: [],
  ...o,
});

test('AC-B15 tombol Buat Campaign: EVERPRO aktif bila punya kanal, tooltip hanya bila belum', () => {
  assert.deepEqual(
    createButtonState({ whatsappProvider: 'EVERPRO', everproChannelAttached: true }),
    { disabled: false }
  );
  const no = createButtonState({ whatsappProvider: 'EVERPRO', everproChannelAttached: false });
  assert.equal(no.disabled, true);
  assert.equal(no.hint, NO_CHANNEL_HINT);
  assert.equal(NO_CHANNEL_HINT, 'Belum ada kanal WhatsApp');
  assert.equal(createButtonState({ whatsappProvider: 'EVERPRO' }).disabled, true);
});

test('AC-B15 GOWA tidak berubah: tombol aktif tanpa tooltip', () => {
  assert.deepEqual(createButtonState({ whatsappProvider: 'GOWA' }), { disabled: false });
  assert.deepEqual(createButtonState(null), { disabled: false });
});

test('daftar: penanda provider + template + badge hanya untuk Everpro', () => {
  const r = listTemplateInfo({ provider: 'EVERPRO', templateName: 'promo', templateCategory: 'MARKETING' });
  assert.equal(r.providerText, 'Everpro');
  assert.equal(r.templateName, 'promo');
  assert.equal(r.category.text, 'Marketing');
  assert.equal(listTemplateInfo({ provider: 'GOWA' }), null);
  assert.equal(listTemplateInfo({}), null);
  assert.equal(categoryBadgeOf(null), null);
  assert.equal(categoryBadgeOf('UTILITY').text, 'Utility');
});

test('StepPesan EVERPRO: sembunyikan toggle/editor/media/penyisip, tampilkan picker', () => {
  assert.deepEqual(stepPesanLayout('EVERPRO'), {
    sourceToggle: false, editor: false, media: false, placeholders: false, officialPicker: true,
  });
  assert.deepEqual(stepPesanLayout('GOWA'), {
    sourceToggle: true, editor: true, media: true, placeholders: true, officialPicker: false,
  });
  assert.equal(EVERPRO_HELP_TEXT, 'Blast Everpro hanya memakai template Official.');
});

test('item tidak layak nonaktif + alasan terbaca', () => {
  const list = [
    tpl(),
    tpl({ id: 't2', name: 'a', eligible: false, reasons: ['MAPPING_NOT_READY'] }),
    tpl({ id: 't3', name: 'b', eligible: false, reasons: ['ORDER_VARIABLE_NOT_ALLOWED'] }),
  ];
  const o = templateOptionsOf(list);
  assert.equal(o[0].disabled, false);
  assert.equal(o[1].disabled, true);
  assert.match(o[1].name, /Atur Variabel dulu di Template Official/);
  assert.equal(o[2].reason, 'Template memakai variabel order');
  assert.equal(reasonText('MAPPING_NOT_READY'), 'Atur Variabel dulu di Template Official');
  assert.equal(showMappingLink(list), true);
  assert.equal(showMappingLink([tpl()]), false);
});

test('tidak ada yang layak -> empty state + tautan', () => {
  assert.equal(hasEligibleTemplate([]), false);
  assert.equal(hasEligibleTemplate([tpl({ eligible: false })]), false);
  assert.equal(showMappingLink([]), true);
  assert.equal(hasEligibleTemplate([tpl()]), true);
});

test('Lanjut hanya bila nama + template layak dipilih (EVERPRO); GOWA tetap', () => {
  const list = [tpl(), tpl({ id: 'x', eligible: false })];
  const d = (o) => ({ name: 'n', messageSource: 'OFFICIAL', content: '', ...o });
  assert.equal(canNextPesan('EVERPRO', d({ everproTemplateId: 't1' }), list), true);
  assert.equal(canNextPesan('EVERPRO', d({ everproTemplateId: 'x' }), list), false);
  assert.equal(canNextPesan('EVERPRO', d({}), list), false);
  assert.equal(canNextPesan('EVERPRO', d({ name: ' ', everproTemplateId: 't1' }), list), false);
  assert.equal(canNextPesan('GOWA', d({ messageSource: 'CUSTOM', content: 'hi' })), true);
  assert.equal(canNextPesan('GOWA', d({ messageSource: 'CUSTOM', content: ' ' })), false);
  assert.equal(canNextPesan('GOWA', d({ messageSource: 'TEMPLATE', templateId: 'a' })), true);
});

test('pratinjau badan template + daftar variabel', () => {
  assert.equal(renderTemplatePreview(tpl()), 'Halo Nama Contoh, nomor 08123456789');
  assert.deepEqual(variableLabelsOf(tpl()), ['Nama kontak', 'Nomor kontak']);
  assert.equal(renderTemplatePreview(null), '');
});

test('payload EVERPRO: OFFICIAL + everproTemplateId + acknowledgeCost, tanpa content/mediaLink/templateId', () => {
  const draft = {
    importId: 5, name: 'n', targetType: 'ALL_VALID', messageSource: 'OFFICIAL',
    templateId: 'old', content: 'sisa', mediaLink: 'http://x', everproTemplateId: 't1',
  };
  const p = buildCreatePayload('EVERPRO', draft, true);
  assert.equal(p.messageSource, 'OFFICIAL');
  assert.equal(p.everproTemplateId, 't1');
  assert.equal(p.acknowledgeCost, true);
  for (const k of ['content', 'mediaLink', 'templateId']) assert.equal(k in p, false, k);
});

test('payload GOWA tidak berubah (tanpa everproTemplateId/acknowledgeCost)', () => {
  const p = buildCreatePayload('GOWA', {
    importId: 1, name: 'n', targetType: 'ALL_VALID', messageSource: 'CUSTOM',
    templateId: 'tt', content: 'hi', mediaLink: null, everproTemplateId: null,
  }, true);
  assert.deepEqual(p, {
    importId: 1, name: 'n', targetType: 'ALL_VALID', messageSource: 'CUSTOM',
    templateId: null, content: 'hi', mediaLink: null, deviceId: null, config: null,
  });
});

test('Review: tombol nonaktif sampai kotak biaya dicentang (hanya EVERPRO)', () => {
  assert.equal(canSubmitReview('EVERPRO', false, false), false);
  assert.equal(canSubmitReview('EVERPRO', true, false), true);
  assert.equal(canSubmitReview('EVERPRO', true, true), false);
  assert.equal(canSubmitReview('GOWA', false, false), true);
  assert.match(COST_ACK_LABEL, /dikenai biaya template dari saldo Everpro/);
});

test('perkiraan durasi memakai maxPerMinute bila ada', () => {
  assert.equal(estimateDurationText(300, 300), '± 1 menit');
  assert.equal(estimateDurationText(600, 300), '± 2 menit');
  assert.equal(estimateDurationText(10, 300), '± 2 detik');
  assert.equal(estimateDurationText(40, null), '± 60 detik'.replace('60 detik', '1 menit'));
});

test('pesan error BLAST_* berbahasa Indonesia', () => {
  assert.match(blastErrorText('BLAST_RECIPIENT_LIMIT_EXCEEDED', { max: 1000 }), /Maksimal 1000/);
  assert.match(blastErrorText('BLAST_RECIPIENT_LIMIT_EXCEEDED', {}), /melebihi batas/);
  assert.match(blastErrorText('BLAST_CAMPAIGN_ACTIVE_EXISTS'), /campaign Everpro yang aktif/);
  assert.match(blastErrorText('BLAST_CHANNEL_NOT_READY'), /Kanal WhatsApp Everpro belum siap/);
  assert.match(
    blastErrorText('BLAST_TEMPLATE_NOT_ELIGIBLE', { reasons: ['MAPPING_NOT_READY'] }),
    /Atur Variabel dulu/
  );
  assert.match(blastErrorText('BLAST_TEMPLATE_NOT_ELIGIBLE'), /tidak layak/);
  assert.match(blastErrorText('BLAST_COST_NOT_ACKNOWLEDGED'), /biaya/);
  assert.equal(blastErrorText('SOMETHING_ELSE'), null);
  assert.equal(blastErrorText(undefined), null);
});

test('banner PAUSED menurut pauseReason; hanya saat PAUSED', () => {
  assert.equal(
    pauseBannerOf('PAUSED', 'INSUFFICIENT_CREDIT').text,
    'Saldo Everpro habis, tambah saldo lalu Lanjutkan'
  );
  assert.match(pauseBannerOf('PAUSED', 'CHANNEL_UNAVAILABLE').text, /Kanal/);
  const t = pauseBannerOf('PAUSED', 'TEMPLATE_UNAVAILABLE');
  assert.match(t.text, /Template Official/);
  assert.equal(t.link, true);
  assert.match(pauseBannerOf('PAUSED', 'PROVIDER_CHANGED').text, /Provider/);
  assert.equal(pauseBannerOf('RUNNING', 'INSUFFICIENT_CREDIT'), null);
  assert.equal(pauseBannerOf('PAUSED', null), null);
  assert.equal(pauseBannerOf('PAUSED', 'UNKNOWN'), null);
});

test('AMBIGUOUS: dikenali, retry Everpro minta konfirmasi biaya ganda', () => {
  assert.equal(isAmbiguousError('AMBIGUOUS: timeout'), true);
  assert.equal(isAmbiguousError('timeout'), false);
  assert.equal(isAmbiguousError(null), false);
  assert.equal(retryNeedsAmbiguousConfirm('EVERPRO'), true);
  assert.equal(retryNeedsAmbiguousConfirm('GOWA'), false);
  assert.equal(
    AMBIGUOUS_CONFIRM_TEXT,
    'Pesan mungkin sudah terkirim; kirim ulang dapat berbiaya ganda'
  );
});

test('alasan di daftar penerima: VARIABLE_EMPTY terbaca, AMBIGUOUS, lainnya apa adanya', () => {
  assert.match(recipientReasonText('SKIPPED', 'VARIABLE_EMPTY:nama_kontak'), /nama kontak kosong/);
  assert.match(recipientReasonText('SKIPPED', 'VARIABLE_EMPTY'), /variabel template kosong/);
  assert.match(recipientReasonText('FAILED', 'AMBIGUOUS: HTTP 502'), /mungkin sudah terkirim/);
  assert.equal(recipientReasonText('FAILED', 'INVALID_NUMBER'), 'INVALID_NUMBER');
  assert.equal(recipientReasonText('SENT', null), null);
});
