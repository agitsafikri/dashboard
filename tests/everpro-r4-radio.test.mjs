import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isProviderChecked } from '../src/modules/pengaturan/workspace-management/whatsapp/labels.ts';

test('isProviderChecked mengikuti provider aktif, dua arah', () => {
  assert.equal(isProviderChecked('GOWA', 'GOWA'), true);
  assert.equal(isProviderChecked('GOWA', 'EVERPRO'), false);
  assert.equal(isProviderChecked('EVERPRO', 'EVERPRO'), true);
  assert.equal(isProviderChecked('EVERPRO', 'GOWA'), false);
  assert.equal(isProviderChecked(undefined, 'GOWA'), false);
});

test('ChannelCard: radio dikembalikan ke state store & tanpa name bersama', () => {
  const src = readFileSync(
    new URL('../src/modules/pengaturan/workspace-management/whatsapp/components/ChannelCard.vue', import.meta.url),
    'utf8'
  );
  assert.match(src, /\.checked = isActive\.value/);
  assert.doesNotMatch(src, /:name="`provider-active`"/);
  assert.match(src, /@change="handleActivate"/);
});
