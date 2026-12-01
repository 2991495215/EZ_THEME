<template>
  <section v-if="visible || message || pending" class="google-authorization">
    <template v-if="account && visible">
      <h4>{{ zh ? '第三方授权' : 'Connected accounts' }}</h4>
      <p>Google · {{ status.bound ? (zh ? '已绑定' : 'Connected') : (zh ? '未绑定' : 'Not connected') }}</p>
      <form v-if="status.bound || status.eligible" @submit.prevent="start">
        <label for="google-confirm-password">{{ zh ? '确认当前密码' : 'Confirm your current password' }}</label>
        <input id="google-confirm-password" v-model="password" type="password" autocomplete="current-password"
          required maxlength="256" :disabled="busy" />
        <button class="btn btn-secondary" type="submit" :disabled="busy">
          {{ status.bound ? (zh ? '解绑 Google' : 'Disconnect Google') : (zh ? '绑定 Google' : 'Connect Google') }}
        </button>
      </form>
    </template>
    <form v-else-if="pending" @submit.prevent="complete">
      <p>{{ pending.email }}</p>
      <p v-if="pending.captcha && !captchaToken" role="status">{{ zh ? '请完成人机验证。' : 'Complete the human verification to continue.' }}</p>
      <template v-if="pending.next === 'link'">
        <label for="google-existing-password">{{ zh ? '验证原账户密码，绑定 Google 并登录' : 'Verify your current password to connect Google and sign in' }}</label>
        <input id="google-existing-password" v-model="password" type="password" autocomplete="current-password" required maxlength="256" />
      </template>
      <template v-if="pending.email_code">
        <label for="google-email-code">{{ zh ? '验证邮箱' : 'Verify your email' }}</label>
        <button type="button" class="btn btn-secondary" :disabled="busy || sent || (pending.captcha && !captchaToken)" @click="sendCode">
          {{ sent ? (zh ? '验证码已发送' : 'Code sent') : (zh ? '发送邮箱验证码' : 'Send email code') }}
        </button>
        <input id="google-email-code" v-model="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required maxlength="6" />
      </template>
      <template v-if="pending.invite">
        <label for="google-invite-code">{{ zh ? '邀请码' : 'Invitation code' }}</label>
        <input id="google-invite-code" v-model.trim="invite" required maxlength="128" />
      </template>
      <button class="btn btn-secondary" type="submit" :disabled="busy || (pending.captcha && !captchaToken)">
        {{ pending.next === 'link' ? (zh ? '绑定并登录' : 'Connect and sign in') : (zh ? '创建账户并登录' : 'Create account and sign in') }}
      </button>
      <button class="btn btn-secondary" type="button" :disabled="busy" @click="cancel">{{ zh ? '取消' : 'Cancel' }}</button>
    </form>
    <button v-else-if="visible" class="google-sign-in btn btn-block" type="button" :disabled="busy" @click="start">
      <img :src="googleLogo" width="18" height="18" alt="" />
      {{ zh ? '使用 Google 登录' : 'Sign in with Google' }}
    </button>
    <p v-if="!account && !pending && status.signup && visible" class="google-signup-note">
      {{ zh ? '首次使用 Google 登录即创建账户，并同意' : 'Signing in with Google for the first time creates an account and accepts our' }}
      <a href="/theme/Xboard/legal/terms.html" target="_blank" rel="noopener">{{ zh ? '服务条款' : 'Terms of Service' }}</a>
    </p>
    <RouterLink v-if="manual" to="/register">{{ zh ? '前往注册' : 'Go to registration' }}</RouterLink>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { readAuthData, getAuthSession, clearBrowserAuthState } from '@/api/client/authToken';
import { handleLoginSuccess } from '@/api/auth';
import { useToast } from '@/composables/useToast';
import googleLogo from '@/assets/images/google-sign-in.svg';

const props = defineProps({ account: Boolean, captchaToken: String });
const emit = defineEmits(['reset-captcha']);
const { locale } = useI18n();
const zh = computed(() => locale.value.startsWith('zh'));
const router = useRouter();
const route = useRoute();
const { showToast } = useToast();
const status = ref({});
const busy = ref(false);
const password = ref('');
const message = ref('');
const pending = ref(null);
const code = ref('');
const invite = ref('');
const sent = ref(false);
const manual = ref(false);
let autoAttempted = false;
const visible = computed(() => props.account ? status.value.bound || (status.value.eligible && status.value.enabled) : status.value.enabled);

async function request(action, body) {
  const session = getAuthSession();
  const headers = { Accept: 'application/json' };
  if (props.account) headers.Authorization = await readAuthData();
  if (body) headers['Content-Type'] = 'application/json';
  // Google uses a host-only cookie; keep these calls on the browser's origin.
  const path = action === 'email' ? 'passport/comm/sendEmailVerify' : (props.account ? 'user' : 'passport') + '/google/' + action;
  const response = await fetch('/api/v1/' + path, {
    method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
    headers, credentials: 'same-origin', cache: 'no-store', redirect: 'error',
  });
  const json = await response.json();
  if (session !== getAuthSession()) throw new Error();
  if (!response.ok || json.status !== 'success') {
    const error = new Error(json.message);
    error.expired = json.data?.reason === 'expired';
    throw error;
  }
  return json.data;
}

