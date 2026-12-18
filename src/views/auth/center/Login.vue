<template>

  <div class="auth-container login-page" :class="{ 'can-return': landingEnabled }"
    @wheel="returnWheel" @touchstart.passive="startReturn" @touchend.passive="finishReturn">
    <div v-if="landingEnabled" class="page-transition-mask" :class="{ active: returning }" aria-hidden="true"></div>

    <!-- 域名授权验证提示 -->





    <!-- 顶部工具栏：语言选择器和主题切换 -->

    <div class="top-toolbar">

      <ThemeToggle />

      <LanguageSelector />

    </div>



    <div class="auth-card zinc-auth-card">

      <div v-if="!googleStep && !telegramStep" class="auth-header">

        <div class="auth-logo">

          <img

            :src="logoPath"

            alt="Logo"

            @error="handleLogoError"

            @click="goTo('/')"

          />

        </div>

        <h1 class="auth-title">{{ $t('auth.loginTitle') }}</h1>

        <p class="auth-subtitle">{{ $t('auth.loginSubtitle') }}</p>

      </div>



      <form v-if="!googleStep && !telegramStep" class="auth-form" @submit.prevent="handleLogin">

        <div class="form-group">

          <label for="email">{{ $t('common.email') }} <span class="required">*</span></label>

          <div class="input-with-icon">

            <IconMail class="input-icon" />

            <input

              type="email"

              id="email"

              v-model="formData.email"

              class="form-control"

              :placeholder="$t('auth.emailPlaceholder')"

              required

            />

          </div>

          <div v-if="errors.email" class="error-message">{{ errors.email }}</div>

        </div>



        <div class="form-group">

          <label for="password">{{ $t('common.password') }} <span class="required">*</span></label>

          <div class="input-with-icon">

            <IconLock class="input-icon" />

            <input

              :type="showPassword ? 'text' : 'password'"

              id="password"

              v-model="formData.password"

              class="form-control"

              :placeholder="$t('auth.passwordPlaceholder')"

              required

            />

            <div class="password-toggle" @click="showPassword = !showPassword">

              <IconEye v-if="!showPassword" />

              <IconEyeOff v-else />

            </div>

          </div>

          <div v-if="errors.password" class="error-message">{{ errors.password }}</div>

        </div>



        <div class="form-options">

          <div class="remember-me">

            <label class="checkbox-container">

              <input type="checkbox" v-model="formData.rememberMe" />

              <span class="checkbox-label">{{ $t('common.rememberMe') }}</span>

            </label>

          </div>

          <router-link to="/forgot-password" class="forgot-password">

            {{ $t('common.forgotPassword') }}

          </router-link>

        </div>



        <LoginCaptcha v-if="loginCaptchaRequired" :key="loginCaptchaKey" class="form-group" ref="loginCaptcha" :site-key="loginCaptchaKey" :failed="loginCaptchaFailed"
          @verified="loginCaptchaToken = $event" @retry="loadLoginCaptcha" />
        <button

          type="submit"

          class="btn btn-primary btn-block"

          :disabled="loading || (loginCaptchaRequired && (!loginCaptchaReady || !loginCaptchaToken))"

        >

          <span v-if="loading" class="loading-wrapper">

            <span>{{ $t('common.loading') }}</span>

          </span>

          <span v-else>

            {{ $t('common.login') }}

            <IconArrowRight class="icon-right" />

          </span>

        </button>

      </form>

      <div class="social-login-row">
        <GoogleAuthorization v-if="!telegramStep" :captcha-token="loginCaptchaToken" :captcha-required="googleCaptchaRequired" :refresh-captcha="loadLoginCaptcha" @reset-captcha="loginCaptcha?.reset()" @step="setGoogleStep">
          <template #captcha>
            <LoginCaptcha :key="googleCaptchaKey" ref="loginCaptcha" :site-key="googleCaptchaKey"
              :failed="loginCaptchaFailed || (loginCaptchaReady && !googleCaptchaKey)"
              @verified="loginCaptchaToken = $event" @retry="loadLoginCaptcha" />
          </template>
        </GoogleAuthorization>
        <TelegramLogin v-if="!googleStep" @step="telegramStep = $event" />
      </div>



      <div v-if="!googleStep && !telegramStep" class="auth-footer">

        <div class="auth-divider">

          <span class="auth-divider-text">{{ $t('auth.noAccount') }}</span>

        </div>



        <router-link to="/register" class="btn btn-secondary btn-block">

          {{ $t('auth.createAccount') }}

        </router-link>
        <router-link to="/dashboard" class="btn btn-secondary btn-block guest-browse-btn">{{ $t('auth.continueAsGuest') }}</router-link>

      </div>

    </div>



    <!-- 自定义弹窗 -->

    <AuthPopup

      :show-popup="showAuthPopup"

      :title="authPopupConfig.title"

      :content="authPopupConfig.content"

      :cooldown-hours="authPopupConfig.cooldownHours"

      :close-wait-seconds="authPopupConfig.closeWaitSeconds"

      @close="handleAuthPopupClose"

    />

  </div>

