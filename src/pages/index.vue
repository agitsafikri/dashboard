<script setup lang="ts">
import moment from 'moment';
import BaseHighlightCard from '~/components/common/BaseHighlightCard.vue';
import ChartComparison from '~/components/common/ChartComparison.vue';
import DateRangePicker from '~/components/common/DateRangePicker.vue';

const workspaceStores = useWorkspaceStore();
const authStore = useAuthStore();
const responsiveStores = useResponsiveStore();
const workspaceId = ref(authStore.user.activeWorkspace.id);

const chartData = ref([
  {
    date: '',
    jumlahOrder: 0,
    jumlahBayar: 0,
  },
]);

const categories = computed(() => chartData.value.map((item) => item.date));
const series = computed(() => [
  {
    name: 'Total Order',
    data: chartData.value.map((item) => item.jumlahOrder),
  },
  {
    name: 'Total Bayar',
    data: chartData.value.map((item) => item.jumlahBayar),
  },
]);

const dateRange = ref({
  start: moment().startOf('month').format('YYYY-MM-DD HH:mm:ss'),
  end: moment().endOf('month').format('YYYY-MM-DD HH:mm:ss'),
});

const highlightData = ref([
  { title: 'Total Order', value: 0, color: 'primary' },
  { title: 'Total Bayar', value: 0, color: 'primary' },
  { title: 'Rasio Bayar', value: '0%', color: 'primary' },
  { title: 'Unpaid Order', value: 0, color: 'danger' }, // Example of different color/styling if needed
]);

const getDashboardMatrix = async () => {
  try {
    const response = await workspaceStores.onGetDashboardMatrix(
      workspaceId.value,
      {
        startDate: dateRange.value.start,
        endDate: dateRange.value.end,
      }
    );
    if (response.success) {
      highlightData.value = [
        {
          title: 'Total Order',
          value: response.data.totalOrder,
          color: 'primary',
        },
        {
          title: 'Total Bayar',
          value: response.data.totalBayar,
          color: 'primary',
        },
        {
          title: 'Rasio Bayar',
          value: response.data.rasioBayar,
          color: 'primary',
        },
        {
          title: 'Unpaid Order',
          value: response.data.unpaidOrder,
          color: 'danger',
        },
      ];
    }
  } catch (error) {
    console.log(error);
  }
};

const getDashboardChart = async () => {
  try {
    const response = await workspaceStores.onGetDashboardOrder(
      workspaceId.value,
      {
        startDate: dateRange.value.start,
        endDate: dateRange.value.end,
      }
    );
    if (response.success) {
      chartData.value = response.data;
    }
  } catch (error) {
    console.log(error);
  }
};

watch(
  dateRange,
  () => {
    getDashboardMatrix();
    getDashboardChart();
  },
  { deep: true }
);

onMounted(() => {
  getDashboardMatrix();
  getDashboardChart();
});
</script>

<template>
  <DashboardContent>
    <div>
      <div
        class="m-16-bottom"
        :class="responsiveStores.isMobile ? 'w-p-100' : 'w-p-35'">
        <div>
          <p class="d-block m-8-bottom fw-bold">Periode Data</p>
          <!--
            `required` bukan soal validasi di sini, melainkan menyembunyikan
            tombol pengosong: seluruh angka beranda dihitung dari rentang ini,
            dan watcher di bawah membaca `dateRange.value.start` tanpa penjaga
            — rentang kosong akan melemparkan error, bukan menampilkan
            "semua waktu". Karena itu daftar pintasannya juga tanpa
            "Semua Periode".
          -->
          <DateRangePicker
            class="w-p-100"
            v-model="dateRange"
            calendarMode="dateTime"
            with-shortcuts
            required
            :columns="responsiveStores.isMobile ? 1 : 2" />
        </div>
      </div>

      <div
        class="card p-16-y p-24-x white-bg border-radius-8 border-1-solid-neutral">
        <h3 class="m-16-bottom primary">Transaksi Pesanan</h3>

        <div class="d-grid grid-template-columns-4 gap-16 m-24-bottom">
          <BaseHighlightCard
            v-for="(item, index) in highlightData"
            :key="index"
            :title="item.title"
            :value="item.value"
            :value-color="item.color">
          </BaseHighlightCard>
        </div>

        <ChartComparison
          :series="series"
          :categories="categories"
          :colors="['#008FFB', '#00E396']"
          :height="350" />
      </div>
    </div>
  </DashboardContent>
</template>

<style scoped>
.d-grid {
  display: grid;
}
.grid-template-columns-4 {
  grid-template-columns: repeat(4, 1fr);
}
@media (max-width: 768px) {
  .grid-template-columns-4 {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 480px) {
  .grid-template-columns-4 {
    grid-template-columns: 1fr;
  }
}
</style>

<route lang="yaml">
name: beranda
meta:
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Dashboard
      route: null
</route>
