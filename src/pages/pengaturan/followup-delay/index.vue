<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <GeneralFollowupSetting />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-followup-delay
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Delay Follow-up
      route: null
</route>