</template>



<script>

import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';

import { useRouter } from 'vue-router';

import { useI18n } from 'vue-i18n';

import { useToast } from '@/composables/useToast';

import ThemeToggle from '@/components/common/ThemeToggle.vue';

import LanguageSelector from '@/components/common/LanguageSelector.vue';

import IconMail from '@/components/icons/IconMail.vue';

import IconLock from '@/components/icons/IconLock.vue';

import IconArrowRight from '@/components/icons/IconArrowRight.vue';

import IconEye from '@/components/icons/IconEye.vue';

import IconEyeOff from '@/components/icons/IconEyeOff.vue';

import { login, checkLoginStatus } from '@/api/auth';
import LoginCaptcha from '../LoginCaptcha.vue';
import GoogleAuthorization from '@/components/auth/GoogleAuthorization.vue';
import TelegramLogin from '@/components/auth/TelegramLogin.vue';
import '@/assets/styles/social-login.css';
import { useLoginCaptcha } from '../useLoginCaptcha';

import { validateEmail, validateRequired } from '@/utils/validators';



import DomainAuthAlert from '@/components/common/DomainAuthAlert.vue';

import { handleTokenLogin, hasVerifyToken } from '@/utils/tokenLogin';

import { SITE_CONFIG, AUTH_CONFIG, DEFAULT_CONFIG } from '@/utils/baseConfig';

import AuthPopup from '@/components/auth/AuthPopup.vue';

import { shouldShowAuthPopup } from '@/utils/authPopupState';

import { useNavigator } from '@/composables/useNavigator'

