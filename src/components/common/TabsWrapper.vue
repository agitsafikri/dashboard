<script setup lang="ts">
export type Ttab = {
  title: string;
  value: string;
};
type Tprops = {
  preSelectedTitle: string;
  tabs: Ttab[];
};

const props = withDefaults(defineProps<Tprops>(), {
  preSelectedTitle: '',
  tabs: () => [],
});

const emits = defineEmits(['tabChange']);

// const { showSelect } = useSelect();
// const resposiveStore = useResponsiveStore();
const selectedTitle: Ref<string> = ref('');

onMounted((): void => {
  selectedTitle.value = props.preSelectedTitle
    ? props.tabs.find((tab) => tab.title === props.preSelectedTitle)!.title
    : props.tabs[0].title;
});

const tabChange = (tab: Ttab): void => {
  selectedTitle.value = tab.title;
  emits('tabChange', tab.value);
};
</script>

<template>
  <div class="d-flex">
    <ButtonCustom
      v-for="(tab, index) in props.tabs"
      :key="tab.title"
      color="primary"
      :type="tab.title === selectedTitle ? '' : 'outline'"
      :style="{
        borderRadius: index === 0 ? '6px 0 0 6px' : index === props.tabs.length - 1 ? '0 6px 6px 0' : '0',
        marginRight: index < props.tabs.length - 1 ? '-1px' : '0',
      }"
      @click="tabChange(tab)">
      {{ tab.title }}
    </ButtonCustom>
  </div>
</template>
