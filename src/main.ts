import { createApp } from 'vue';
import { createHead } from '@vueuse/head';
import VueApexCharts from 'vue3-apexcharts';
import '@/styles/index.scss';
import { moduleConfig } from './auth';
import App from './App.vue';
import 'v-calendar/style.css';
import VueDatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css';

const head = createHead();
let app = createApp(App);
app.use(head);
app.use(VueApexCharts);
app.component('VueDatePicker', VueDatePicker);

moduleConfig(app).then((config) => {
  app = config.app;
  // config.router.isReady().then(async () => {
  //   const { registerSW } = await import('virtual:pwa-register')
  //   registerSW({ immediate: true })
  // })
  app.mount('#app');
});
