<template>
  <section v-if="!account || visible || message" class="google-authorization" :class="{ 'google-login': !account }">
    <template v-if="account && visible">
      <div class="google-account">
        <div class="google-account-row">
          <span class="google-account-icon"><img :src="googleLogo" width="20" height="20" alt="" /></span>
          <div class="google-account-info">
            <h4>Google</h4>
            <p>{{ status.bound ? (zh ? '已绑定' : 'Connected') : (zh ? '未绑定' : 'Not connected') }}</p>
          </div>
          <button ref="accountAction" class="btn" :class="status.bound ? 'btn-secondary' : 'btn-primary'" type="button"
            aria-controls="google-account-form" :aria-expanded="confirming" :disabled="busy" @click="toggleConfirmation(!confirming)">
            {{ status.bound ? (zh ? '解绑 Google' : 'Disconnect Google') : (zh ? '绑定 Google' : 'Connect Google') }}
          </button>
        </div>
        <form v-show="confirming" id="google-account-form" class="google-account-form" @submit.prevent="start" @keydown.esc.prevent="!busy && toggleConfirmation(false)">
          <label for="google-confirm-password">{{ zh ? '确认当前密码' : 'Confirm your current password' }}</label>
          <input id="google-confirm-password" ref="accountPassword" v-model="password" class="form-control" type="password"
            autocomplete="current-password" required maxlength="256" :disabled="busy" />
          <div class="google-confirm-actions">
            <button class="btn btn-secondary" type="button" :disabled="busy" @click="toggleConfirmation(false)">{{ $t('common.cancel') }}</button>
            <button class="btn btn-primary" type="submit" :disabled="busy">
              {{ busy ? $t('common.loading') : status.bound ? (zh ? '确认解绑' : 'Confirm disconnect') : (zh ? '继续绑定' : 'Continue to Google') }}
            </button>
          </div>
        </form>
        <p v-if="message" class="google-account-message" role="status">{{ message }}</p>
      </div>
    </template>
    <div v-else-if="checking" class="google-checking" role="status">
      <img :src="googleLogo" width="24" height="24" alt="" />
      {{ zh ? '正在确认 Google 登录…' : 'Checking Google sign-in…' }}
    </div>
    <form v-else-if="pending" class="google-step" aria-labelledby="google-step-title" @submit.prevent="complete">
      <header class="google-step-header">
        <img :src="googleLogo" width="32" height="32" alt="" />
        <h1 id="google-step-title" ref="stepTitle" tabindex="-1">{{ pending.next === 'link' ? (zh ? '绑定 Google 账号' : 'Connect your Google account') : (zh ? '继续 Google 登录' : 'Continue with Google') }}</h1>
        <p class="google-email">{{ pending.email }}</p>
        <p v-if="pending.next === 'link'">{{ zh ? '此邮箱已注册。输入 ZINC NET 密码，验证后即可绑定。' : 'This email is already registered. Enter your ZINC NET password to connect Google.' }}</p>
        <p v-else-if="pending.email_code">{{ zh ? '请验证邮箱后继续。' : 'Verify your email to continue.' }}</p>
        <p v-else-if="needsCaptcha && !captchaToken" role="status">{{ zh ? '请完成人机验证后继续。' : 'Complete the human verification to continue.' }}</p>
      </header>
      <slot v-if="needsCaptcha" name="captcha" />
      <template v-if="pending.next === 'link'">
        <label for="google-existing-password">{{ zh ? 'ZINC NET 密码' : 'ZINC NET password' }}</label>
        <input id="google-existing-password" v-model="password" class="form-control" type="password" autocomplete="current-password" required maxlength="256" />
        <RouterLink class="google-forgot" to="/forgot-password">{{ $t('common.forgotPassword') }}</RouterLink>
      </template>
      <template v-if="pending.email_code">
        <label for="google-email-code">{{ zh ? '验证邮箱' : 'Verify your email' }}</label>
        <div class="google-code-row">
          <input id="google-email-code" v-model="code" class="form-control" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required maxlength="6" />
          <button type="button" class="btn btn-secondary" :disabled="busy || sent || (needsCaptcha && !captchaToken)" @click="sendCode">
            {{ sent ? (zh ? '已发送' : 'Code sent') : (zh ? '发送验证码' : 'Send code') }}
          </button>
        </div>
      </template>
      <template v-if="pending.invite">
        <label for="google-invite-code">{{ zh ? '邀请码' : 'Invitation code' }}</label>
        <input id="google-invite-code" v-model.trim="invite" class="form-control" required maxlength="128" />
      </template>
      <p v-if="message" class="google-step-message" role="status">{{ message }}</p>
      <button class="btn btn-primary btn-block" type="submit" :disabled="busy || (needsCaptcha && !captchaToken)">
        {{ busy ? $t('common.loading') : pending.next === 'link' ? (zh ? '绑定并登录' : 'Connect and sign in') : (zh ? '创建账户并登录' : 'Create account and sign in') }}
      </button>
      <button class="google-back" type="button" :disabled="busy" @click="cancel">{{ zh ? '返回登录' : 'Back to sign-in' }}</button>
    </form>
    <button v-else-if="!account" class="google-sign-in btn btn-block" :class="{ 'google-unavailable': statusLoaded && !visible }" type="button" :disabled="busy || !visible" @click="start">
      <img :src="googleLogo" width="18" height="18" alt="" />
      {{ zh ? '使用 Google 登录' : 'Sign in with Google' }}
    </button>
    <RouterLink v-if="manual" to="/register">{{ zh ? '前往注册' : 'Go to registration' }}</RouterLink>
    <p v-if="message && !pending && !(account && visible)" role="status">{{ message }}</p>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { readAuthData, getAuthSession, clearBrowserAuthState } from '@/api/client/authToken';
