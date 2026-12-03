<template>
  <details v-if="enabled" class="telegram-login">
    <summary class="btn btn-secondary btn-block">{{ zh ? '使用 Telegram 登录' : 'Sign in with Telegram' }}</summary>
    <form class="telegram-login-form" @submit.prevent="login">
      <p>{{ zh ? '请使用已绑定的 Telegram 账号，从机器人获取验证码，再粘贴到下方。' : 'Get a code from the bot with your linked Telegram account, then paste it below.' }}</p>
      <a href="https://t.me/ZincNetNotifyBot?start=login" target="_blank" rel="noopener noreferrer">
        {{ zh ? '打开 Telegram 获取验证码' : 'Open Telegram to get a code' }}
      </a>
      <label>
        {{ zh ? 'Telegram 验证码' : 'Telegram login code' }}
        <input v-model.trim="code" class="form-input" autocomplete="one-time-code" autocapitalize="characters"
          spellcheck="false" maxlength="12" pattern="[A-Fa-f0-9]{12}" required :disabled="busy" />
      </label>
      <button class="btn btn-primary btn-block" type="submit" :disabled="busy">{{ $t('common.login') }}</button>
      <p v-if="failed" role="alert">{{ zh ? '登录失败。请获取新的验证码后重试。' : 'Sign-in failed. Get a new code and try again.' }}</p>
    </form>
  </details>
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
const enabled = ref(false);
const code = ref('');
const busy = ref(false);
const failed = ref(false);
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
  try { enabled.value = (await request('status')).enabled === true; } catch { /* Feature unavailable on this origin. */ }
});
onBeforeUnmount(() => controller.abort());

async function login() {
  if (busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    const data = await request('login', { code: code.value });
    if (!data.auth_data || !handleLoginSuccess(data, false).success) throw new Error();
    await router.replace('/dashboard');
  } catch {
    failed.value = true;
  } finally {
    code.value = '';
    busy.value = false;
  }
}
</script>

<style scoped>
.telegram-login { margin-top: 8px; }
.telegram-login summary { cursor: pointer; list-style: none; }
.telegram-login summary::-webkit-details-marker { display: none; }
.telegram-login-form { display: grid; gap: 10px; margin-top: 12px; font-size: 14px; }
.telegram-login-form label { display: grid; gap: 4px; }
.telegram-login-form p { margin: 0; }
</style>
