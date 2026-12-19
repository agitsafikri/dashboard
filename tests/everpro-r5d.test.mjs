import test from 'node:test';
import assert from 'node:assert/strict';
import {
  variableSummaryOf,
  VARIABLE_SUMMARY_TOOLTIP,
} from '../src/modules/template-official/logic.ts';

const t = (h, b, buttons) => ({
  headerParamCount: h,
  bodyParamCount: b,
  buttons,
});

test('0/2/1 → Header 0 · Isi 2 · Tombol 1', () => {
  const s = variableSummaryOf(t(0, 2, [{ count: 1 }]));
  assert.equal(s.text, 'Header 0 · Isi 2 · Tombol 1');
  assert.equal(s.empty, false);
  assert.deepEqual(s.parts.map((p) => p.count), [0, 2, 1]);
});

test('0/0/0 → Tanpa variabel', () => {
  const s = variableSummaryOf(t(0, 0, []));
  assert.equal(s.text, 'Tanpa variabel');
  assert.equal(s.empty, true);
});

test('1/1/0 → Header 1 · Isi 1 · Tombol 0', () => {
  const s = variableSummaryOf(t(1, 1, [{ count: 0 }]));
  assert.equal(s.text, 'Header 1 · Isi 1 · Tombol 0');
});

test('buttons null/undefined/kosong dihitung 0', () => {
  assert.equal(variableSummaryOf(t(0, 3, null)).text, 'Header 0 · Isi 3 · Tombol 0');
  assert.equal(variableSummaryOf(t(0, 3, undefined)).text, 'Header 0 · Isi 3 · Tombol 0');
  assert.equal(variableSummaryOf(t(0, 3, [])).text, 'Header 0 · Isi 3 · Tombol 0');
  assert.equal(variableSummaryOf({}).text, 'Tanpa variabel');
});

test('jumlah tombol lebih dari satu dijumlahkan', () => {
  const s = variableSummaryOf(t(0, 0, [{ count: 1 }, { count: 2 }, {}]));
  assert.equal(s.text, 'Header 0 · Isi 0 · Tombol 3');
});

test('tooltip', () => {
  assert.equal(
    VARIABLE_SUMMARY_TOOLTIP,
    'Jumlah variabel {{n}} di Header, Isi pesan, dan Tombol template ini',
  );
});