import { handleLoginSuccess } from '@/api/auth';
import { useToast } from '@/composables/useToast';
import googleLogo from '@/assets/images/google-sign-in.svg';

const props = defineProps({ account: Boolean, captchaToken: String, captchaRequired: { type: Boolean, default: null }, refreshCaptcha: Function });
const emit = defineEmits(['reset-captcha', 'step']);
const { locale } = useI18n();
const zh = computed(() => locale.value.startsWith('zh'));
const router = useRouter();
const route = useRoute();
const { showToast } = useToast();
const status = ref({});
const statusLoaded = ref(false);
const checking = ref(!props.account && route.query.google === 'ready');
const stepTitle = ref(null);
const busy = ref(false);
const password = ref('');
const confirming = ref(false);
const accountAction = ref(null);
const accountPassword = ref(null);
const message = ref('');
const pending = ref(null);
const needsCaptcha = computed(() => pending.value?.next === 'signup'
  ? props.captchaRequired ?? pending.value.captcha : Boolean(pending.value?.captcha));
const code = ref('');
const invite = ref('');
const sent = ref(false);
const manual = ref(false);
let autoAttempted = false;
const visible = computed(() => props.account ? status.value.bound || (status.value.eligible && status.value.enabled) : status.value.enabled);

watch(() => checking.value || Boolean(pending.value), active => emit('step', active), { immediate: true });
watch(pending, async flow => {
  if (flow) {
    await nextTick();
    stepTitle.value?.focus();
  }
});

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

async function toggleConfirmation(open) {
  confirming.value = open;
  password.value = '';
  message.value = '';
  await nextTick();
  (open ? accountPassword : accountAction).value?.focus();
}

async function start() {
  if (busy.value || (props.account && !confirming.value)) return;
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
      void toggleConfirmation(false);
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
  if (busy.value || !pending.value) return;
  let resetCaptcha = false;
  busy.value = true;
  message.value = '';
  try {
    if (pending.value.next === 'signup' && props.refreshCaptcha && !await props.refreshCaptcha()) return failure();
    if (needsCaptcha.value && !props.captchaToken) return;
    resetCaptcha = needsCaptcha.value;
    await enter(await request('complete', {
      password: password.value || undefined, email_code: code.value || undefined,
      invite_code: invite.value || undefined, turnstile_token: resetCaptcha ? props.captchaToken : undefined,
    }));
  } catch (error) {
    if (error.expired) cancel();
    message.value = error.message || (zh.value ? '登录未完成，请重试。' : 'Sign-in failed. Try again.');
  } finally {
    password.value = '';
    if (resetCaptcha) emit('reset-captcha');
    busy.value = false;
  }
}

