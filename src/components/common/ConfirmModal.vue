<script setup lang="ts">
import alertOutline from 'icons/AlertOutline.vue'
interface propsInterface {
  title: string;
  action: string;
  actionVerb: string;
  nextStatus: string;
  variable: string;
  visible: boolean;
  loading: boolean;
  showTooltip: boolean;
}
const props = withDefaults(defineProps<propsInterface>(), {
  title: '',
  action: '',
  actionVerb: '',
  nextStatus: '',
  variable: '',
  visible: false,
  loading: false,
  showTooltip: false,
});
const emits = defineEmits(['closeModal', 'onAction']);
</script>

<template>
  <Modal
    :visible="props.visible"
    size="medium"
    position="center"
    @close-modal="emits('closeModal')">
    <template #header>
      <p class="fw-500 fz-px-16">{{ props.action }} {{ props.title }}</p>
    </template>
    <template #content>
      <div class="p-20 w-400">
        <div class="text-align-left">
          Apakah anda yakin ingin <b>{{ props.actionVerb }}</b>
          {{ props.title.toLowerCase() }}
        </div>
        <div
          v-if="!props.showTooltip"
          class="text-align-left p-20 bg-warning m-20-top d-flex align-items-center justify-content-center">
          <div>
            <alert-outline class="m-8-right warning" />
          </div>
          <div class="m-10-left">
            <slot name="tooltip" />
          </div>
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-end align-items-center">
        <ButtonCustom
          color="secondary"
          class="m-10-right"
          :loading="props.loading"
          @click="emits('closeModal')">
          Batal
        </ButtonCustom>
        <ButtonCustom class="w-80" :loading="props.loading" @click="emits('onAction')">
          <span class="color-white">Ya</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
