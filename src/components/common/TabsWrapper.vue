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
  <div class="tabs">
    <!-- <SelectCustom
			v-if="resposiveStore.isMobile"
			:show="showSelect === 'tab-content'"
			:list="props.tabs"
			:ro-value="selectedTitle"
			@mouseleave="showSelect.value = null"
			@on-click="showSelect = 'tab-content'"
			@select="tabChange($event)"
		>
			<template #autocompleteitem="prop">
				{{ prop.data.title }}
			</template>
		</SelectCustom> -->
    <ul class="tabs-list">
      <li
        v-for="tab in props.tabs"
        :key="tab.title"
        :class="tab.title === selectedTitle ? 'selected' : ''"
        @click="tabChange(tab)">
        {{ tab.title }}
      </li>
    </ul>
  </div>
</template>
