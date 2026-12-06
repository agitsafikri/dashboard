<script setup lang="ts">
import {
  dismissWorkspaceAlert,
  workspaceAlerts,
} from '~/modules/pengaturan/workspace-management/whatsapp/utils/useWorkspaceEvents';

const router = useRouter();
</script>

<template>
  <div v-if="workspaceAlerts.items.length" class="ws-alert-wrap">
    <div
      v-for="a in workspaceAlerts.items"
      :key="a.key"
      class="ws-alert"
      :class="a.level"
      :role="a.level === 'info' ? 'status' : 'alert'"
      :data-test="`ws-alert-${a.type}`">
      <span class="msg">{{ a.message }}</span>
      <a
        v-if="a.link"
        href="#"
        class="act"
        @click.prevent="router.push(a.link)">
        Buka pengaturan
      </a>
      <button
        type="button"
        class="close"
        aria-label="Tutup peringatan"
        @click="dismissWorkspaceAlert(a.key)">
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
.ws-alert-wrap {
  position: sticky;
  top: 0;
  z-index: 50;
}
.ws-alert {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  font-size: 13px;
}
.ws-alert.danger {
  background: #fdecea;
  color: #b71c1c;
}
.ws-alert.warning {
  background: #fff4e5;
  color: #8a5300;
}
.ws-alert.info {
  background: #e8f1fd;
  color: #0b4a99;
}
.msg {
  flex: 1;
}
.act {
  text-decoration: underline;
  color: inherit;
  white-space: nowrap;
}
.close {
  background: none;
  border: 0;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  color: inherit;
}
</style>
