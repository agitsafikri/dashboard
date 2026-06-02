<script setup lang="ts">
interface propsInterface {
  data: any;
  request: any;
}

const props = withDefaults(defineProps<propsInterface>(), {
  data: {},
  request: {},
});

const emits = defineEmits(['setPage', 'setShow']);
const tempCurrent = ref(props.data.current_page);
const total = computed(() => props.data.last_page || 1);
const current = computed(() => tempCurrent.value || 1);
const getData = (value: number) => {
  const temp: number = Number(current.value) + value;
  if (temp > 0 && temp <= total.value) {
    tempCurrent.value = temp;
    emits('setPage', temp);
  }
};
const setPage = (value: any) => {
  tempCurrent.value = value;
  emits('setPage', value);
};

const pageDropdown = ref(false);
const pageShow = ref([10, 25, 50, 100]);
</script>

<template>
  <div class="pagination">
    <div class="pagination-note">
      Menampilkan
      <div
        class="pagination-show"
        @click.prevent="pageDropdown = !pageDropdown">
        <div
          v-if="pageDropdown"
          class="autocomplete-pagination"
          @mouseleave="pageDropdown = false">
          <div class="autocomplete-items">
            <div
              v-for="(item, index) in pageShow"
              :key="`paginationshow-${index}`"
              class="autocomplete-item"
              @click.prevent="emits('setShow', item)">
              {{ item }}
            </div>
          </div>
        </div>
        <span class="show-number">
          {{ props.data.from || 0 }} - {{ props.data.to || 0 }} dari
          {{ props.data.total || 0 }}
        </span>
      </div>
    </div>
    <hr class="w-p-100" />
    <div class="pagination-direction pagination-direction-mobile">
      <ButtonCustom
        class="w-min-140 w-max-140 h-30"
        :min-width="0"
        :color="current < 2 ? 'secondary' : 'neutral'"
        :with-padding="false"
        :icon="{
          name: 'arrow-left-2',
          color: 'black',
          size: 18,
          isActive: true,
          type: 'light',
        }"
        :disabled="current < 2"
        @click="getData(-1)"
        >Sebelumnya</ButtonCustom
      >

      <div
        :class="current === 1 ? 'pagination-card-selected' : ''"
        class="pagination-card cursor-pointer"
        @click.prevent="setPage(1)">
        <span>1</span>
      </div>
      <div v-if="current - 2 > 1" class="pagination-card">
        <span>...</span>
      </div>
      <div
        v-if="current - 1 > 1"
        class="pagination-card cursor-pointer"
        @click.prevent="setPage(current - 1)">
        <span>{{ current - 1 }}</span>
      </div>
      <div
        v-if="current !== 1 && current !== total"
        class="pagination-card cursor-pointer pagination-card-selected">
        <span>{{ current }}</span>
      </div>
      <div
        v-if="current + 1 < total"
        class="pagination-card cursor-pointer"
        @click.prevent="setPage(current + 1)">
        <span>{{ current + 1 }}</span>
      </div>
      <div v-if="current + 2 < total" class="pagination-card">
        <span>...</span>
      </div>
      <div
        v-if="total !== 1"
        :class="current === total ? 'pagination-card-selected' : ''"
        class="pagination-card cursor-pointer"
        @click.prevent="setPage(total)">
        <span>{{ total }}</span>
      </div>
      <ButtonCustom
        class="w-min-140 w-max-140 h-30"
        :min-width="0"
        :color="current >= total ? 'secondary' : 'neutral'"
        :with-padding="false"
        :with-right-icon="true"
        :icon="{
          name: 'arrow-right-2',
          color: 'black',
          size: 18,
          isActive: true,
          type: 'light',
        }"
        :disabled="current >= total"
        @click="getData(1)">
        <template #withRightIcon>Selanjutnya</template>
      </ButtonCustom>
    </div>
  </div>
</template>
