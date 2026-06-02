import { defineStore } from 'pinia';

export const useHeaderStore = defineStore('header-content', {
  state: () => ({
    title: '',
    buttonText: '',
    breadcrumb: [] as any,
  }),

  actions: {
    setTitle(val: string) {
      this.title = val;
    },
    setButtonText(val: string) {
      this.buttonText = val;
    },
    setBreadcrumb(val: any) {
      this.breadcrumb = val;
    },
  },
});
