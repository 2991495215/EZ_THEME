<template>
  <button type="button" class="telegram-sign-in social-login-icon" :aria-label="zh ? '使用 Telegram 登录' : 'Sign in with Telegram'"
    :disabled="busy" @click="start">
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#229ed9" />
      <path fill="white" d="m5.6 11.7 11.1-4.3c.5-.2 1 .1.8.8l-1.9 8.9c-.1.6-.5.7-1 .4l-2.8-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-2.8 5-4.5c.2-.2 0-.3-.3-.1l-6.1 3.9-2.7-.8c-.6-.2-.6-.6.1-1z" />
    </svg>
  </button>
  <p v-if="officialMessage" class="telegram-login-message" role="status">{{ officialMessage }}</p>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { getAuthSession } from '@/api/client/authToken';
import { handleLoginSuccess } from '@/api/auth';

const { locale } = useI18n();
const zh = computed(() => locale.value.startsWith('zh'));
const router = useRouter();
const officialMessage = ref('');
const busy = ref(false);
const controller = new AbortController();

async function request(action, body) {
  const session = getAuthSession();
  const response = await fetch('/api/v1/passport/telegram/' + action, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: controller.signal,
  });
  if (!response.ok) throw new Error();
  const { data } = await response.json();
  if (controller.signal.aborted || session !== getAuthSession()) throw new Error();
  return data;
}

onMounted(async () => {
  const { telegram, ...query } = router.currentRoute.value.query;
  if (telegram) {
    busy.value = true;
    try {
      await router.replace({ query });
      if (telegram === 'ready') {
        const data = await request('finish', {});
        if (data.result === 'unavailable') {
          officialMessage.value = zh.value ? '此 Telegram 账号无法登录。请先在个人中心绑定 Telegram。' : 'This Telegram account cannot sign in. Connect Telegram in your account settings first.';
        } else {
          await finishLogin(data);
          return;
        }
      } else if (telegram === 'cancelled') {
        officialMessage.value = zh.value ? '已取消 Telegram 授权。' : 'Telegram authorization cancelled.';
      } else throw new Error();
    } catch {
      showOfficialError();
    } finally {
      busy.value = false;
    }
  }
});
onBeforeUnmount(() => controller.abort());

function showOfficialError() {
  officialMessage.value = zh.value ? 'Telegram 授权未完成，请重试。' : 'Telegram authorization failed. Please try again.';
}

async function start() {
  busy.value = true;
  officialMessage.value = '';
  try {
    const { url } = await request('start', {});
    const target = new URL(url);
    if (target.origin !== 'https://oauth.telegram.org' || target.pathname !== '/auth') throw new Error();
    window.location.assign(target.href);
  } catch {
    showOfficialError();
  } finally {
    busy.value = false;
  }
}

async function finishLogin(data) {
  if (!data.auth_data || !handleLoginSuccess(data, false).success) throw new Error();
  await router.replace('/dashboard');
}
</script>

<style scoped>
.telegram-login-message { grid-column: 1 / -1; display: grid; gap: 10px; margin-top: 4px; font-size: 14px; }
</style>
