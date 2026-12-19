import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSendTemplate,
  isOrderMissing,
  previewNotice,
  describeSendError,
  needsSetupLink,
  canOpenSetup,
  ORDER_REQUIRED_TEXT,
} from '../src/modules/chat/sendTemplateLogic.ts';
import {
  buildTemplateOptions,
  templateDisabledReason,
  isSelectableTemplate,
  describeBlocker,
  describeTemplateWarning,
  filterBlockers,
  OFFICIAL_TEMPLATE_PATH,
} from '../src/modules/pengaturan/workspace-management/whatsapp/labels.ts';
import { everproErrorMessage, everproErrorExtra } from '../src/modules/pengaturan/whatsapp-everpro/errors.ts';

const ready = { hasTemplate: true, setupStatus: 'READY' };

test('Kirim aktif bila template READY, pratinjau ok, tanpa kebutuhan order', () => {
  assert.equal(
    canSendTemplate({ ...ready, preview: { renderedBody: 'Halo', requiresOrder: false, hasActiveOrder: false } }),
    true
  );
});
test('Kirim aktif bila requiresOrder dan ada order aktif', () => {
  assert.equal(
    canSendTemplate({ ...ready, preview: { requiresOrder: true, hasActiveOrder: true } }),
    true
  );
});
test('Kirim nonaktif bila requiresOrder tanpa order aktif (AC-OT8)', () => {
  const p = { requiresOrder: true, hasActiveOrder: false };
  assert.equal(isOrderMissing(p), true);
  assert.equal(canSendTemplate({ ...ready, preview: p }), false);
  assert.equal(previewNotice(p), ORDER_REQUIRED_TEXT);
  assert.equal(ORDER_REQUIRED_TEXT, 'Template ini butuh order aktif pada percakapan ini');
});
test('Kirim nonaktif: tanpa template, belum READY, tanpa pratinjau, memuat, error, mengirim', () => {
  const p = { requiresOrder: false };
  assert.equal(canSendTemplate({ hasTemplate: false, preview: p }), false);
  assert.equal(canSendTemplate({ hasTemplate: true, setupStatus: 'NOT_CONFIGURED', preview: p }), false);
  assert.equal(canSendTemplate({ hasTemplate: true, setupStatus: 'OUTDATED', preview: p }), false);
  assert.equal(canSendTemplate({ ...ready, preview: null }), false);
  assert.equal(canSendTemplate({ ...ready, preview: p, previewLoading: true }), false);
  assert.equal(canSendTemplate({ ...ready, preview: p, previewError: 'x' }), false);
  assert.equal(canSendTemplate({ ...ready, preview: p, sending: true }), false);
  assert.equal(previewNotice(p), null);
});

test('opsi template: hanya APPROVED non-AUTHENTICATION; belum READY nonaktif "Belum di-setup"', () => {
  const list = [
    { id: '1', name: 'a', language: 'id', category: 'UTILITY', status: 'APPROVED', setupStatus: 'READY' },
    { id: '2', name: 'b', language: 'id', category: 'UTILITY', status: 'APPROVED', setupStatus: 'NOT_CONFIGURED' },
    { id: '3', name: 'c', language: 'id', category: 'UTILITY', status: 'APPROVED', setupStatus: 'OUTDATED' },
    { id: '4', name: 'd', language: 'id', category: 'AUTHENTICATION', status: 'APPROVED', setupStatus: 'READY' },
    { id: '5', name: 'e', language: 'id', category: 'UTILITY', status: 'PENDING', setupStatus: 'NOT_CONFIGURED' },
    { id: '6', name: 'f', language: 'id', category: 'MARKETING', canConfigure: true, setupStatus: 'READY' },
  ];
  const o = buildTemplateOptions(list);
  assert.deepEqual(o.map((x) => x.value), ['1', '2', '3', '6']);
  assert.deepEqual(o.map((x) => x.disabled), [false, true, true, false]);
  assert.match(o[1].name, /Belum di-setup/);
  assert.equal(o[0].name, 'a (id)');
  assert.equal(templateDisabledReason({ setupStatus: 'READY' }), null);
  assert.equal(templateDisabledReason({ setupStatus: undefined }), 'Belum di-setup');
  assert.equal(isSelectableTemplate({ status: 'APPROVED', category: 'AUTHENTICATION' }), false);
  assert.equal(buildTemplateOptions([list[0]], true)[0].name, 'a (id) · UTILITY');
});

