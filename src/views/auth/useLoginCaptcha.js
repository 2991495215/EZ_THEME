import { onBeforeUnmount, onMounted, ref } from 'vue';
import { getWebsiteConfig } from '@/api/auth';

export function useLoginCaptcha() {
  const loginCaptcha = ref(null);
  const loginCaptchaToken = ref('');
  const loginCaptchaKey = ref('');
  const googleCaptchaKey = ref('');
  const googleCaptchaRequired = ref(null);
  const loginCaptchaReady = ref(false);
  const loginCaptchaRequired = ref(false);

  const loginCaptchaFailed = ref(false);

  let pending;
  function loadLoginCaptcha() {
    pending ??= refreshLoginCaptcha().finally(() => { pending = undefined; });
    return pending;
  }

  async function refreshLoginCaptcha() {
    loginCaptchaFailed.value = false;
    try {
      const { data } = await getWebsiteConfig();
      const siteKey = data?.captcha_type === 'turnstile' ? (data.turnstile_site_key || '') : '';
      if (googleCaptchaKey.value !== siteKey) loginCaptchaToken.value = '';
      googleCaptchaKey.value = siteKey;
      const registrationRequired = Number(data?.captcha_registration_required ?? data?.is_recaptcha ?? data?.is_captcha);
      googleCaptchaRequired.value = registrationRequired === 0 || registrationRequired === 1 ? registrationRequired === 1 : null;
      const required = Number(data?.captcha_login_required ?? data?.is_captcha);
      if (required !== 0 && required !== 1) throw new Error('Invalid login CAPTCHA policy');
      loginCaptchaRequired.value = required === 1;
      if (!loginCaptchaRequired.value) {
        if (loginCaptchaKey.value) loginCaptchaToken.value = '';
        loginCaptchaKey.value = '';
        loginCaptchaReady.value = true;
        return true;
      }
      if (!siteKey) {
        loginCaptchaReady.value = false;
        loginCaptchaKey.value = '';
        loginCaptchaFailed.value = true;
        return true;
      }
      loginCaptchaKey.value = siteKey;
      loginCaptchaReady.value = true;
      return true;
    } catch {
      googleCaptchaKey.value = '';
      googleCaptchaRequired.value = null;
      loginCaptchaReady.value = false;
      loginCaptchaKey.value = '';
      loginCaptchaToken.value = '';
      loginCaptchaFailed.value = true;
    }
  }
  onMounted(() => {
    loadLoginCaptcha();
    window.addEventListener('focus', loadLoginCaptcha);
  });
  onBeforeUnmount(() => window.removeEventListener('focus', loadLoginCaptcha));

  return { loginCaptcha, loginCaptchaToken, loginCaptchaKey, googleCaptchaKey, googleCaptchaRequired, loginCaptchaReady, loginCaptchaRequired, loginCaptchaFailed, loadLoginCaptcha };
}
