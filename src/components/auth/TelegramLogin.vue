<template>
  <button v-if="!signup" type="button" class="telegram-sign-in social-login-icon" :aria-label="zh ? '使用 Telegram 登录' : 'Sign in with Telegram'"
    :disabled="busy" @click="start">
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#229ed9" />
      <path fill="white" d="m5.6 11.7 11.1-4.3c.5-.2 1 .1.8.8l-1.9 8.9c-.1.6-.5.7-1 .4l-2.8-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-2.8 5-4.5c.2-.2 0-.3-.3-.1l-6.1 3.9-2.7-.8c-.6-.2-.6-.6.1-1z" />
    </svg>
  </button>
  <form v-if="signup" class="telegram-signup" @submit.prevent="register">
    <h2>{{ zh ? '用 Telegram 创建账号' : 'Create an account with Telegram' }}</h2>
    <label>{{ zh ? '邮箱' : 'Email' }}
      <input ref="emailInput" v-model.trim="email" class="form-input" type="email" autocomplete="email" maxlength="254" required />
    </label>
    <label>{{ zh ? '邮箱验证码' : 'Email verification code' }}
      <input v-model.trim="code" class="form-input" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required />
    </label>
    <button type="button" class="btn btn-secondary" :disabled="blocked || sentEmail === email" @click="sendCode">
      {{ sentEmail === email && email ? (zh ? '验证码已发送' : 'Code sent') : (zh ? '发送验证码' : 'Send code') }}
    </button>
    <label v-if="signup.invite">{{ zh ? '邀请码' : 'Invitation code' }}
      <input v-model.trim="invite" class="form-input" maxlength="128" required />
    </label>
    <LoginCaptcha v-if="signup.captcha" ref="captcha" :site-key="siteKey" :failed="captchaFailed" @verified="token = $event" @retry="loadCaptcha" />
    <button type="submit" class="btn btn-primary" :disabled="blocked">{{ zh ? '创建账号并登录' : 'Create account and sign in' }}</button>
    <button type="button" class="btn btn-secondary" :disabled="busy" @click="cancelSignup">{{ zh ? '返回登录' : 'Back to sign-in' }}</button>
  </form>
  <p v-if="officialMessage" class="telegram-login-message" role="status">{{ officialMessage }}</p>
</template>

<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { getAuthSession } from '@/api/client/authToken';
import { getWebsiteConfig, handleLoginSuccess } from '@/api/auth';
import LoginCaptcha from '@/views/auth/LoginCaptcha.vue';

const { locale } = useI18n();
const zh = computed(() => locale.value.startsWith('zh'));
const router = useRouter();
const officialMessage = ref('');
const busy = ref(false);
const controller = new AbortController();
const signup = ref(null);
const emailInput = ref(null);
const email = ref('');
const code = ref('');
const invite = ref('');
const sentEmail = ref(null);
const captcha = ref(null);
const captchaFailed = ref(false);
const siteKey = ref('');
const token = ref('');
const blocked = computed(() => busy.value || (signup.value?.captcha && !token.value));
let resend;

async function request(action, body) {
  const session = getAuthSession();
  const path = action === 'email' ? 'comm/sendEmailVerify' : 'telegram/' + action;
  const response = await fetch('/api/v1/passport/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: controller.signal,
  });
  const json = await response.json();
  if (controller.signal.aborted || session !== getAuthSession()) throw new Error();
  if (!response.ok || json.status === 'fail') throw Object.assign(new Error(), { status: response.status, detail: json.message });
  return json.data;
}

onMounted(async () => {
  const { telegram, ...query } = router.currentRoute.value.query;
  if (telegram) {
    busy.value = true;
    try {
      await router.replace({ query });
      if (telegram === 'ready') {
        const data = await request('finish', {});
        if (data.result === 'signup') {
          signup.value = data;
          await nextTick();
          emailInput.value?.focus();
          if (data.captcha) await loadCaptcha();
        } else if (data.result === 'unavailable') {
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
onBeforeUnmount(() => { controller.abort(); clearTimeout(resend); });

async function loadCaptcha() {
  token.value = '';
  captchaFailed.value = false;
  try {
    const { data } = await getWebsiteConfig();
    siteKey.value = data?.turnstile_site_key || '';
  } catch { siteKey.value = ''; }
  captchaFailed.value = !siteKey.value;
}

function resetCaptcha() {
  token.value = '';
  captcha.value?.reset();
}

function cancelSignup() {
  signup.value = null;
  email.value = code.value = invite.value = officialMessage.value = '';
  sentEmail.value = null;
  clearTimeout(resend);
  resetCaptcha();
}

async function sendCode() {
  if (blocked.value || !emailInput.value?.reportValidity()) return;
  const address = email.value;
  busy.value = true;
  officialMessage.value = '';
  try {
    await request('email', { email: address, turnstile_token: token.value || undefined });
    sentEmail.value = address;
    clearTimeout(resend);
    resend = setTimeout(() => { sentEmail.value = null; }, 60000);
    officialMessage.value = zh.value ? '验证码已发到邮箱。' : 'Check your email for the code.';
  } catch (error) {
    officialMessage.value = error.detail || (zh.value ? '验证码发送失败，请重试。' : 'Could not send the code. Try again.');
  } finally {
    resetCaptcha();
    busy.value = false;
  }
}

async function register() {
  if (blocked.value) return;
  busy.value = true;
  officialMessage.value = '';
  try {
    await finishLogin(await request('register', { email: email.value, email_code: code.value,
      invite_code: invite.value || undefined, turnstile_token: token.value || undefined }));
  } catch (error) {
    officialMessage.value = error.status === 409
      ? (zh.value ? '邮箱或 Telegram 已绑定账号。请登录现有账号后再绑定。' : 'This email or Telegram already has an account. Sign in to the existing account to manage its binding.')
      : error.status === 403
        ? (zh.value ? '授权已过期，请返回登录后重新点纸飞机。' : 'Authorization expired. Return to sign-in and try again.')
        : error.detail || (zh.value ? '注册未完成，请重试。' : 'Registration failed. Try again.');
  } finally {
    resetCaptcha();
    busy.value = false;
  }
}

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
.telegram-signup { grid-column: 1 / -1; display: grid; gap: .65rem; }
.telegram-signup label { display: grid; gap: .35rem; }
.telegram-signup input { width: 100%; }
</style>
