export const useResponsiveStore = defineStore('responsiveStore', {
  state: () => {
    return {
      isMobile: screen.width <= 800 ? true : false,
    };
  },
  actions: {
    setWidth(val: number) {
      this.isMobile = val <= 800 ? true : false;
    },
  },
});
