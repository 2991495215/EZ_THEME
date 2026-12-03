import { onMounted, ref } from 'vue';
import { getWebsiteConfig } from '@/api/auth';

export function useLoginCaptcha() {
  const loginCaptcha = ref(null);
  const loginCaptchaToken = ref('');
  const loginCaptchaKey = ref('');
  const googleCaptchaKey = ref('');
  const loginCaptchaReady = ref(false);

  const loginCaptchaFailed = ref(false);

  async function loadLoginCaptcha() {
    loginCaptchaFailed.value = false;
    try {
      const { data } = await getWebsiteConfig();
      googleCaptchaKey.value = data?.captcha_type === 'turnstile' ? (data.turnstile_site_key || '') : '';
      if (Number(data?.captcha_login_required ?? data?.is_captcha) === 0) {
        loginCaptchaKey.value = '';
        loginCaptchaReady.value = true;
        return;
      }
      if (Number(data?.captcha_login_required ?? data?.is_captcha) !== 1 || data.captcha_type !== 'turnstile' || !data.turnstile_site_key) {
        throw new Error('Turnstile configuration unavailable');
      }
      loginCaptchaKey.value = data.turnstile_site_key;
      loginCaptchaReady.value = true;
    } catch {
      loginCaptchaFailed.value = true;
    }
  }
  onMounted(loadLoginCaptcha);

  return { loginCaptcha, loginCaptchaToken, loginCaptchaKey, googleCaptchaKey, loginCaptchaReady, loginCaptchaFailed, loadLoginCaptcha };
}