async function sendCode() {
  if (busy.value || !pending.value?.email_code) return;
  let resetCaptcha = false;
  busy.value = true;
  message.value = '';
  try {
    if (props.refreshCaptcha && !await props.refreshCaptcha()) return failure();
    if (needsCaptcha.value && !props.captchaToken) return;
    resetCaptcha = needsCaptcha.value;
    await request('email', { email: pending.value.email, turnstile_token: resetCaptcha ? props.captchaToken : undefined });
    sent.value = true;
    const current = pending.value;
    setTimeout(() => { if (pending.value === current) sent.value = false; }, 60_000);
  } catch (error) {
    message.value = error.message || (zh.value ? '验证码发送失败。' : 'Could not send the code.');
  } finally {
    if (resetCaptcha) emit('reset-captcha');
    busy.value = false;
  }
}

watch([pending, needsCaptcha, () => props.captchaToken], () => {
  const flow = pending.value;
  if (!autoAttempted && flow?.next === 'signup' && !flow.email_code && !flow.invite && (!needsCaptcha.value || props.captchaToken)) {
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
      } finally {
        checking.value = false;
      }
    } else {
      failure(true);
    }
  }
  try {
    status.value = await request('status');
  } catch {
    // Older backends do not expose Google login.
  } finally {
    statusLoaded.value = true;
  }
});
</script>

<style scoped>
.google-authorization { display: grid; gap: .6rem; margin-block: .85rem; }
.google-authorization form { display: grid; gap: .5rem; justify-items: start; }
.google-step input { max-width: 100%; padding: .45rem .65rem; border: 1px solid var(--border-color); border-radius: .4rem; }
.google-authorization p { margin: 0; }
.google-account { padding: .85rem; border: 1px solid var(--border-color); border-radius: .75rem; }
.google-account-row { display: flex; flex-wrap: wrap; align-items: center; gap: .7rem; }
.google-account-icon { display: grid; place-items: center; flex: 0 0 2.5rem; height: 2.5rem; border-radius: .65rem; background: #fff; border: 1px solid var(--border-color); }
.google-account-info { flex: 1 0 5rem; min-width: 0; }
.google-account-info h4 { margin: 0; font-size: .95rem; }
.google-account-info p { color: var(--secondary-text-color); font-size: .8rem; }
.google-account .btn { padding: .45rem .75rem; font-size: .875rem; min-height: 36px; }
.google-authorization .google-account-form { margin-top: .8rem; padding-top: .8rem; border-top: 1px solid var(--border-color); max-width: 24rem; justify-items: stretch; font-size: .875rem; }
.google-confirm-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .5rem; }
.google-account .google-account-message { margin-top: .6rem; font-size: .875rem; }
.google-login { margin: 0; }
.google-unavailable { visibility: hidden; }
.google-checking { display: flex; justify-content: center; align-items: center; gap: .75rem; min-block-size: 160px; }
.google-authorization .google-step { gap: .65rem; justify-items: stretch; }
.google-step-header { display: grid; justify-items: center; gap: .5rem; margin-bottom: .45rem; text-align: center; }
.google-step-header h1 { margin: 0; font-size: 1.6rem; }
.google-step-header h1:focus { outline: none; }
.google-step-header p { color: var(--secondary-text-color); font-size: .875rem; }
.google-step-header .google-email { font-weight: 600; overflow-wrap: anywhere; }
.google-step input { width: 100%; min-width: 0; min-height: 42px; }
.google-forgot { justify-self: end; font-size: .875rem; }
.google-code-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .5rem; }
.google-step .btn-primary { margin-top: .35rem; }
.google-step-message { font-size: .875rem; }
.google-back { border: 0; background: none; color: var(--theme-color); cursor: pointer; min-height: 36px; font: inherit; }
.google-sign-in {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  min-height: 40px;
  font: 500 14px Roboto, Arial, sans-serif;
  color: #1f1f1f;
  background: #f2f2f2;
  border: 1px solid transparent;
  border-radius: 8px;
}
.google-sign-in:not(:disabled):hover { background: #e8eaed; }
:global(body.dark-theme .google-sign-in) { color: #e3e3e3; background: #2a2b2e; border-color: #55575b; }
:global(body.dark-theme .google-sign-in:not(:disabled):hover) { background: #35363a; }
.google-sign-in:focus-visible { outline: 2px solid var(--theme-color); outline-offset: 2px; }
</style>
