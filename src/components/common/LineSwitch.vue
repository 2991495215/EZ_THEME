<template>
  <a class="line-switch toolbar-menu-trigger" href="https://auto-net.zinc.run/?manual" referrerpolicy="no-referrer"
    :title="$t('common.switchLine')" :aria-label="$t('common.switchLine')">
    <IconRoute :size="22" aria-hidden="true" />
  </a>
</template>

<script setup>
import { IconRoute } from '@tabler/icons-vue';
</script>

<style scoped>
.line-switch {
  box-sizing: border-box;
}
.line-switch:is(:hover, :focus-visible) {
  color: var(--theme-color);
  border-color: var(--theme-color);
  background: rgba(var(--theme-color-rgb), .1);
}
</style>
