<script setup>
import { ref } from 'vue';
import TurnstileWidget from './TurnstileWidget.vue';

defineProps({ siteKey: String, failed: Boolean });
const emit = defineEmits(['verified', 'retry']);
const widget = ref(null);
defineExpose({ reset: () => widget.value?.reset() });
</script>

<template>
  <div class="login-captcha" :aria-busy="!siteKey && !failed">
    <TurnstileWidget v-if="siteKey" ref="widget" :site-key="siteKey" @verified="emit('verified', $event)" />
    <div v-else class="login-captcha-placeholder" role="status">
      {{ failed ? $t('auth.captchaUnavailable') : $t('common.loading') }}
      <button v-if="failed" type="button" @click="emit('retry')">{{ $t('common.retry') }}</button>
    </div>
  </div>
</template>

<style scoped>
.login-captcha { container-type: inline-size; }
.login-captcha > * { min-block-size: 65px; }
.login-captcha-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  padding: .5rem;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  color: var(--secondary-text-color);
  font-size: .875rem;
}
@container (width < 300px) {
  .login-captcha > * { min-block-size: 140px; }
}
</style>
