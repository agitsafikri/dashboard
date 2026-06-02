import { useResponsiveStore } from '~/stores/responsiveStore';
import { useSidebarStore } from '~/stores/sidebarStore';
// import { useResourceStore } from '~/modules/auth/store/authStore';
const sidebarStore = useSidebarStore();
// const resourceStore = useResourceStore();
export const activeSidebar = (router: any) => {
  const responsiveStore = useResponsiveStore();
  const isActive = ref('');

  // const onChangeMenu = (values: any) => {
  //   sidebarStore.setActiveMenu(values);
  //   router.push({
  //     path: values.path,
  //   });
  // };

  const updateScreen = () => {
    responsiveStore.setWidth(window.innerWidth);
  };
  onMounted(() => {
    window.addEventListener('resize', updateScreen);
  });

  return {
    isActive,
    sidebarStore,
  };
};
