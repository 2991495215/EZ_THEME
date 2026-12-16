<template>

  <div class="profile-container">

    <div class="profile-inner">

      <div v-if="loading" class="profile-content profile-skeleton content-skeleton" role="status" :aria-label="$t('common.loading')">
        <div class="profile-column" aria-hidden="true">
          <div class="profile-card identity-card">
            <div class="identity-row">
              <div class="identity-avatar content-skeleton-block"></div>
              <div class="skeleton-title content-skeleton-block"></div>
            </div>
            <div class="account-totals">
              <div v-for="i in 2" :key="i" class="content-skeleton-block"></div>
            </div>
            <div v-if="PROFILE_CONFIG.showGiftCardRedeem" class="gift-card-form">
              <div class="content-skeleton-block" style="flex: 1"></div>
              <div class="content-skeleton-block" style="width: 5rem"></div>
            </div>
          </div>
          <div class="profile-card">
            <div class="card-header">
              <div class="skeleton-title content-skeleton-block"></div>
              <div class="skeleton-legal content-skeleton-block"></div>
            </div>
            <div v-for="i in 3" :key="i" class="setting-item">
              <div class="setting-icon content-skeleton-block"></div>
              <div class="setting-info content-skeleton-block"></div>
              <div class="skeleton-toggle content-skeleton-block"></div>
            </div>
          </div>
          <div class="profile-card bots-card">
            <div class="skeleton-title content-skeleton-block"></div>
            <div class="skeleton-legal content-skeleton-block"></div>
          </div>
        </div>
        <div class="profile-column" aria-hidden="true">
          <div class="profile-card security-card">
            <div class="card-header">
              <div class="skeleton-title content-skeleton-block"></div>
              <div class="skeleton-legal content-skeleton-block"></div>
            </div>
            <div v-for="i in 2" :key="i" class="telegram-binding">
              <div class="setting-icon content-skeleton-block"></div>
              <div class="setting-info content-skeleton-block"></div>
              <div class="skeleton-legal content-skeleton-block"></div>
            </div>
          </div>
          <div v-if="showImportSubscription" class="profile-card">
            <div class="card-header"><div class="skeleton-title content-skeleton-block"></div></div>
            <div class="skeleton-action content-skeleton-block"></div>
            <div class="subscription-info content-skeleton-block"></div>
          </div>
          <div v-if="PROFILE_CONFIG.showRecentDevices" class="profile-card">
            <div class="card-header"><div class="skeleton-title content-skeleton-block"></div></div>
            <div class="skeleton-binding content-skeleton-block"></div>
          </div>
        </div>
      </div>

      <div v-else-if="error" class="error-state">
        <IconAlertTriangle :size="48" class="error-icon" />
        <p>{{ error }}</p>
        <button class="retry-button" @click="fetchUserInfo">{{ $t('common.retry') }}</button>
      </div>

      <div v-else class="profile-content">
        <div class="profile-column">
          <div class="profile-card identity-card">
            <div class="identity-row">
              <span class="identity-avatar" aria-hidden="true"><component v-if="avatarIcon" :is="avatarIcon" :size="27"/><template v-else>{{ userInfo.email?.charAt(0).toUpperCase() || 'Z' }}</template></span>
              <div>
                <h2>{{ userInfo.email }}</h2>
                <p v-if="userInfo.created_at">{{ $t('profile.createdAt') }} · {{ formatDate(userInfo.created_at) }}</p>
              </div>
            </div>
            <div class="account-totals">
              <div>
                <span><IconWallet :size="16"/>{{ $t('dashboard.accountBalance') }}</span>
                <strong>{{ formatBalance(userInfo.balance) }}</strong>
              </div>
              <div>
                <span><IconCoins :size="16"/>{{ $t('profile.commission') }}</span>
                <strong>{{ formatBalance(userInfo.commission_balance) }}</strong>
              </div>
            </div>
            <form v-if="PROFILE_CONFIG.showGiftCardRedeem" class="gift-card-form" @submit.prevent="redeemGiftCard">
              <input type="text" ref="giftCardInput" v-model="giftCardCode" class="gift-card-input"
                     :aria-label="$t('profile.giftCard')" :placeholder="$t('profile.giftCardPlaceholder')" />
              <button type="submit" class="gift-card-btn" :disabled="isRedeeming || !giftCardCode">
                <span v-if="isRedeeming" class="loader"></span>
                <IconGift v-else :size="18" />{{ $t('profile.giftCardSubmit') }}
              </button>
            </form>
          </div>

          <div class="profile-card preferences-card">
            <div class="card-header">
              <h3>{{ $t('profile.accountSettings') }}</h3>
              <button type="button" class="action-btn" data-legal-doc="terms" aria-haspopup="dialog" aria-controls="legalDialog">
                <IconFileText :size="18" aria-hidden="true" />{{ $t('profile.termsAndPrivacy') }}
              </button>
            </div>
            <div class="settings-content">
              <div class="setting-item">
                <span class="setting-icon"><IconBell :size="19"/></span>
                <div class="setting-info">
                  <span class="setting-label">{{ $t('profile.expireRemind') }}</span>
                  <span class="setting-description">{{ $t('profile.expireRemindDesc') }}</span>
                </div>
                <div class="setting-toggle">
                  <label class="switch" :class="{ 'disabled': updatingSettings }">
                    <input type="checkbox" :aria-label="$t('profile.expireRemind')" v-model="remindExpire" @change="updateRemindSettings('expire')" :disabled="updatingSettings" />
                    <span class="slider round" :class="{ 'loading': updatingExpire }"></span>
                  </label>
                </div>
              </div>
              <div class="setting-item">
                <span class="setting-icon"><IconTransferVertical :size="19"/></span>
                <div class="setting-info">
                  <span class="setting-label">{{ $t('profile.trafficRemind') }}</span>
                  <span class="setting-description">{{ $t('profile.trafficRemindDesc') }}</span>
                </div>
                <div class="setting-toggle">
                  <label class="switch" :class="{ 'disabled': updatingSettings }">
                    <input type="checkbox" :aria-label="$t('profile.trafficRemind')" v-model="remindTraffic" @change="updateRemindSettings('traffic')" :disabled="updatingSettings" />
                    <span class="slider round" :class="{ 'loading': updatingTraffic }"></span>
                  </label>
                </div>
              </div>
              <div class="setting-item">
                <span class="setting-icon"><IconRefresh :size="19"/></span>
                <div class="setting-info">
                  <span class="setting-label">{{ $t('profile.autoRenewal') }}</span>
                  <span class="setting-description">{{ $t('profile.autoRenewalDesc') }}</span>
                </div>
                <div class="setting-toggle">
                  <label class="switch" :class="{ 'disabled': updatingSettings }">
                    <input type="checkbox" :aria-label="$t('profile.autoRenewal')" v-model="remindAutoRenewal" @change="updateRemindSettings('auto_renewal')" :disabled="updatingSettings" />
                    <span class="slider round" :class="{ 'loading': updatingAutoRenewal }"></span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="profile-card bots-card">
            <h3>{{ $t('profile.bots') }}</h3>
            <div class="action-buttons">
              <button v-if="commConfig?.telegram_discuss_link" class="action-btn" @click="openTelegramGroup">
                <IconBrandTelegram :size="18" />{{ $t('profile.telegramGroup') }}
              </button>
              <a class="action-btn" href="https://t.me/ZincNetNotifyBot" target="_blank" rel="noopener noreferrer">
                <IconBrandTelegram :size="18" />{{ $t('profile.telegramBot') }}
              </a>
            </div>
          </div>
        </div>

        <div class="profile-column">
          <div class="profile-card security-card">
            <div class="card-header">
              <h3>{{ $t('profile.security') }}</h3>
              <button class="action-btn" @click="showPasswordModal = true">
                <IconLock :size="18" />{{ $t('profile.changePassword') }}
              </button>
            </div>
            <div class="settings-content">
              <GoogleAuthorization account />
              <div class="telegram-binding">
                <span class="telegram-binding-icon"><IconBrandTelegram :size="20" /></span>
                <div class="telegram-binding-info">
                  <strong>Telegram</strong>
                  <p aria-live="polite">{{ $t(telegramBinding === null ? 'profile.telegramBindingUnknown' : telegramBinding ? 'profile.telegramBound' : 'profile.telegramNotBound') }}</p>
                </div>
                <button v-if="telegramBinding === false" type="button" class="btn btn-primary" @click="startTelegramBinding" :disabled="loadingTelegramLink">
                  {{ $t('profile.bindTelegram') }}
                </button>
                <button v-if="telegramBinding" type="button" class="btn btn-secondary" @click="unlinkTelegram" :disabled="loadingTelegramLink">
                  {{ $t('profile.telegramUnlink') }}
                </button>
              </div>
            </div>

          </div>

          <div v-if="showImportSubscription" class="profile-card">
            <div class="card-header"><h3>{{ $t('profile.subscription') }}</h3></div>
            <div class="action-buttons">
              <button v-if="subscriptionUrl" class="action-btn" @click="copySubscriptionUrl">
                <IconCopy :size="18" />{{ $t('profile.copySubscription') }}
              </button>
              <button class="action-btn danger" @click="showResetModal = true">
                <IconRefresh :size="18" />{{ $t('profile.resetSecurity') }}
              </button>
            </div>
            <div v-if="subscriptionUrl" class="subscription-info">
              <div class="subscription-url">{{ subscriptionUrl }}</div>
            </div>
          </div>

          <div v-if="PROFILE_CONFIG.showRecentDevices" class="profile-card">
            <div class="card-header">
              <h3>{{ $t('profile.recentDevices') }}</h3>
            </div>
            <div class="settings-content">
              <!-- 加载状态 -->
              <div v-if="loadingSessions" class="device-loading">
                <div class="session-skeleton" v-for="i in 3" :key="i">
                  <div class="session-skeleton-icon content-skeleton-block"></div>
                  <div class="session-skeleton-content">
                    <div class="session-skeleton-title content-skeleton-block"></div>
                    <div class="session-skeleton-info content-skeleton-block"></div>
                  </div>
                </div>
              </div>

              <!-- 错误状态 -->
              <div v-else-if="sessionError" class="device-error">
                <p>{{ sessionError }}</p>
                <button class="refresh-btn" @click="fetchActiveSessions">
                  {{ $t('common.retry') }}
                </button>
              </div>

              <!-- 无数据状态 -->
              <div v-else-if="activeSessions.length === 0" class="device-empty">
                <IconDevices :size="48" class="empty-icon" />
                <p>{{ $t('profile.noDevices') }}</p>
              </div>

              <!-- 数据列表 -->
              <div v-else class="device-list">
                <div v-for="(session, index) in activeSessions" :key="index" class="device-item">
                  <div class="device-icon">
                    <component :is="getDeviceIcon(session.ua)" :size="24" />
                  </div>
                  <div class="device-info">
                    <div class="device-name">{{ formatDeviceInfo(session.ua) }}</div>
                    <div class="device-meta">
                      <span class="device-ip">{{ session.ip || $t('profile.unknownIP') }}</span>
                      <span class="device-time">{{ formatTimestamp(session.login_at) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      <!-- 修改密码弹窗 -->

      <transition name="modal-fade">

        <div v-if="showPasswordModal" class="modal-overlay" @click="showPasswordModal = false">

          <div class="modal-content" @click.stop>

            <div class="modal-header">

              <h3>{{ $t('profile.changePasswordTitle') }}</h3>

              <button class="modal-close" @click="showPasswordModal = false">

                <IconX :size="20" />

              </button>

            </div>

            <div class="modal-body">

              <div class="form-group">

                <label>{{ $t('profile.oldPassword') }}</label>

                <input

                  type="password"

                  v-model="passwordForm.oldPassword"

                  :placeholder="$t('profile.oldPassword')"

                />

              </div>

              <div class="form-group">

                <label>{{ $t('profile.newPassword') }}</label>

                <input

                  type="password"

                  v-model="passwordForm.newPassword"

                  :placeholder="$t('profile.newPassword')"

                />

              </div>

              <div class="form-group">

                <label>{{ $t('profile.confirmPassword') }}</label>

                <input

                  type="password"

                  v-model="passwordForm.confirmPassword"

                  :placeholder="$t('profile.confirmPassword')"

                />

                <div v-if="passwordMismatch" class="error-text">

                  {{ $t('profile.passwordMismatch') }}

                </div>

              </div>

            </div>

            <div class="modal-footer">

              <button class="btn-cancel" @click="showPasswordModal = false">

                {{ $t('common.cancel') }}

              </button>

              <button

                class="btn-submit"

                @click="changePassword"

                :disabled="changingPassword || !validatePasswordForm()"

              >

                <span v-if="changingPassword" class="loader"></span>

                {{ $t('common.submit') }}

              </button>

            </div>

          </div>

        </div>

      </transition>



      <!-- 重置订阅弹窗 -->

      <transition name="modal-fade">

        <div v-if="showResetModal" class="modal-overlay" @click="showResetModal = false">

          <div class="modal-content" @click.stop>

            <div class="modal-header">

              <h3>{{ $t('profile.resetSecurityTitle') }}</h3>

              <button class="modal-close" @click="showResetModal = false">

                <IconX :size="20" />

              </button>

            </div>

            <div class="modal-body">

              <p>{{ $t('profile.resetSecurityConfirm') }}</p>

            </div>

            <div class="modal-footer">

              <button class="btn-cancel" @click="showResetModal = false">

                {{ $t('common.cancel') }}

              </button>

              <button

                class="btn-submit danger"

                @click="resetSecurity"

                :disabled="resetting"

              >

                <span v-if="resetting" class="loader"></span>

                {{ $t('common.confirm') }}

              </button>

            </div>

          </div>

        </div>

      </transition>

    </div>



  </div>



</template>



<script setup name="UserProfile">
import { readAuthData, getAuthSession } from '@/api/client/authToken';
import GoogleAuthorization from '@/components/auth/GoogleAuthorization.vue';

import { ref, computed, inject, onMounted, onUnmounted, watch } from 'vue';

import { useI18n } from 'vue-i18n';

import { useRoute, useRouter } from 'vue-router';

import {

  getUserInfo,

  changePassword as apiChangePassword,

  resetSecurity as apiResetSecurity,

  updateRemindSettings as apiUpdateRemind,

  redeemGiftCard as apiRedeemGiftCard,

  getActiveSession,

  getCommConfig,

  getTelegramBinding,

  getUserSubscribe

} from '@/api/user';

import { formatDate } from '@/utils/formatters';

import {

  IconBell, IconFileText, IconCoins, IconTransferVertical, IconWallet,
  IconAlertTriangle,

  IconLock,

  IconRefresh,

  IconCopy,

  IconX,

  IconGift,

  IconDevices,

  IconDeviceMobile,

  IconDeviceDesktop,

  IconBrowser,

  IconBrandTelegram

} from '@tabler/icons-vue';

import useToast from '@/hooks/useToast';

import { reloadMessages } from '@/i18n';

import { DASHBOARD_CONFIG, PROFILE_CONFIG } from '@/utils/baseConfig';
import { formatDeviceName, formatProfileTimestamp, getDeviceType } from './composables/profileDevice';



defineOptions({

  name: 'UserProfile'

});



reloadMessages();



const { t } = useI18n();

const { success, error: showError } = useToast();



const loading = ref(true);

const error = ref('');

const avatarIcon = inject('avatarIcon');
const userInfo = ref({});

const showPasswordModal = ref(false);

const showResetModal = ref(false);

const changingPassword = ref(false);

const resetting = ref(false);

const remindExpire = ref(false);

const remindTraffic = ref(false);

const remindAutoRenewal = ref(false);

const subscriptionUrl = ref('');



const commConfig = ref({

  is_telegram: 0,

  telegram_discuss_link: ''

});

const telegramBinding = ref(null);
const loadingTelegramLink = ref(false);

const formatBalance = amount => {
  if (amount == null || !Number.isFinite(Number(amount))) return '—';
  return (commConfig.value?.currency_symbol || '$') + (Number(amount) / 100).toFixed(2);
};

const activeSessions = ref([]);

const loadingSessions = ref(false);

const sessionError = ref('');



const giftCardInput = ref(null);
const giftCardCode = ref('');

const isRedeeming = ref(false);



const updatingSettings = ref(false);

const updatingExpire = ref(false);

const updatingTraffic = ref(false);

const updatingAutoRenewal = ref(false);

const showImportSubscription = ref(DASHBOARD_CONFIG.showImportSubscription)

const passwordForm = ref({

  oldPassword: '',

  newPassword: '',

  confirmPassword: ''

});



const passwordMismatch = computed(() => {

  if (!passwordForm.value.confirmPassword) return false;

  return passwordForm.value.newPassword !== passwordForm.value.confirmPassword;

});



const validatePasswordForm = () => {

  return (

    passwordForm.value.oldPassword &&

    passwordForm.value.newPassword &&

    passwordForm.value.confirmPassword &&

    !passwordMismatch.value

  );

};



const route = useRoute();

const router = useRouter();

watch([giftCardInput, () => route.query.redeemGiftCard], ([input, open]) => {
  if (!input || open !== 'true') return;
  input.scrollIntoView({ block: 'center' });
  input.focus({ preventScroll: true });
}, { flush: 'post' });



const fetchUserInfo = async (showLoading = true) => {

  if (showLoading) {

    loading.value = true;

  }

  error.value = '';



  try {

    const [response] = await Promise.all([getUserInfo(), fetchSubscribeInfo()]);



    if (response && response.data) {

      userInfo.value = response.data;



      remindExpire.value = !!response.data.remind_expire;

      remindTraffic.value = !!response.data.remind_traffic;

      remindAutoRenewal.value = !!response.data.auto_renewal;





    } else {

      error.value = t('common.unknownError');

    }

  } catch (err) {

    if (err.code === 'ERR_CANCELED') return;
    console.error('Failed to fetch user info:', err);

    error.value = err?.message || t('common.networkError');



    showError(error.value);

  } finally {

    if (showLoading) {

      loading.value = false;

    }



    checkOpenPasswordModal();

  }

};



const checkOpenPasswordModal = () => {

  if (route.query.openPasswordModal === 'true') {

    setTimeout(() => {

      showPasswordModal.value = true;



      const query = { ...route.query };

      delete query.openPasswordModal;

      router.replace({ query });

    }, 500);

  }

};



watch(() => route.query, (newQuery) => {

  if (newQuery.openPasswordModal === 'true') {

    setTimeout(() => {

      showPasswordModal.value = true;



      const query = { ...newQuery };

      delete query.openPasswordModal;

      router.replace({ query });

    }, 500);

  }

}, { immediate: true });



const fetchSubscribeInfo = async () => {

  try {

    const response = await getUserSubscribe();

    if (response && response.data) {

      subscriptionUrl.value = response.data.subscribe_url || '';

    }

  } catch (err) {

    console.error('Failed to fetch subscribe info:', err);

  }

};



const fetchCommConfig = async () => {
  try {
    const response = await getCommConfig();
    commConfig.value = response?.data ?? null;
  } catch {
    commConfig.value = null;
  }
};



const openTelegramGroup = () => {

  if (commConfig.value && commConfig.value.telegram_discuss_link) {

    window.open(commConfig.value.telegram_discuss_link, '_blank');

  }

};



const requestTelegramBinding = async (path) => {
  const session = getAuthSession();
  const authorization = await readAuthData();
  if (!authorization || session !== getAuthSession()) throw new Error();
  const response = await fetch('/api/v1' + path, {
    method: 'POST', headers: { Authorization: authorization, Accept: 'application/json' },
    credentials: 'same-origin', cache: 'no-store', redirect: 'error',
  });
  const json = await response.json();
  if (!response.ok || session !== getAuthSession()) throw new Error();
  return json.data;
};

const startTelegramBinding = async () => {
  loadingTelegramLink.value = true;
  try {
    const { url } = await requestTelegramBinding('/passport/telegram/binding-start');
    const target = new URL(url);
    if (target.origin !== 'https://oauth.telegram.org' || target.pathname !== '/auth') throw new Error();
    window.location.assign(target.href);
  } catch {
    showError(t('profile.telegramBindingError'));
  } finally {
    loadingTelegramLink.value = false;
  }
};

const completeTelegramBinding = async () => {
  const { telegram_binding: result, ...query } = route.query;
  if (!result) return;
  loadingTelegramLink.value = true;
  try {
    await router.replace({ query });
    if (result === 'cancelled') return;
    if (result !== 'ready') throw new Error();
    const data = await requestTelegramBinding('/passport/telegram/binding-finish');
    if (data.result === 'conflict') return showError(t('profile.accountBindingConflict'));
    if (data.result !== 'ok') throw new Error();
    success(t('profile.telegramBindingUpdated'));
  } catch {
    showError(t('profile.telegramBindingError'));
  } finally {
    await refreshTelegramBinding();
    loadingTelegramLink.value = false;
  }
};

const unlinkTelegram = async () => {
  if (!window.confirm(t('profile.telegramUnlinkConfirm'))) return;
  loadingTelegramLink.value = true;
  try {
    const data = await requestTelegramBinding('/user/telegram/unlink');
    if (data?.linked !== false) throw new Error();
    telegramBinding.value = false;
    success(t('profile.telegramUnlinked'));
  } catch {
    showError(t('profile.telegramUnlinkError'));
  } finally {
    loadingTelegramLink.value = false;
  }
};

const refreshTelegramBinding = async () => {
  const previous = telegramBinding.value;
  try {
    const { data } = await getTelegramBinding();
    if (telegramBinding.value === previous && typeof data?.linked === 'boolean') telegramBinding.value = data.linked;
  } catch { /* Keep the last confirmed status. */ }
};






const updateRemindSettings = async (type) => {

  updatingSettings.value = true;



  if (type === 'expire') {

    updatingExpire.value = true;

  } else if (type === 'traffic') {

    updatingTraffic.value = true;

  } else if (type === 'auto_renewal') {

    updatingAutoRenewal.value = true;

  }



  try {

    const data = {

      remind_expire: remindExpire.value ? 1 : 0,

      remind_traffic: remindTraffic.value ? 1 : 0,

      auto_renewal: remindAutoRenewal.value ? 1 : 0

    };



    const response = await apiUpdateRemind(data);



    if (response && response.data) {

      success(t('profile.updateSuccess'));

    }

  } catch (err) {

    console.error('Failed to update remind settings:', err);



    remindExpire.value = !!userInfo.value.remind_expire;

    remindTraffic.value = !!userInfo.value.remind_traffic;

    remindAutoRenewal.value = !!userInfo.value.auto_renewal;



    showError(t('profile.updateError'));

  } finally {

    await fetchUserInfo(false);



    updatingSettings.value = false;

    updatingExpire.value = false;

    updatingTraffic.value = false;

    updatingAutoRenewal.value = false;

  }

};



const changePassword = async () => {

  if (!validatePasswordForm()) return;



  changingPassword.value = true;



  try {

    const data = {

      old_password: passwordForm.value.oldPassword,

      new_password: passwordForm.value.newPassword

    };



    const response = await apiChangePassword(data);



    if (response && response.data) {

      success(t('profile.passwordChanged'));



      passwordForm.value = {

        oldPassword: '',

        newPassword: '',

        confirmPassword: ''

      };



      showPasswordModal.value = false;

    }

  } catch (err) {

    console.error('Failed to change password:', err);



    showError(t('profile.passwordError'));

  } finally {

    changingPassword.value = false;

  }

};



const resetSecurity = async () => {

  resetting.value = true;



  try {

    const response = await apiResetSecurity();



    if (response && response.data) {

      subscriptionUrl.value = response.data;



      success(t('profile.resetSuccess'));



      showResetModal.value = false;

    }

  } catch (err) {

    console.error('Failed to reset security:', err);



    showError(t('profile.resetError'));

  } finally {

    resetting.value = false;

  }

};



const copySubscriptionUrl = () => {

  if (!subscriptionUrl.value) return;



  navigator.clipboard.writeText(subscriptionUrl.value)

    .then(() => {

      success(t('profile.subscriptionCopied'));

    })

    .catch(err => {

      console.error('Failed to copy text:', err);

    });

};



const redeemGiftCard = async () => {

  if (!giftCardCode.value) {

    showError(t('profile.giftCardEmpty'));

    return;

  }



  isRedeeming.value = true;



  try {

    const response = await apiRedeemGiftCard(giftCardCode.value);



    if (response && response.data) {

      success(t('profile.giftCardSuccess'));

      giftCardCode.value = '';


      await fetchUserInfo(false);

    }

  } catch (err) {

    showError(err.response?.message || t('profile.giftCardError'));

  } finally {

    isRedeeming.value = false;

  }

};



const fetchActiveSessions = async () => {

  loadingSessions.value = true;

  sessionError.value = '';



  try {

    const response = await getActiveSession();



    if (response && response.data) {

      const sessions = Array.isArray(response.data) ? response.data :

                      (typeof response.data === 'object' && response.data !== null ? Object.values(response.data) : []);



      const sortedSessions = sessions.sort((a, b) => {

        if (!a.login_at || !b.login_at) return 0;

        return b.login_at - a.login_at;

      });



      activeSessions.value = sortedSessions.slice(0, 10);

    } else {

      sessionError.value = t('profile.sessionError');

    }

  } catch (err) {

    console.error('Failed to fetch active sessions:', err);

    sessionError.value = err?.message || t('common.networkError');

  } finally {

    loadingSessions.value = false;


  }

};



const getDeviceIcon = (ua) => {
  const deviceType = getDeviceType(ua);
  return deviceType === 'ios' || deviceType === 'android' ? IconDeviceMobile : deviceType === 'unknown' ? IconBrowser : IconDeviceDesktop;
};

const formatDeviceInfo = (ua) => {
  return formatDeviceName(ua, {
    unknownDevice: t('profile.unknownDevice'),
    unknownBrowser: t('profile.unknownBrowser')
  });
};



const formatTimestamp = (timestamp) => {
  return formatProfileTimestamp(timestamp);
};



onMounted(() => {
  completeTelegramBinding();
  window.addEventListener('focus', refreshTelegramBinding);
  refreshTelegramBinding();

  loading.value = true;
  Promise.all([

    fetchUserInfo(false),

    PROFILE_CONFIG.showRecentDevices ? fetchActiveSessions() : Promise.resolve(),

    fetchCommConfig()

  ]).finally(() => {

    loading.value = false;

    checkOpenPasswordModal();

  });

});

onUnmounted(() => window.removeEventListener('focus', refreshTelegramBinding));

</script>



<style lang="scss" scoped>

.profile-container { padding: 20px 20px 48px; }
.profile-inner { max-width: 1200px; margin: 0 auto; container-type: inline-size; }
.profile-content, .profile-column { display: grid; gap: 18px; align-items: start; }
.profile-content { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.profile-column { grid-template-columns: minmax(0, 1fr); }
.profile-card {
  min-width: 0;
  padding: 20px;
  border-radius: 16px;
  overflow-wrap: anywhere;
  transition: border-color var(--motion-fast) ease;
  h3 { margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; }
}
.card-header, .identity-row, .setting-item, .bots-card, .telegram-binding {
  display: flex;
  align-items: center;
  gap: 12px;
}
.card-header { justify-content: space-between; flex-wrap: wrap; }
.bots-card { justify-content: space-between; flex-wrap: wrap; }
.bots-card .action-buttons { margin-left: auto; justify-content: flex-end; }
.card-header { margin-bottom: 14px; }
.identity-row {
  h2 { font-size: 18px; line-height: 25px; margin: 0; }
  p { font-size: 13px; color: var(--secondary-text-color); margin: 3px 0 0; line-height: 20px; }
}
.identity-avatar, .setting-icon, .telegram-binding-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  color: var(--accent-ink, var(--theme-color));
  background-color: rgba(var(--theme-color-rgb), .08);
}
.identity-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  font-size: 21px;
  font-weight: 600;
  background-color: var(--theme-color);
  color: white;
}
.account-totals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 16px;
  > div {
    border-radius: 12px;
    padding: 12px 14px;
    min-height: 78px;
    background: rgba(var(--theme-color-rgb), .065);
  }
  span { display: flex; gap: 6px; align-items: center; font-size: 13px; line-height: 20px; color: var(--secondary-text-color); }
  strong { display: block; margin-top: 4px; font-size: 23px; line-height: 30px; font-variant-numeric: tabular-nums; }
}
.gift-card-form {
  display: flex;
  gap: 8px;
  min-height: 40px;
  margin-top: 16px;
  .gift-card-input {
    min-width: 0;
    flex: 1;
    padding: 8px 12px;
    background-color: var(--card-background);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    color: var(--text-color);
    font-size: 14px;
    &:focus { outline: none; border-color: var(--theme-color); box-shadow: 0 0 0 3px rgba(var(--theme-color-rgb), .1); }
  }
}
.action-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.action-btn, .gift-card-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 13px;
  min-height: 36px;
  border: 0;
  border-radius: 8px;
  text-decoration: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  background-color: rgba(var(--theme-color-rgb), .085);
  color: var(--accent-ink, var(--theme-color));
  transition: background-color var(--motion-fast) ease;
  &:hover { background-color: rgba(var(--theme-color-rgb), .15); }
  &.danger {
    color: var(--danger-color, #dc4343);
    background-color: rgba(244, 67, 54, .08);
    &:hover { background-color: rgba(244, 67, 54, .16); }
  }
}
.gift-card-btn {
  background-color: var(--theme-color);
  color: #fff;
  &:hover { background-color: rgba(var(--theme-color-rgb), .9); }
  &:disabled { opacity: .65; cursor: not-allowed; }
  .loader { width: 16px; height: 16px; border: 2px solid #ffffff4d; border-top-color: white; border-radius: 50%; animation: spin 1s linear infinite; }
}
.setting-item {
  padding-block: 12px;
  & + & { border-top: 1px solid var(--border-color); }
  &:last-child { padding-bottom: 0; }
}
.setting-info { min-width: 0; flex: 1; }
.setting-label { display: block; font-size: 14px; font-weight: 600; line-height: 21px; }
.setting-description, .telegram-binding-info p { display: block; margin: 2px 0 0; color: var(--secondary-text-color); font-size: 13px; line-height: 19px; }
.setting-toggle { display: flex; }
.security-card {
  .card-header { min-height: 36px; }
  :deep(.google-account) { padding: 12px 0; border: 0; border-radius: 0; border-bottom: 1px solid var(--border-color); }
  :deep(.google-account-info p) { margin: 2px 0 0; font-size: 13px; line-height: 19px; }
  :deep(.google-account-info h4) { font-size: 14px; line-height: 21px; }
  :deep(.google-account-row), .telegram-binding { flex-wrap: wrap; gap: 10px; }
  :deep(.google-account .btn), .telegram-binding .btn { min-height: 36px; padding: 7px 12px; font-size: 13px; }
}
.telegram-binding { padding-top: 12px; }
.telegram-binding-icon { color: #229ed9; background-color: rgba(34, 158, 217, .09); width: 40px; height: 40px; }
.telegram-binding-info { flex: 1 0 5rem; min-width: 0; font-size: 14px; line-height: 21px; }
.subscription-info { margin-top: 12px; padding: 12px; background-color: rgba(var(--theme-color-rgb), .055); border-radius: 9px; min-height: 62px; }
.subscription-url { font-size: 13px; line-height: 19px; word-break: break-all; user-select: all; }
.profile-skeleton {
  .content-skeleton-block { background-color: var(--content-skeleton-color); }
  .skeleton-legal { width: 108px; height: 36px; }
  .skeleton-title { width: 8rem; height: 24px; }
  .setting-info { max-width: 12rem; margin-right: auto; height: 42px; }
  .skeleton-toggle { width: 46px; height: 24px; border-radius: 12px; }
  .skeleton-action { height: 36px; width: 80%; }
  .skeleton-binding { height: 66px; }

}
@container (max-width: 820px) {
  .profile-content { grid-template-columns: minmax(0, 1fr); }
  .profile-content, .profile-column { gap: 12px; }
}
@container (max-width: 500px) {
  .profile-card { padding: 14px; border-radius: 13px; }
  .card-header { margin-bottom: 10px; }
  .identity-row h2 { font-size: 16px; }
  .identity-row p, .setting-description { font-size: 12px; }
  .account-totals > div { padding-inline: 10px; }
  .account-totals strong { font-size: 21px; }
  .action-btn, .gift-card-btn { padding-inline: 9px; }
  .security-card :deep(.google-account .btn), .telegram-binding .btn { padding-inline: 8px; }
  .setting-item { gap: 9px; }
}

.error-state {

  display: flex;

  flex-direction: column;

  align-items: center;

  justify-content: center;

  padding: 3rem 1rem;

  text-align: center;



  p {

    margin-top: 1rem;

    color: var(--text-muted);

    font-size: 1.1rem;

  }



  .error-icon {

    color: var(--text-muted);

    opacity: 0.7;

  }



  .retry-button {

    margin-top: 1.5rem;

    height: 40px;

    min-width: 120px;

    padding: 0 16px;

    display: flex;

    align-items: center;

    justify-content: center;

    gap: 8px;

    border-radius: 8px;

    background-color: rgba(var(--theme-color-rgb), 0.85);

    color: white;

    font-weight: 500;

    font-size: 14px;

    border: 1px solid rgba(var(--theme-color-rgb), 0.3);

    box-shadow: 0 8px 20px rgba(var(--theme-color-rgb), 0.25);

    cursor: pointer;

    transition: all 0.3s ease;



    &:hover {

      transform: translateY(-2px);

      box-shadow: 0 10px 25px rgba(var(--theme-color-rgb), 0.35);

      background-color: rgba(var(--theme-color-rgb), 0.95);

    }

  }

}





.switch {

  position: relative;

  display: inline-block;

  width: 46px;

  height: 24px;



  &.disabled {

    opacity: 0.7;

    cursor: not-allowed;

  }



  input {

    opacity: 0;

    width: 0;

    height: 0;



    &:focus-visible + .slider { outline: 2px solid var(--theme-color); outline-offset: 3px; }
    &:checked + .slider {

      background-color: var(--theme-color);

    }



    &:checked + .slider:before {

      transform: translateX(22px);

    }



    &:disabled + .slider {

      cursor: not-allowed;

    }

  }



  .slider {

    position: absolute;

    cursor: pointer;

    top: 0;

    left: 0;

    right: 0;

    bottom: 0;

    background-color: #ccc;

    transition: .4s;



    &.loading {

      overflow: hidden;



      &:before {

        animation: pulse 1.5s infinite;

      }



      &:after {

        content: "";

        position: absolute;

        width: 100%;

        height: 100%;

        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);

        animation: sweep 1.5s infinite;

      }

    }



    &:before {

      position: absolute;

      content: "";

      height: 18px;

      width: 18px;

      left: 3px;

      bottom: 3px;

      background-color: white;

      transition: .4s;

      z-index: 1;

    }



    &.round {

      border-radius: 34px;



      &:before {

        border-radius: 50%;

      }

    }

  }

}



@keyframes pulse {

  0% {

    box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.7);

  }

  70% {

    box-shadow: 0 0 0 5px rgba(255, 255, 255, 0);

  }

  100% {

    box-shadow: 0 0 0 0 rgba(255, 255, 255, 0);

  }

}



