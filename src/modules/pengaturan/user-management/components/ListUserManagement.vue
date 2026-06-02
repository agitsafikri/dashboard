<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';
import eye from 'icons/Eye.vue';
import eyeOff from 'icons/EyeOff.vue';
import lockReset from 'icons/LockReset.vue';
import { removeSnakeCase, convertSentenceCase } from '~/functions/formater';

const responsiveStore = useResponsiveStore();
const userStore = useUserStore();
const workspaceStore = useWorkspaceStore();
const alertStore = useAlertStore();
const columns = [
  {
    label: 'Nama',
    fieldName: 'nama',
    isSortable: false,
    class: 'primary fw-bold',
  },
  {
    label: 'Role',
    fieldName: 'role',
    isSortable: true,
    class: 'text-align-center',
  },
  {
    label: 'Username',
    fieldName: 'username',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: 'Workspace',
    fieldName: 'workspaces',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: '',
    fieldName: 'action',
    isSortable: false,
    class: 'w-200',
  },
];
const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const request = reactive({
  page: 1,
  show: 10,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
});
const selectedIds = ref<(number | string)[]>([]);
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const selectedWorkspaces: Ref<any> = ref([]);
const roValueRole = ref('');

const formResetPassword = reactive({
  newPassword: '',
  confirmPassword: '',
});
const infoResetPassword = reactive({
  newPassword: { type: 'info', message: '' },
  confirmPassword: { type: 'info', message: '' },
});

const closeModal = () => {
  modal.value = null;
  loading.value = null;
  selectedWorkspaces.value = [];
  roValueRole.value = '';
};

const openModal = (type: string, item = initUser()) => {
  modal.value = type;
  if (
    type === 'add' ||
    type === 'edit' ||
    type === 'delete' ||
    type === 'edit-confirm' ||
    type === 'reset-password-confirm'
  ) {
    if (type === 'edit') getDetail(item);
    else userStore.item = { ...item };
    userStore.resetInfo();
  }
};

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getData = async () => {
  loading.value = 'get-data';
  const response = await userStore.onIndex(request);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  loading.value = null;
};

const getRoles = async () => {
  loading.value = 'get-roles';
  await userStore.getRoles();
  loading.value = null;
};

const getDetail = async (item: any) => {
  loading.value = 'get-detail';
  await userStore.onDetail(item.id);

  roValueRole.value = userStore.item.role
    ? convertSentenceCase(removeSnakeCase(item.role))
    : '';
  userStore.item.idWorkspaces = userStore.item.workspaces.map(
    (item: any) => item.id
  );
  selectedWorkspaces.value = userStore.item.workspaces.map((item: any) => ({
    value: item.id,
    name: item.namaWorkspace,
  }));
  loading.value = null;
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);
const setSelect = (ids: (number | string)[]) => {
  selectedIds.value = ids;
};

const handleSelectRole = (selected: any) => {
  userStore.item.role = selected.value;
  roValueRole.value = selected.name;
};

const handleSelectWorkspace = (selected: any) => {
  userStore.item.idWorkspaces = [
    ...userStore.item.idWorkspaces,
    selected.value,
  ];
  selectedWorkspaces.value = [...selectedWorkspaces.value, selected];
};

const removeWorkspace = (id: any) => {
  userStore.item.idWorkspaces = userStore.item.idWorkspaces.filter(
    (item: any) => item !== id
  );
  selectedWorkspaces.value = selectedWorkspaces.value.filter(
    (item: any) => item.value !== id
  );
};

const validateData = () => {
  let error = 0;
  let validation: any = {
    nama: {
      label: 'Nama',
      required: true,
      minLength: 3,
    },
    username: {
      label: 'Username',
      required: true,
      minLength: 3,
    },
    role: {
      label: 'Role',
      required: true,
    },
    idWorkspaces: {
      label: 'Workspace',
      required: true,
      minItems: 1,
    },
  };

  if (modal.value === 'add') {
    validation = {
      ...validation,
      password: {
        label: 'Password',
        required: true,
        minLength: 6,
      },
      confirmPassword: {
        label: 'Konfirmasi Password',
        required: true,
        sameWith: 'password',
      },
    };
  }

  error += validateForm(validation, userStore.item, userStore.info);

  return error;
};

const submitData = async () => {
  loading.value = 'submit-data';
  const errors = validateData();
  if (errors > 0) {
    loading.value = null;
    alertStore.setAlert(
      'Terdapat data yang belum valid. Silakan periksa kembali',
      'danger'
    );
    return;
  }
  let payload: any = { ...userStore.item };
  if (modal.value === 'add') delete payload.id;
  const response = await userStore.onStore(payload);
  if (response.success) {
    closeModal();
    getData();
  }
  loading.value = null;
};