export default {

  name: 'LoginView',

  components: {
    GoogleAuthorization,
    TelegramLogin,
    LoginCaptcha,

    ThemeToggle,

    LanguageSelector,

    IconMail,

    IconLock,

    IconArrowRight,

    IconEye,

    IconEyeOff,

    DomainAuthAlert,

    AuthPopup

  },



  setup() {

    const router = useRouter();

    const { t } = useI18n();

    const { showToast } = useToast();
    const captcha = useLoginCaptcha();
    const googleStep = ref(router.currentRoute.value.query.google === 'ready');
    const telegramStep = ref(router.currentRoute.value.query.telegram === 'ready');
    function setGoogleStep(active) {
      if (googleStep.value !== active) captcha.loginCaptchaToken.value = '';
      googleStep.value = active;
    }

    const { goTo } = useNavigator()



    const logoPath = ref(SITE_CONFIG.logoPath || './images/txz.png');

    const handleLogoError = () => {

      logoPath.value = './images/txz.png';

    };



    const formData = reactive({

      email: '',

      password: '',

      rememberMe: false

    });



    const errors = reactive({

      email: '',

      password: ''

    });



    const loading = ref(false);



    const showPassword = ref(false);



    const showAuthPopup = ref(false);
    const landingEnabled = DEFAULT_CONFIG.enableLandingPage;
    const returning = ref(false);
    let returnTimer, touchStart, lastWheel;
    let distance = 0;
    let scrolling = false;

    function canReturn(event) {
      return landingEnabled && !returning.value && !loading.value && !showAuthPopup.value &&
        !googleStep.value && !telegramStep.value && !formData.password &&
        !document.activeElement?.matches('input, textarea, select') &&
        !event.target.closest('.top-toolbar, input, textarea, select, [role="dialog"]');
    }
    function returnHome() {
      returning.value = true;
      const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600;
      returnTimer = setTimeout(() => {
        if (window.history.state?.back?.split(/[?#]/)[0] === '/landing') router.back();
        else router.replace('/landing');
      }, delay);
    }
    onBeforeUnmount(() => clearTimeout(returnTimer));

    function returnWheel(event) {
      // A scroll that started below the top must finish before a new gesture can go back.
      if (lastWheel == null || event.timeStamp - lastWheel > 200) {
        scrolling = false;
        distance = 0;
      }
      lastWheel = event.timeStamp;
      if (window.scrollY > 1) scrolling = true;
      if (scrolling || !canReturn(event) || event.ctrlKey || event.deltaY >= 0 || Math.abs(event.deltaX) >= -event.deltaY) {
        distance = 0;
        return;
      }
      // Read scrollY before the browser consumes this wheel event.
      if (event.cancelable) event.preventDefault();
      distance -= event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      if (distance >= 80) returnHome();
    }
    function startReturn(event) {
      touchStart = canReturn(event) && window.scrollY <= 1 && event.touches.length === 1 ? event.touches[0] : null;
    }
    function finishReturn(event) {
      const start = touchStart;
      touchStart = null;
      if (!start || !canReturn(event) || event.touches.length || window.scrollY > 1) return;
      const end = event.changedTouches[0];
      const dy = end.clientY - start.clientY;
      if (dy > 70 && dy > Math.abs(end.clientX - start.clientX) * 1.5) returnHome();
    }

    const authPopupConfig = reactive({

      title: AUTH_CONFIG.popup?.title || '',

      content: AUTH_CONFIG.popup?.content || '',

      cooldownHours: AUTH_CONFIG.popup?.cooldownHours || 24,

      closeWaitSeconds: AUTH_CONFIG.popup?.closeWaitSeconds || 0

    });



    const handleAuthPopupClose = () => {

      showAuthPopup.value = false;

    };







    onMounted(async () => {





      const hasToken = hasVerifyToken();



      if (hasToken) {

        loading.value = true;



        try {

          const tokenLoginResult = await handleTokenLogin({

            onLoginSuccess: () => {

              console.log('令牌验证登录成功');

            }

          });





          if (tokenLoginResult.success) {

            return;

          }

        } catch (error) {

          console.error('令牌登录过程中出错:', error);

        } finally {

          loading.value = false;

        }

      }



      const urlParams = new URLSearchParams(window.location.search);

      const isJustLoggedOut = urlParams.get('logout') === 'true';



      if (isJustLoggedOut) {

        console.log('检测到用户刚刚登出，清除所有登录状态');

        showToast(t('auth.logoutSuccess'), 'success', 3000);



        if (window.history && window.history.replaceState) {

          const newUrl = window.location.href.replace('?logout=true', '').replace('&logout=true', '');

          window.history.replaceState({}, document.title, newUrl);

        }



        return;

      }



      showAuthPopup.value = shouldShowAuthPopup(AUTH_CONFIG.popup);



      try {

        if (window._isLoggingOut === true) {

          console.log('检测到全局登出标记，跳过登录状态检查');

          return;

        }



        const loginStatus = checkLoginStatus();



        if (loginStatus) {

          console.log('用户已登录，准备跳转到控制面板');

          showToast(t('auth.alreadyLoggedIn'), 'info');

          setTimeout(() => {

            router.push('/dashboard');

          }, 500);

        }

      } catch (error) {

        console.error("登录状态检查失败", error);

      }

    });



    const validateForm = () => {

      let isValid = true;



      errors.email = '';

      errors.password = '';



      if (!validateRequired(formData.email)) {

        errors.email = t('validation.emailRequired');

        isValid = false;

      } else if (!validateEmail(formData.email)) {

        errors.email = t('validation.emailInvalid');

        isValid = false;

      }



      if (!validateRequired(formData.password)) {

        errors.password = t('validation.passwordRequired');

        isValid = false;

      }



      return isValid;

    };



    const handleLogin = async () => {

      if (loading.value || !validateForm()) {

        return;

      }



      loading.value = true;



      try {

        if (!await captcha.loadLoginCaptcha()) {
          showToast(t('messages.configLoadFailed'), 'error');
          return;
        }
        if (!captcha.loginCaptchaReady.value || (captcha.loginCaptchaRequired.value && !captcha.loginCaptchaToken.value)) return;
        const response = await login(formData, captcha.loginCaptchaToken.value);



        showToast(response.message || t('auth.loginSuccess'), 'success', 3000);



        setTimeout(() => {

          router.push('/dashboard');

        }, 300);

      } catch (error) {

        showToast(error.response?.message || error.message || t('auth.loginFailed'), 'error');

      } finally {

        loading.value = false;
        captcha.loginCaptcha.value?.reset();

      }

    };

    return {
      landingEnabled, returning, returnWheel, startReturn, finishReturn,

      ...captcha,
      googleStep,
      telegramStep,
      setGoogleStep,
      formData,

      errors,

      loading,

      showPassword,

      handleLogin,



      logoPath,

      handleLogoError,

      showAuthPopup,

      authPopupConfig,

      handleAuthPopupClose,

      goTo

    };

  }

};

</script>



<style lang="scss" scoped>

.top-toolbar {

  position: fixed;

  top: 20px;

  right: 20px;

  display: flex;

  gap: 10px;

  z-index: 10;

}



.required {

  color: #ff4d4f;

  margin-left: 4px;

  font-size: 16px;

  vertical-align: middle;

}



.input-with-icon {

  position: relative;

  width: 100%;



  .input-icon {

    position: absolute;

    left: 12px;

    top: 50%;

    transform: translateY(-50%);

    color: var(--secondary-text-color);

    width: 20px;

    height: 20px;

  }



  .password-toggle {

    position: absolute;

    right: 12px;

    top: 50%;

    transform: translateY(-50%);

    color: var(--secondary-text-color);

    cursor: pointer;

    padding: 4px;

    display: flex;

    align-items: center;

    justify-content: center;

    transition: color 0.2s ease;



    &:hover {

      color: var(--theme-color);

    }

  }



  .form-control {

    padding-left: 40px;

    height: 45px;

    border-radius: 8px;

    border: 1px solid var(--input-border-color, transparent);

    background-color: var(--input-bg-color, #f9f9f9);

    transition: all 0.3s ease;

    color: var(--primary-text-color);



    &[type="password"],

    &[type="text"] {

      padding-right: 40px;

    }



    &:focus {

      outline: none;

      border-color: var(--theme-color);

      box-shadow: 0 0 0 2px var(--primary-color-focus);

      background-color: var(--input-focus-bg-color, #fff);

    }



    &::placeholder {

      color: var(--placeholder-color, #aaa);

    }

  }

}



.form-options {

  display: flex;

  justify-content: space-between;

  align-items: center;

  margin-bottom: 1.5rem;



  .checkbox-container {
    .checkbox-label {

      color: var(--secondary-text-color);

      font-size: 0.875rem;

    }

  }



  .forgot-password {

    color: var(--theme-color);

    font-size: 0.875rem;

    text-decoration: none;

    transition: color 0.3s ease, opacity 0.3s ease;



    &:hover {

      opacity: 0.8;

    }

  }

}



.btn {

  height: 45px;

  border-radius: 8px;

  transition: all 0.3s;

  display: flex;

  align-items: center;

  justify-content: center;



  &.btn-primary {

    background-color: var(--theme-color);

    border: none;

    color: white;

    font-weight: 600;



    &:hover:not(:disabled) {

      background-color: var(--primary-color-hover);

    }



    &:disabled {

      opacity: 0.6;

      cursor: not-allowed;

    }



    .icon-right {

      margin-left: 8px;

    }

  }

}



.error-message {

  display: block;

  color: #ff4d4f;

  font-size: 0.8rem;

  margin-top: 0.3rem;

}





@media (max-width: 576px) {

  .auth-card {

    padding: 1.5rem;

  }



  .form-options {

    flex-direction: row;

    justify-content: space-between;

    align-items: center;

    flex-wrap: wrap;

    gap: 0.5rem;



    .remember-me {

      flex: 0 0 auto;

    }



    .forgot-password {

      flex: 0 0 auto;

      margin-left: auto;

    }

  }

}





@media (min-width: 576px) and (max-width: 992px) {

  .auth-container {

    padding: 2rem;

  }

}





.dark-theme {

  .input-with-icon {

    .input-icon {

      color: var(--secondary-text-color);

    }



    .form-control {

      background-color: var(--input-bg-color, #333);

      border-color: var(--input-border-color, #444);



      &:focus {

        background-color: var(--input-focus-bg-color, #3a3a3a);

        border-color: var(--theme-color);

      }



      &::placeholder {

        color: var(--placeholder-color, #777);

      }

    }

  }





}



.auth-footer {

  margin-top: 24px;



  a.btn {

    display: flex !important;

    align-items: center !important;

    justify-content: center !important;

    text-decoration: none;

    height: 45px !important;

    line-height: normal !important;

  }

}



.guest-browse-btn {
  margin-top: 12px;
}

.btn.btn-secondary.btn-block {

  height: 45px !important;

  display: flex !important;

  align-items: center !important;

  justify-content: center !important;

  line-height: normal !important;

  color: var(--text-color);

  border: 1px solid var(--border-color);

  background-color: transparent;

  transition: all 0.3s ease;



  &:hover {

    border-color: var(--theme-color);

    background-color: rgba(var(--theme-color-rgb), 0.05);

    color: var(--theme-color) !important;

    -webkit-text-fill-color: var(--theme-color) !important;

    background-image: none !important;

  }

}



.loading-wrapper {

  display: flex;

  align-items: center;

  justify-content: center;

  gap: 8px;

  transition: all 0.3s ease;



  svg {

    display: none;

  }



  &::before {

    content: "";

    width: 16px;

    height: 16px;

    border: 2px solid rgba(255, 255, 255, 0.3);

    border-radius: 50%;

    border-top-color: white;

    animation: spin 1s linear infinite;

    margin-right: 8px;

  }



  span {

    display: inline-block;

    animation: pulse 1.5s infinite ease-in-out;

  }

}



@keyframes pulse {

  0%, 100% { opacity: 1; }

  50% { opacity: 0.7; }

}



@keyframes spin {

  from { transform: rotate(0deg); }

  to { transform: rotate(360deg); }

}



@keyframes cardAppear {

  0% {

    opacity: 0;

  }

  100% {

    opacity: 1;

  }

}



@keyframes formAppear {

  0% {

    opacity: 0;

  }

  100% {

    opacity: 1;

  }

}



.auth-logo {

  margin-bottom: 1.5rem;

  text-align: center;

  img {

    width: 60px;

    height: 60px;

    min-width: 60px;

    min-height: 60px;

    border-radius: 12px;

    object-fit: cover;

    cursor: pointer;

    user-select: none;

  }

}

@media (max-width: 768px), (max-height: 500px) {
  .login-page {
    flex: 1 0 auto;
    min-height: 0;
    padding: calc(64px + env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-left, 0px)) 12px max(12px, env(safe-area-inset-right, 0px));
    overflow: visible;
    .top-toolbar {
      position: absolute;
      top: calc(12px + env(safe-area-inset-top, 0px));
      right: calc(12px + env(safe-area-inset-right, 0px));
      gap: 8px;
    }
    .auth-card { padding: 18px clamp(16px, 5vw, 24px); }
    .auth-header { margin-bottom: 16px; }
    .auth-logo { margin-bottom: 8px; }
    .auth-logo img { width: 44px; height: 44px; min-width: 44px; min-height: 44px; }
    .auth-form .form-control { font-size: 16px; }
    .auth-form .form-group, .auth-form .form-options { margin-bottom: 12px; }
    .auth-footer { margin-top: 14px; }
  }
}
</style>