@keyframes sweep {

  0% {

    transform: translateX(-100%);

  }

  100% {

    transform: translateX(100%);

  }

}





.modal-overlay {

  position: fixed;

  top: 0;

  left: 0;

  right: 0;

  bottom: 0;

  background-color: rgba(0, 0, 0, 0.5);

  display: flex;

  justify-content: center;

  align-items: center;

  z-index: 1000;

  backdrop-filter: blur(5px);

  -webkit-backdrop-filter: blur(5px);

}



.modal-content {

  background-color: var(--card-background);

  border-radius: 12px;

  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);

  width: 90%;

  max-width: 480px;

  overflow: hidden;

  display: flex;

  flex-direction: column;

}



.modal-header {

  padding: 16px 20px;

  border-bottom: 1px solid var(--border-color);

  display: flex;

  justify-content: space-between;

  align-items: center;



  h3 {

    margin: 0;

    font-size: 18px;

    font-weight: 600;

    color: var(--text-color);

  }



  .modal-close {

    background: none;

    border: none;

    color: var(--text-muted);

    cursor: pointer;

    padding: 4px;

    display: flex;

    align-items: center;

    justify-content: center;

    border-radius: 6px;

    transition: all 0.3s ease;



    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.1);

      color: var(--theme-color);

    }

  }

}