test('blocker FOLLOWUP_TEMPLATE_MAPPING_NOT_READY → teks Indonesia + tautan Atur variabel', () => {
  const cod = describeBlocker('FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-COD');
  assert.equal(cod.text, 'Variabel template Follow-up COD belum di-setup');
  assert.equal(cod.href, OFFICIAL_TEMPLATE_PATH);
  assert.equal(cod.linkLabel, 'Atur variabel');
  const tr = describeBlocker('FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-TRANSFER');
  assert.equal(tr.text, 'Variabel template Follow-up Transfer belum di-setup');
});
test('filter CONFIRMATION-* tetap bekerja; blocker mapping tidak ikut terbuang', () => {
  const out = filterBlockers([
    'FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-COD',
    'FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-COD',
    'FOLLOWUP_TEMPLATE_NOT_SET:FOLLOWUP-TRANSFER',
  ]);
  assert.deepEqual(out, [
    'FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-COD',
    'FOLLOWUP_TEMPLATE_NOT_SET:FOLLOWUP-TRANSFER',
  ]);
});
test('templateWarnings → teks banner', () => {
  assert.match(
    describeTemplateWarning('FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:FOLLOWUP-TRANSFER'),
    /Follow-up Transfer.*belum di-setup/
  );
  assert.equal(describeTemplateWarning('LAIN'), 'LAIN');
});

test('pemetaan kode error baru ke teks Indonesia', () => {
  const e = (code) => ({ response: { data: { data: { code } } } });
  assert.equal(everproErrorMessage(e('TEMPLATE_MAPPING_NOT_SET')), 'Variabel template belum di-setup.');
  assert.match(everproErrorMessage(e('ORDER_REQUIRED_FOR_TEMPLATE')), /order aktif/);
  assert.match(everproErrorMessage(e('TEMPLATE_VARIABLE_EMPTY')), /kosong/);
  assert.match(everproErrorMessage(e('WINDOW_CLOSED')), /24 jam/);
  assert.match(everproErrorMessage(e('INSUFFICIENT_CREDIT')), /Saldo/);
  assert.match(everproErrorMessage(e('TEMPLATE_PARAM_MISMATCH')), /variabel/);
});
test('TEMPLATE_VARIABLE_EMPTY menampilkan extra.variables', () => {
  const err = { response: { data: { data: { code: 'TEMPLATE_VARIABLE_EMPTY', extra: { variables: ['nama_kontak', 'kode_order'] } } } } };
  assert.deepEqual(everproErrorExtra(err).variables, ['nama_kontak', 'kode_order']);
  const msg = describeSendError('TEMPLATE_VARIABLE_EMPTY', everproErrorMessage(err), everproErrorExtra(err));
  assert.match(msg, /Nama kontak, Kode order/);
  assert.equal(describeSendError('WINDOW_CLOSED', 'x', {}), 'x');
  assert.equal(describeSendError('TEMPLATE_VARIABLE_EMPTY', 'm', null), 'm');
  assert.deepEqual(everproErrorExtra({}), {});
});
test('tautan setup hanya untuk OWNER/ADMIN dan error TEMPLATE_MAPPING_NOT_SET', () => {
  assert.equal(canOpenSetup('OWNER'), true);
  assert.equal(canOpenSetup('ADMIN'), true);
  assert.equal(canOpenSetup('CUSTOMER_SERVICE'), false);
  assert.equal(needsSetupLink('TEMPLATE_MAPPING_NOT_SET'), true);
  assert.equal(needsSetupLink('WINDOW_CLOSED'), false);
});

test('amplop NYATA: variables flat di data (ORDER_REQUIRED_FOR_TEMPLATE)', () => {
  const err = { response: { data: { success: false, message: 'Template ini butuh order aktif pada percakapan ini', data: { variables: ['kode_order'], code: 'ORDER_REQUIRED_FOR_TEMPLATE' } } } };
  const extra = everproErrorExtra(err);
  assert.deepEqual(extra.variables, ['kode_order']);
  assert.equal('code' in extra, false);
  assert.equal(
    describeSendError('ORDER_REQUIRED_FOR_TEMPLATE', everproErrorMessage(err), extra),
    'Template ini butuh order aktif pada percakapan ini (Kode order)'
  );
});
test('amplop NYATA: TEMPLATE_VARIABLE_EMPTY + templateId/purposes flat', () => {
  const err = { response: { data: { data: { variables: ['nama_kontak', 'kode_order'], templateId: 't1', purposes: ['FOLLOWUP-COD'], code: 'TEMPLATE_VARIABLE_EMPTY' } } } };
  const extra = everproErrorExtra(err);
  assert.deepEqual(extra.variables, ['nama_kontak', 'kode_order']);
  assert.equal(extra.templateId, 't1');
  assert.deepEqual(extra.purposes, ['FOLLOWUP-COD']);
  assert.match(describeSendError('TEMPLATE_VARIABLE_EMPTY', everproErrorMessage(err), extra), /\(Nama kontak, Kode order\)$/);
  assert.deepEqual(everproErrorExtra({ response: { data: { data: { code: 'X' } } } }), {});
});
