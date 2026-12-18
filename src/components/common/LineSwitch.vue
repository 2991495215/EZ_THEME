<template>
  <a class="line-switch" href="https://auto-net.zinc.run/?manual" referrerpolicy="no-referrer"
    :title="$t('common.switchLine')" :aria-label="$t('common.switchLine')">
    <IconArrowsExchange :size="22" aria-hidden="true" />
  </a>
</template>

<script setup>
import { IconArrowsExchange } from '@tabler/icons-vue';
</script>

<style scoped>
.line-switch {
  display: grid;
  place-items: center;
  box-sizing: border-box;
  width: 40px;
  height: 40px;
  border: 1px solid var(--border-color);
  border-radius: 50%;
  background: var(--card-background);
  color: var(--text-color);
}
.line-switch:is(:hover, :focus-visible) {
  color: var(--theme-color);
  border-color: currentColor;
  background: rgba(var(--theme-color-rgb), .1);
}
</style>