.modal-body {

  padding: 20px;



  p {

    color: var(--text-color);

    font-size: 15px;

    line-height: 1.6;

    margin: 0 0 16px;

  }



  .form-group {

    margin-bottom: 16px;



    &:last-child {

      margin-bottom: 0;

    }



    label {

      display: block;

      font-size: 14px;

      font-weight: 500;

      color: var(--text-color);

      margin-bottom: 8px;

    }



    input {

      width: 100%;

      padding: 10px 12px;

      border: 1px solid var(--border-color);

      border-radius: 8px;

      background-color: var(--bg-secondary);

      color: var(--text-color);

      font-size: 15px;

      transition: all 0.3s ease;



      &:focus {

        outline: none;

        border-color: var(--theme-color);

        box-shadow: 0 0 0 3px rgba(var(--theme-color-rgb), 0.1);

      }

    }



    .error-text {

      margin-top: 6px;

      color: #f44336;

      font-size: 13px;

    }

  }

}



.modal-footer {

  padding: 16px 20px;

  border-top: 1px solid var(--border-color);

  display: flex;

  justify-content: flex-end;

  gap: 12px;



  button {

    padding: 8px 16px;

    border-radius: 8px;

    font-size: 14px;

    font-weight: 500;

    cursor: pointer;

    transition: all 0.3s ease;



    &.btn-cancel {

      background-color: transparent;

      border: 1px solid var(--border-color);

      color: var(--text-color);



      &:hover {

        background-color: rgba(0, 0, 0, 0.05);

      }

    }



    &.btn-submit {

      background-color: var(--theme-color);

      border: none;

      color: white;

      display: flex;

      align-items: center;

      gap: 8px;



      &:hover:not(:disabled) {

        background-color: rgba(var(--theme-color-rgb), 0.9);

      }



      &:disabled {

        opacity: 0.7;

        cursor: not-allowed;

      }



      &.danger {

        background-color: #f44336;



        &:hover:not(:disabled) {

          background-color: #d32f2f;

        }

      }



      .loader {

        width: 16px;

        height: 16px;

        border: 2px solid rgba(255, 255, 255, 0.3);

        border-radius: 50%;

        border-top-color: white;

        animation: spin 1s linear infinite;

      }

    }

  }

}