const deleteData = async () => {
  loading.value = 'delete-data';
  const response = await userStore.onDelete(userStore.item.id);
  if (response.success) {
    closeModal();
    getData();
  }
  loading.value = null;
};

const deleteBulk = async () => {
  loading.value = 'delete-bulk';
  const response = await userStore.onDeleteBulk(selectedIds.value);
  if (response.success) {
    closeModal();
    getData();
  }
  loading.value = null;
};

const validateResetPassword = () => {
  let error = 0;
  let validation: any = {
    newPassword: {
      label: 'Password',
      required: true,
      minLength: 6,
    },
    confirmPassword: {
      label: 'Konfirmasi Password',
      required: true,
      sameWith: 'newPassword',
    },
  };

  error += validateForm(validation, formResetPassword, infoResetPassword);

  return error;
};

const submitResetPassword = async () => {
  loading.value = 'submit-reset-password';
  const errors = validateResetPassword();
  if (errors > 0) {
    loading.value = null;
    alertStore.setAlert(
      'Terdapat data yang belum valid. Silakan periksa kembali',
      'danger'
    );
    return;
  }
  let payload: any = { ...formResetPassword };
  payload.id = userStore.item.id;
  delete payload.confirmPassword;
  const response = await userStore.onResetPassword(payload);
  if (response.success) {
    closeModal();
    getData();
  }
  loading.value = null;
};

onMounted(() => {
  getData();
  getRoles();
  workspaceStore.onList();
});
</script>

