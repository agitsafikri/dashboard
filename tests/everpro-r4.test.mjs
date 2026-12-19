import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PURPOSES,
  PURPOSE_LABEL,
  filterBlockers,
  describeBlocker,
} from '../src/modules/pengaturan/workspace-management/whatsapp/labels.ts';

test('PURPOSES hanya follow-up COD & Transfer', () => {
  assert.deepEqual(PURPOSES, ['FOLLOWUP-COD', 'FOLLOWUP-TRANSFER']);
  assert.deepEqual(Object.keys(PURPOSE_LABEL).sort(), [...PURPOSES].sort());
});

test('filterBlockers mengabaikan blocker CONFIRMATION-*', () => {
  const out = filterBlockers([
    'FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-COD',
    'FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-TRANSFER',
    'FOLLOWUP_TEMPLATE_NOT_SET:FOLLOWUP-COD',
    'EVERPRO_DEVICE_INACTIVE',
  ]);
  assert.deepEqual(out, [
    'FOLLOWUP_TEMPLATE_NOT_SET:FOLLOWUP-COD',
    'EVERPRO_DEVICE_INACTIVE',
  ]);
  assert.deepEqual(
    filterBlockers(['FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-COD']),
    []
  );
  assert.deepEqual(filterBlockers(undefined), []);
});

test('blocker FOLLOWUP tetap berlabel', () => {
  assert.match(
    describeBlocker('FOLLOWUP_TEMPLATE_NOT_SET:FOLLOWUP-TRANSFER').text,
    /Follow-up Transfer/
  );
});
