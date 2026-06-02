<script setup lang="ts">
import plus from 'icons/Plus.vue';
const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits(['close', 'submited']);
const route = useRoute();
const idWorkspace = route.params.id as string;
const userStore = useUserStore();
const workspaceStore = useWorkspaceStore();
const selectedUsers = ref<any[]>([]);
const loading = ref<string | null>(null);

const submitData = async () => {
  // submit data
  loading.value = 'submit-data';
  const payload = {
    accountId: selectedUsers.value.map((u: any) => u.value),
  };
  const response = await workspaceStore.onStoreWorkspaceAccount(
    idWorkspace,
    payload
  );
  if (response.success) {
    closeModal();
    emit('submited');
  }
  loading.value = null;
};

const closeModal = () => {
  emit('close');
};

const handleSelectUser = (item: any) => {
  const exists = selectedUsers.value.find((u: any) => u.value === item.value);
  if (!exists) {
    selectedUsers.value.push(item);
  }
};

const removeUser = (index: number) => {
  selectedUsers.value.splice(index, 1);
};

onMounted(() => {
  userStore.getAvailableUsers();
});
</script>

<template>
  <Modal class="form-modal" size="medium" :visible="visible">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" />
        <span class="fw-bold">Tambah User</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <MultipleSelectCustom
          label="User"
          field-id="user"
          field-name="user"
          placeholder="Pilih User"
          :list="userStore.availableUsers"
          :selected="selectedUsers"
          @select="handleSelectUser($event)"
          @on-remove="removeUser($event)" />
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal()"
          :loading="loading === 'submit-data'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="submitData"
          :loading="loading === 'submit-data'">
          <span>Tambah</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
