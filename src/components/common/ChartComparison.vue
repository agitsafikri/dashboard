<script setup lang="ts">
import { computed, PropType } from 'vue';

const props = defineProps({
  series: {
    type: Array as PropType<any[]>,
    required: true,
  },
  categories: {
    type: Array as PropType<string[]>,
    required: true,
  },
  height: {
    type: Number,
    default: 350,
  },
  colors: {
    type: Array as PropType<string[]>,
    default: () => ['#008FFB', '#00E396'],
  },
  showDataLabels: {
    type: Boolean,
    default: false,
  },
  isDualYAxis: {
    type: Boolean,
    default: true,
  },
});

const chartOptions = computed(() => {
  let yaxis: any = [];
  if (props.isDualYAxis && props.series.length > 1) {
    yaxis = [
      {
        axisTicks: { show: true },
        axisBorder: { show: true, color: props.colors[0] },
        labels: { style: { colors: props.colors[0] } },
        title: {
          text: props.series[0]?.name,
          style: { color: props.colors[0] },
        },
        tooltip: { enabled: true },
      },
      {
        opposite: true,
        axisTicks: { show: true },
        axisBorder: { show: true, color: props.colors[1] },
        labels: { style: { colors: props.colors[1] } },
        title: {
          text: props.series[1]?.name,
          style: { color: props.colors[1] },
        },
      },
    ];
  } else {
    yaxis = {
      axisTicks: { show: true },
      axisBorder: { show: true },
      title: { text: props.series[0]?.name },
    };
  }

  return {
    chart: {
      type: 'area',
      height: props.height,
      toolbar: { show: false },
      zoom: { enabled: false },
    },
    colors: props.colors,
    dataLabels: { enabled: props.showDataLabels },
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.7,
        opacityTo: 0.9,
        stops: [0, 90, 100],
      },
    },
    xaxis: {
      categories: props.categories,
      type: 'category',
      tooltip: { enabled: false },
      labels: {
        rotate: -45,
        rotateAlways: false,
      },
    },
    yaxis: yaxis,
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (y: number) => {
          if (typeof y !== 'undefined') {
            return y.toLocaleString('id-ID'); // Format number according to locale
          }
          return y;
        },
      },
    },
    legend: { horizontalAlign: 'left', offsetX: 40 },
  };
});
</script>

<template>
  <div class="chart-wrapper">
    <apexchart
      type="area"
      :height="height"
      :options="chartOptions"
      :series="series"></apexchart>
  </div>
</template>
