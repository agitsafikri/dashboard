<script setup lang="ts">
import { RouterView } from 'vue-router';
useHead({
  title: 'Saktiform',
  meta: [{ name: 'description', content: 'Saktiform' }],
});
</script>

<template>
  <Alert />
  <RouterView />
</template>
