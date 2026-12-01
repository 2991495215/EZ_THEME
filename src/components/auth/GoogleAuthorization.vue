<template>
  <section v-if="visible || message" class="google-authorization">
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
    <button v-else-if="visible" class="google-sign-in btn btn-block" type="button" :disabled="busy" @click="start">
      <img :src="googleLogo" width="18" height="18" alt="" />
      {{ zh ? '使用 Google 登录' : 'Sign in with Google' }}
    </button>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { readAuthData, getAuthSession, clearBrowserAuthState } from '@/api/client/authToken';
import { handleLoginSuccess } from '@/api/auth';
import { useToast } from '@/composables/useToast';
import googleLogo from '@/assets/images/google-sign-in.svg';

const props = defineProps({ account: Boolean });
const { locale } = useI18n();
const zh = computed(() => locale.value.startsWith('zh'));
const router = useRouter();
const route = useRoute();
const { showToast } = useToast();
const status = ref({});
const busy = ref(false);
const password = ref('');
const message = ref('');
const visible = computed(() => props.account ? status.value.bound || (status.value.eligible && status.value.enabled) : status.value.enabled);

async function request(action, body) {
  const session = getAuthSession();
  const headers = { Accept: 'application/json' };
  if (props.account) headers.Authorization = await readAuthData();
  if (body) headers['Content-Type'] = 'application/json';
  // Google uses a host-only cookie; keep these calls on the browser's origin.
  const response = await fetch('/api/v1/' + (props.account ? 'user' : 'passport') + '/google/' + action, {
    method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
    headers, credentials: 'same-origin', cache: 'no-store', redirect: 'error',
  });
  const json = await response.json();
  if (session !== getAuthSession() || !response.ok || json.status !== 'success') throw new Error('Google authorization failed');
  return json.data;
}

function failure(callback = false) {
  const text = props.account
    ? (zh.value ? '授权操作未完成。请检查当前密码后重试。' : 'Could not update this authorization. Check your current password and try again.')
    : (zh.value ? 'Google 登录未完成。请确认已绑定 Google，或使用原账号登录。' : 'Google sign-in failed. Use a connected Google account or sign in with your password.');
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
    const { url } = await request('start', props.account ? { password: password.value } : {});
    if (new URL(url).origin !== 'https://accounts.google.com') throw new Error('Invalid authorization URL');
    window.location.assign(url);
  } catch {
    failure();
  } finally {
    password.value = '';
    busy.value = false;
  }
}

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
          if (!data.auth_data || !handleLoginSuccess(data, false).success) throw new Error('Incomplete login');
          await router.replace('/dashboard');
          return;
        }
        showToast(zh.value ? '已绑定 Google。' : 'Google connected.', 'success');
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
.google-sign-in { display: flex; align-items: center; justify-content: center; gap: .65rem; min-height: 40px;
  font: 500 14px Roboto, Arial, sans-serif; color: #1f1f1f; background: #fff; border: 1px solid #747775; border-radius: 4px; }
.google-sign-in:not(:disabled):hover { background: #f8faff; }
.google-sign-in:focus-visible { outline: 2px solid #0b57d0; outline-offset: 2px; }
</style>