function failure(callback = false) {
  const text = props.account
    ? (zh.value ? '授权操作未完成。请检查当前密码后重试。' : 'Could not update this authorization. Check your current password and try again.')
    : (zh.value ? 'Google 登录未完成。请重试，或使用邮箱和密码登录。' : 'Google sign-in failed. Try again or sign in with email and password.');
  if (callback) showToast(text, 'error');
  else message.value = text;
}

async function start() {
  if (busy.value) return;
  busy.value = true;
  message.value = '';
  try {
    if (props.account && status.value.bound) {
      const result = await request('unlink', { password: password.value });
      if (result.current_session_revoked) {
        clearBrowserAuthState();
        window.location.replace('/#/login');
        window.location.reload();
        return;
      }
      status.value.bound = false;
      message.value = zh.value ? '已解绑 Google。' : 'Google disconnected.';
      return;
    }
    const { url } = await request('start', props.account ? { password: password.value } : { allow_signup: status.value.signup === true });
    if (new URL(url).origin !== 'https://accounts.google.com') throw new Error('Invalid authorization URL');
    window.location.assign(url);
  } catch {
    failure();
  } finally {
    password.value = '';
    busy.value = false;
  }
}

async function enter(data) {
  if (!data.auth_data || !handleLoginSuccess(data, false).success) throw new Error();
  await router.replace('/dashboard');
}

function cancel() {
  pending.value = null;
  password.value = '';
  code.value = '';
  invite.value = '';
  sent.value = false;
  message.value = '';
}

async function complete() {
  if (busy.value || !pending.value || (pending.value.captcha && !props.captchaToken)) return;
  const needsCaptcha = pending.value.captcha;
  busy.value = true;
  message.value = '';
  try {
    await enter(await request('complete', {
      password: password.value || undefined, email_code: code.value || undefined,
      invite_code: invite.value || undefined, turnstile_token: needsCaptcha ? props.captchaToken : undefined,
    }));
  } catch (error) {
    if (error.expired) cancel();
    message.value = error.message || (zh.value ? '登录未完成，请重试。' : 'Sign-in failed. Try again.');
  } finally {
    password.value = '';
    if (needsCaptcha) emit('reset-captcha');
    busy.value = false;
  }
}

async function sendCode() {
  if (busy.value || !pending.value?.email_code || (pending.value.captcha && !props.captchaToken)) return;
  busy.value = true;
  message.value = '';
  try {
    await request('email', { email: pending.value.email, turnstile_token: props.captchaToken || undefined });
    sent.value = true;
    const current = pending.value;
    setTimeout(() => { if (pending.value === current) sent.value = false; }, 60_000);
  } catch (error) {
    message.value = error.message || (zh.value ? '验证码发送失败。' : 'Could not send the code.');
  } finally {
    if (pending.value?.captcha) emit('reset-captcha');
    busy.value = false;
  }
}

watch([pending, () => props.captchaToken], () => {
  const flow = pending.value;
  if (!autoAttempted && flow?.next === 'signup' && !flow.email_code && !flow.invite && (!flow.captcha || props.captchaToken)) {
    autoAttempted = true;
    void complete();
  }
});

onMounted(async () => {
  const result = route.query.google;
  if (result) {
    const query = { ...route.query };
    delete query.google;
    await router.replace({ query });
    if (result === 'ready') {
      try {
        const data = await request('finish', {});
        if (!props.account) {
          if (data.auth_data) return await enter(data);
          if (data.next === 'signup' || data.next === 'link') pending.value = data;
          else if (data.next === 'closed') message.value = zh.value ? '本站暂时关闭新账户注册。' : 'Registration is currently closed.';
          else if (data.next === 'manual') {
            manual.value = true;
            message.value = zh.value ? '请先完成本站注册，再在个人中心绑定 Google。' : 'Register first, then connect Google from your profile.';
          } else throw new Error();
        } else {
          showToast(zh.value ? '已绑定 Google。' : 'Google connected.', 'success');
        }
      } catch {
        failure(true);
      }
    } else {
      failure(true);
    }
  }
  try {
    status.value = await request('status');
  } catch {
    // Older backends do not expose Google login.
  }
});
</script>

<style scoped>
.google-authorization { display: grid; gap: .6rem; margin-block: .85rem; }
.google-authorization form { display: grid; gap: .5rem; justify-items: start; }
.google-authorization input { max-width: 100%; padding: .45rem .65rem; border: 1px solid currentColor; border-radius: .4rem; }
.google-authorization p { margin: 0; }
.google-signup-note { font-size: .85rem; }
.google-sign-in { display: flex; align-items: center; justify-content: center; gap: .65rem; min-height: 40px;
  font: 500 14px Roboto, Arial, sans-serif; color: #1f1f1f; background: #fff; border: 1px solid #747775; border-radius: 4px; }
.google-sign-in:not(:disabled):hover { background: #f8faff; }
.google-sign-in:focus-visible { outline: 2px solid #0b57d0; outline-offset: 2px; }
</style>