.modal-fade-enter-active,

.modal-fade-leave-active {

  transition: opacity 0.3s ease;

}



.modal-fade-enter-from,

.modal-fade-leave-to {

  opacity: 0;

}



@keyframes spin {

  to { transform: rotate(360deg); }

}





.device-list {

  display: flex;

  flex-direction: column;

  gap: 12px;



  .device-item {

    display: flex;

    align-items: center;

    padding: 12px;

    background-color: rgba(var(--theme-color-rgb), 0.05);

    border-radius: 8px;

    transition: all 0.3s ease;



    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.1);

    }

    .device-icon {

      display: flex;

      align-items: center;

      justify-content: center;

      width: 40px;

      height: 40px;

      border-radius: 50%;

      background-color: rgba(var(--theme-color-rgb), 0.15);

      color: var(--theme-color);

      margin-right: 12px;

    }



    .device-info {

      flex: 1;



      .device-name {

        font-size: 15px;

        font-weight: 500;

        color: var(--text-color);

        margin-bottom: 4px;

      }



      .device-meta {

        display: flex;

        flex-wrap: wrap;

        gap: 8px;

        font-size: 13px;

        color: var(--text-muted);



        .device-ip {

          display: flex;

          align-items: center;

        }



        .device-time {

          display: flex;

          align-items: center;



          &:before {

            content: '•';

            margin-right: 8px;

          }

        }

      }

    }

  }

}





