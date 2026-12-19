<script setup lang="ts">
import {
  describeBlocker,
  filterBlockers,
  PROVIDER_LABEL,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';

interface Props {
  visible: boolean;
  target: 'GOWA' | 'EVERPRO';
  workspaceName: string;
  /** nomor tujuan yang sudah diformat */
  targetNumber: string;
  blockers: string[];
  loading: boolean;
}
const props = defineProps<Props>();
const emits = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
  (e: 'goto', section: 'channel' | 'binding'): void;
}>();

const router = useRouter();
const goHref = (href: string) => {
  emits('close');
  router.push(href);
};

const activeBlockers = computed(() => filterBlockers(props.blockers));
const blocked = computed(
  () => props.target === 'EVERPRO' && activeBlockers.value.length > 0
);
const items = computed(() =>
  activeBlockers.value.map((code) => ({ code, ...describeBlocker(code) }))
);
</script>

<template>
  <Modal
    :visible="visible"
    size="medium"
    position="center"
    @close-modal="emits('close')">
    <template #header="{ class: cls }">
      <div :class="cls">
        <span class="fw-bold">
          Pindah ke {{ PROVIDER_LABEL[target] }}
        </span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls" class="p-16 switch-modal">
        <p>
          Semua pesan keluar (agent, bot, follow-up) workspace
          <b>{{ workspaceName }}</b> akan dikirim dari
          <b>{{ targetNumber || 'nomor tujuan' }}</b> via
          <b>{{ PROVIDER_LABEL[target] }}</b
          >. Pesan yang masuk ke nomor lama tetap tersimpan tetapi tidak
          dibalas bot.
        </p>
        <div
          v-if="blocked"
          role="alert"
          class="blockers p-12 m-8-top"
          data-test="switch-blockers">
          <p class="fw-bold m-8-bottom">
            Belum bisa pindah. Lengkapi hal berikut:
          </p>
          <ul>
            <li v-for="b in items" :key="b.code">
              {{ b.text }}
              <a
                v-if="b.href"
                :href="b.href"
                class="primary m-4-left"
                data-test="blocker-link"
                @click.prevent="goHref(b.href)">
                {{ b.linkLabel || 'Buka pengaturan' }}
              </a>
              <a
                v-else
                href="#"
                class="primary m-4-left"
                @click.prevent="emits('goto', b.section)">
                Perbaiki
              </a>
            </li>
          </ul>
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          :disabled="loading"
          @click="emits('close')">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          :loading="loading"
          :disabled="blocked"
          @click="emits('confirm')">
          <span>Pindahkan</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.blockers {
  background: #fff4e5;
  border: 1px solid #f0c27b;
  border-radius: 6px;
}
.blockers ul {
  margin: 0;
  padding-left: 18px;
}
</style>