<template>
  <Modal
    class="confirm-modal"
    v-if="modal === 'edit-confirm' || modal === 'reset-password-confirm'"
    :visible="modal === 'edit-confirm' || modal === 'reset-password-confirm'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <squareEditOutline
          class="m-8-right secondary"
          v-if="modal === 'edit-confirm'" />
        <lockReset
          class="m-8-right secondary"
          v-if="modal === 'reset-password-confirm'" />
        <span class="fw-bold">{{
          modal === 'edit-confirm' ? 'Ubah User' : 'Reset Password'
        }}</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >{{
            modal === 'edit-confirm'
              ? 'Apakah anda yakin ingin mengubah user'
              : 'Apakah anda yakin ingin mereset password'
          }}
          <strong>{{ userStore.item.nama }}</strong
          >?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="danger" @click="closeModal">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="
            openModal(
              modal === 'edit-confirm' ? 'edit' : 'reset-password',
              userStore.item
            )
          ">
          <span>Ya</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="delete-modal"
    v-if="modal === 'delete'"
    :visible="modal === 'delete'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus User</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin menghapus
          <strong>{{ userStore.item.nama }}</strong
          >?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="primary"
          @click="closeModal"
          :disabled="loading === 'delete-data'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="danger"
          @click="deleteData"
          :loading="loading === 'delete-data'">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="delete-modal"
    v-if="modal === 'delete-bulk'"
    :visible="modal === 'delete-bulk'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus User</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span> Apakah anda yakin ingin menghapus user-user dibawah ini? </span>
        <ul style="list-style: none; margin: 0; padding: 0">
          <li v-for="id in selectedIds" :key="id">
            <strong>{{
              userStore.items.find((item: any) => item.id === id).nama
            }}</strong>
          </li>
        </ul>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="primary"
          @click="closeModal"
          :disabled="loading === 'delete-bulk'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="danger"
          @click="deleteBulk"
          :loading="loading === 'delete-bulk'">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="form-modal"
    v-if="modal === 'add' || modal === 'edit'"
    size="medium"
    :visible="modal === 'add' || modal === 'edit'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" v-if="modal === 'add'" />
        <squareEditOutline class="m-8-right primary" v-else />
        <span class="fw-bold"
          >{{ modal === 'add' ? 'Tambah' : 'Ubah' }} User</span
        >
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          label="Nama"
          field-id="nama"
          field-name="nama"
          required
          v-model="userStore.item.nama"
          :message-type="userStore.info.nama.type"
          :message="userStore.info.nama.message"
          placeholder="Nama" />
        <InputCustom
          label="Username"
          field-id="username"
          field-name="username"
          required
          v-model="userStore.item.username"
          :message-type="userStore.info.username.type"
          :message="userStore.info.username.message"
          placeholder="Username" />
        <InputCustom
          v-if="modal === 'add'"
          label="Password"
          field-id="password"
          field-name="password"
          :type="showPassword ? 'text' : 'password'"
          required
          v-model="userStore.item.password"
          :message-type="userStore.info.password.type"
          :message="userStore.info.password.message"
          placeholder="Password">
          <template #suffix-icon="{ class: cls }" v-if="!showPassword">
            <eye :class="cls" @click="showPassword = !showPassword" />
          </template>
          <template #suffix-icon="{ class: cls }" v-else>
            <eye-off :class="cls" @click="showPassword = !showPassword" />
          </template>
        </InputCustom>
        <InputCustom
          v-if="modal === 'add'"
          label="Konfirmasi Password"
          field-id="confirm-password"
          field-name="confirm-password"
          :type="showConfirmPassword ? 'text' : 'password'"
          required
          v-model="userStore.item.confirmPassword"
          :message-type="userStore.info.confirmPassword.type"
          :message="userStore.info.confirmPassword.message"
          placeholder="Password">
          <template #suffix-icon="{ class: cls }" v-if="!showConfirmPassword">
            <eye
              :class="cls"
              @click="showConfirmPassword = !showConfirmPassword" />
          </template>
          <template #suffix-icon="{ class: cls }" v-else>
            <eye-off
              :class="cls"
              @click="showConfirmPassword = !showConfirmPassword" />
          </template>
        </InputCustom>
        <SelectCustom
          label="Role"
          field-id="role"
          field-name="role"
          placeholder="Pilih Role"
          :ro-value="roValueRole"
          :selected="userStore.item.role"
          :list="userStore.availableRoles"
          required
          :message-type="userStore.info.role.type"
          :message="userStore.info.role.message"
          @select="handleSelectRole($event)" />
        <MultipleSelectCustom
          label="Workspace"
          field-id="Pilih Workspace"
          field-name="Pilih Workspace"
          placeholder="Cari Workspace"
          with-message
          :message-type="userStore.info.idWorkspaces.type"
          :message="userStore.info.idWorkspaces.message"
          :list="workspaceStore.availableWorkspaces"
          :selected="selectedWorkspaces"
          @select="handleSelectWorkspace($event)"
          @on-remove="removeWorkspace($event)" />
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
          <span>{{ modal === 'add' ? 'Tambah' : 'Ubah' }}</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <Modal
    class="form-modal"
    v-if="modal === 'reset-password'"
    size="medium"
    :visible="modal === 'reset-password'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <lockReset class="m-8-right secondary" />
        <span class="fw-bold">Reset Password</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          label="Password"
          field-id="password"
          field-name="password"
          :type="showPassword ? 'text' : 'password'"
          required
          v-model="formResetPassword.newPassword"
          :message-type="infoResetPassword.newPassword.type"
          :message="infoResetPassword.newPassword.message"
          placeholder="Password">
          <template #suffix-icon="{ class: cls }" v-if="!showPassword">
            <eye :class="cls" @click="showPassword = !showPassword" />
          </template>
          <template #suffix-icon="{ class: cls }" v-else>
            <eye-off :class="cls" @click="showPassword = !showPassword" />
          </template>
        </InputCustom>
        <InputCustom
          label="Konfirmasi Password"
          field-id="confirm-password"
          field-name="confirm-password"
          :type="showConfirmPassword ? 'text' : 'password'"
          required
          v-model="formResetPassword.confirmPassword"
          :message-type="infoResetPassword.confirmPassword.type"
          :message="infoResetPassword.confirmPassword.message"
          placeholder="Password">
          <template #suffix-icon="{ class: cls }" v-if="!showConfirmPassword">
            <eye
              :class="cls"
              @click="showConfirmPassword = !showConfirmPassword" />
          </template>
          <template #suffix-icon="{ class: cls }" v-else>
            <eye-off
              :class="cls"
              @click="showConfirmPassword = !showConfirmPassword" />
          </template>
        </InputCustom>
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
          @click="submitResetPassword"
          :loading="loading === 'submit-reset-password'">
          <span>Reset Password</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="userStore.items"
    :is-with-checkbox="true"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @set-page="setPage"
    @set-show="setShow"
    @set-select="setSelect"
    @set-select-all="setSelect">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            color="primary"
            :disabled="loading !== null"
            @click="openModal('add')">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah User</span>
          </ButtonCustom>
          <ButtonCustom
            type="outline"
            color="danger"
            :disabled="selectedIds.length === 0 || loading !== null"
            @click="openModal('delete-bulk')">
            <deleteOutline />
            <span v-if="!responsiveStore.isMobile">Hapus</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #role="props">
      <span>{{ convertSentenceCase(removeSnakeCase(props.row.role)) }}</span>
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <squareEditOutline
          class="cursor-pointer primary"
          @click="openModal('edit-confirm', props.row)" />
        <lockReset
          class="cursor-pointer secondary"
          @click="openModal('reset-password-confirm', props.row)" />
        <deleteOutline
          class="cursor-pointer danger"
          @click="openModal('delete', props.row)" />
      </div>
    </template>
  </Table>
</template>