.device-loading {

  .session-skeleton {

    display: flex;

    align-items: center;

    padding: 12px;

    margin-bottom: 12px;

    background-color: rgba(var(--border-color-rgb), 0.1);

    border-radius: 8px;



    .session-skeleton-icon {

      width: 40px;

      height: 40px;

      border-radius: 50%;

      margin-right: 12px;

    }



    .session-skeleton-content {

      flex: 1;



      .session-skeleton-title {

        height: 16px;

        width: 120px;

        border-radius: 4px;

        margin-bottom: 8px;

      }



      .session-skeleton-info {

        height: 12px;

        width: 160px;

        border-radius: 4px;

      }

    }

  }

}





.device-error,

.device-empty {

  display: flex;

  flex-direction: column;

  align-items: center;

  justify-content: center;

  padding: 20px;

  text-align: center;



  p {

    margin: 12px 0;

    color: var(--text-muted);

  }



  .empty-icon {

    color: var(--text-muted);

    opacity: 0.7;

  }



  .refresh-btn {

    padding: 8px 16px;

    background-color: rgba(var(--theme-color-rgb), 0.1);

    color: var(--theme-color);

    border: 1px solid rgba(var(--theme-color-rgb), 0.2);

    border-radius: 8px;

    font-size: 14px;

    cursor: pointer;

    transition: all 0.3s ease;



    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.2);

    }

  }

}





.telegram-error {

  display: flex;

  flex-direction: column;

  align-items: center;

  justify-content: center;

  padding: 20px;

  text-align: center;



  p {

    margin: 12px 0;

    color: var(--text-muted);

  }



  .refresh-btn {

    padding: 8px 16px;

    background-color: rgba(var(--theme-color-rgb), 0.1);

    color: var(--theme-color);

    border: 1px solid rgba(var(--theme-color-rgb), 0.2);

    border-radius: 8px;

    font-size: 14px;

    cursor: pointer;

    transition: all 0.3s ease;



    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.2);

    }

  }

}





.tgbot-modal {

  max-width: 400px;

}



.step-container {

  display: flex;

  flex-direction: column;

  gap: 20px;

  width: 100%;

}



.step-item {

  display: flex;

  flex-direction: column;

  gap: 8px;

}



.step-number {

  font-size: 16px;

  font-weight: 600;

  color: var(--theme-color);

  margin-bottom: 4px;

}



.step-content {

  p {

    margin: 0 0 8px;

    color: var(--text-color);

    font-size: 14px;

    line-height: 1.5;

  }



  .tg-link {

    color: var(--theme-color);

    text-decoration: none;

    font-weight: 500;

  }

}



.command-container {

  display: flex;

  align-items: center;

  background-color: var(--bg-secondary);

  border: 1px solid var(--border-color);

  border-radius: 8px;

  padding: 10px 12px;

  position: relative;

  margin-top: 8px;



  .command-text {

    flex: 1;

    margin: 0;

    padding: 0;

    font-family: monospace;

    font-size: 14px;

    color: var(--text-color);

    white-space: pre-wrap;

    word-break: break-all;

    overflow-wrap: break-word;

    background: none;

  }



  .copy-command-btn {

    background: none;

    border: none;

    padding: 6px;

    margin-left: 8px;

    border-radius: 4px;

    color: var(--text-muted);

    cursor: pointer;

    display: flex;

    align-items: center;

    justify-content: center;

    transition: all 0.2s ease;

    flex-shrink: 0;



    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.1);

      color: var(--theme-color);

    }

  }

}



.telegram-actions {

  display: flex;

  flex-direction: column;

  gap: 12px;

  width: 100%;

}



.telegram-btn {

  display: flex;

  align-items: center;

  gap: 10px;

  background-color: var(--bg-secondary);

  border: 1px solid var(--border-color);

  color: var(--theme-color);

  border-radius: 8px;

  padding: 12px 16px;

  font-size: 14px;

  font-weight: 500;

  cursor: pointer;

  transition: all 0.3s ease;



  &:hover {

    background-color: rgba(var(--theme-color-rgb), 0.05);

  }



  .telegram-icon {

    color: var(--theme-color);

  }

}

</style>

