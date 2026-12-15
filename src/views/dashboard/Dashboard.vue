<template>
  <div class="dashboard-container">
    <div class="dashboard-inner">
      <div v-if="Object.values(errors).some(Boolean)" class="dashboard-load-error" role="alert">
        <p v-for="(message, block) in errors" :key="block" v-show="message">{{ message }}</p>
        <button class="btn btn-secondary" @click="retryFailed">{{ $t('common.retry') }}</button>
      </div>
      <AppCard v-if="false" class="dashboard-card welcome-card" hoverable no-padding>
        <div class="card-header">
          <h2 class="card-title">{{ $t('dashboard.welcome') }}</h2>
        </div>
        <div class="card-body">
          <p class="">{{ $t('dashboard.welcomeDesc') }}</p>
          <p v-if="userStats.userEmail && DASHBOARD_CONFIG.showUserEmail" class="user-email">
            <IconMail :size="16"/>
            <span>{{ userStats.userEmail }}</span>
          </p>
        </div>
      </AppCard>

      <AppCard class="dashboard-card notice-card"
           v-if="loading.notices || notices?.data?.length > 0" hoverable no-padding>
        <div class="card-header">
          <h2 class="card-title" tabindex="-1">{{ $t('dashboard.siteAnnouncement') }}</h2>
          <div v-if="notices?.data?.length" class="notice-counter">
            {{ $t('common.noticeCount', {current: currentNoticeIndex + 1, total: notices.data.length}) }}
          </div>
        </div>
        <div v-if="loading.notices" class="card-body skeleton-loading">
          <div class="notice-item content-skeleton" aria-hidden="true">
            <div class="notice-title content-skeleton-block" style="width: 58%; height: 1lh"></div>
            <div class="notice-preview content-skeleton-block"></div>
            <div class="notice-footer">
              <div class="notice-date content-skeleton-block" style="width: 6rem; height: 1lh"></div>
              <div class="notice-nav">
                <div v-for="i in 3" :key="i" class="btn-notice content-skeleton-block"></div>
              </div>
            </div>
          </div>
        </div>
        <div v-else-if="notices?.data?.length" class="card-body">
          <transition :name="noticeSlide" mode="out-in">
            <div class="notice-item" v-if="notices.data[currentNoticeIndex]" :key="currentNoticeIndex">
              <div class="notice-title">{{ notices.data[currentNoticeIndex].title }}</div>
              <p class="notice-preview">{{ noticePreview }}</p>
              <div class="notice-footer">
                <div class="notice-date">{{ formatDate(notices.data[currentNoticeIndex].created_at) }}</div>
                <div class="notice-nav">
                  <button
                      class="btn-notice"
                      @click="prevNotice"
                      :disabled="currentNoticeIndex <= 0">
                    <IconChevronLeft :size="16"/>
                    {{ $t('common.prevNotice') }}
                  </button>
                  <button
                      class="btn-notice"
                      @click="showNoticeModal">
                    <IconEye :size="16"/>
                    {{ $t('common.viewDetails') }}
                  </button>
                  <button
                      class="btn-notice"
                      @click="nextNotice"
                      :disabled="currentNoticeIndex >= notices.data.length - 1">
                    {{ $t('common.nextNotice') }}
                    <IconChevronRight :size="16"/>
                  </button>
                </div>
              </div>
            </div>
          </transition>
        </div>
      </AppCard>

      <!-- 公告弹窗 -->
      <transition name="fade" @after-leave="restoreNoticeFocus">
        <dialog v-if="showNoticeDetails" class="notice-modal-overlay" aria-labelledby="dashboard-notice-title"
                style="overflow: hidden; overscroll-behavior: contain; margin: 0; border: 0; max-width: none; max-height: none"
                @vue:mounted="({ el }) => el.showModal()" @vue:before-unmount="({ el }) => el.close()"
                @cancel.prevent="closeNoticeModal" @keydown="keepNoticeFocus" @click="closeNoticeModal">
          <transition name="popup-slide">
            <div v-if="showNoticeDetails" class="notice-modal" @click.stop>
              <div class="notice-modal-header">
                <h2 id="dashboard-notice-title" class="popup-title">{{ notices.data[currentNoticeIndex].title }}</h2>
                <button class="popup-close-btn" autofocus :aria-label="$t('common.close')" @click="closeNoticeModal">
                  <IconX :size="20"/>
                </button>
              </div>
              <div class="notice-modal-content" :key="currentNoticeIndex">
                <div v-html="processedNoticeContent" class="notice-content"></div>
              </div>
              <div v-if="notices.data.length > 1" class="notice-modal-footer">
                <button class="popup-action-btn adaptive-btn" @click="prevNotice"
                        :disabled="currentNoticeIndex <= 0">
                  <IconChevronLeft :size="16"/>
                  {{ $t('common.prevNotice') }}
                </button>
                <button class="popup-action-btn adaptive-btn" @click="nextNotice"
                        :disabled="currentNoticeIndex >= notices.data.length - 1">
                  {{ $t('common.nextNotice') }}
                  <IconChevronRight :size="16"/>
                </button>
              </div>
            </div>
          </transition>
        </dialog>
      </transition>

      <!-- 待处理事项提示 -->
      <AppCard v-if="hasPendingItems" class="dashboard-card pending-items-card"
           hoverable no-padding>
        <div class="card-header">
          <h2 class="card-title">{{ $t('dashboard.pendingItems') }}</h2>
        </div>
        <div class="card-body">
          <div class="pending-items-list">
            <div v-if="userStats.pendingOrders > 0" class="pending-item" @click="router.push('/orders')">
              <div class="pending-icon">
                <IconShoppingCart :size="20"/>
              </div>
              <div class="pending-info">
                <span class="">{{ $t('dashboard.pendingOrders') }} ({{ userStats.pendingOrders }})</span>
              </div>
              <div class="pending-action">
                <IconChevronRight :size="16"/>
              </div>
            </div>

            <div v-if="userStats.pendingTickets > 0" class="pending-item" @click="goToSupport">
              <div class="pending-icon">
                <IconHeadset :size="20"/>
              </div>
              <div class="pending-info">
                <span class="">{{ $t('dashboard.pendingTickets') }} ({{ userStats.pendingTickets }})</span>
              </div>
              <div class="pending-action">
                <IconChevronRight :size="16"/>
              </div>
            </div>
          </div>
        </div>
      </AppCard>

      <div v-if="hasPlan && (overviewLoading || (loadedReads.userInfo && loadedReads.subscribe))"
           class="plan-overview" :aria-busy="overviewLoading">
        <AppCard class="dashboard-card subscription-card" no-padding>
          <div v-if="overviewLoading" class="skeleton-card content-skeleton" aria-hidden="true">
            <div class="plan-heading">
              <div class="content-skeleton-block" style="width: 11rem; height: 50px"></div>
              <div class="subscription-actions">
                <div class="content-skeleton-block"></div>
              </div>
            </div>
            <div class="traffic-summary content-skeleton-block"></div>
          </div>
          <template v-else>
            <div class="plan-heading">
              <div class="plan-identity">
                <span class="plan-symbol"><IconPackage :size="25"/></span>
                <div>
                  <h2>{{ userPlan.name || $t('dashboard.noSubscription') }}</h2>
                  <div class="plan-validity" :class="{ warning: isExpiringSoon, depleted: isExpired }">
                    <template v-if="userPlan.isExpireDatePermanent">{{ $t('dashboard.permanent') }}</template>
                    <template v-else-if="userPlan.expireDate">
                      <span>{{ $t(isExpired ? 'dashboard.expiredOn' : 'dashboard.expiresOn', { date: userPlan.expireDate }) }}</span>
                      <span v-if="!isExpired">{{ $t('dashboard.daysLeft', { count: Number(userStats.remainingDays) }) }}</span>
                    </template>
                  </div>
                </div>
              </div>
              <div v-if="showRenewPlanButton || showResetTrafficButton" class="subscription-actions">
                <button
                    v-if="showRenewPlanButton"
                    class="btn-outline renew-plan-btn"
                    :class="{
                    'renew-warning': isExpiringSoon && !isExpired,
                    'renew-danger': isExpired
                  }"
                    @click="renewPlan"
                >
                  <IconShoppingCart :size="16" class="btn-icon"/>
                  <span class="">{{ $t('dashboard.renewPlan') }}</span>
                </button>
                <!-- 重置流量按钮 - 根据配置和流量状态显示 -->
                <button
                    v-if="showResetTrafficButton"
                    class="btn-outline reset-traffic-btn"
                    :class="{
                    'reset-warning': isLowTraffic && !isTrafficDepleted,
                    'reset-danger': isTrafficDepleted
                  }"
                    @click="openResetTrafficModal"
                >
                  <IconRefresh :size="16" class="btn-icon"/>
                  <span class="">{{ $t('dashboard.resetTraffic') }}</span>

                </button>
                <button class="btn-outline" v-if="allowNewPeriod==='1'&&showResetTrafficButton" @click="showPopup=true">
                  <IconCalendarPlus :size="16" class="btn-icon"/>
                  <span>{{ $t('dashboard.activateDataCycleInAdvance') }}</span>
                </button>
              </div>
            </div>
            <div class="traffic-summary" :class="{ warning: isLowTraffic, depleted: isTrafficDepleted }">
              <div class="traffic-caption">
                <span>{{ $t('dashboard.remainingTraffic') }}</span>
                <span v-if="userPlan.resetDay" class="traffic-reset">
                  <IconRefresh :size="14"/>{{ $t('dashboard.resetsIn', { count: Number(userPlan.resetDay) }) }}
                </span>
              </div>
              <div class="traffic-amount">
                <strong>{{ userStats.remainingTraffic || '—' }}</strong>
                <span v-if="userPlan.totalTraffic">/ {{ userPlan.totalTraffic }}</span>
              </div>
              <div class="traffic-track" role="meter" :aria-label="$t('dashboard.remainingTraffic')"
                   aria-valuemin="0" aria-valuemax="100" :aria-valuenow="trafficPercentage">
                <div :style="{ width: trafficPercentage + '%' }"></div>
              </div>
            </div>
          </template>
        </AppCard>
        <AppCard class="dashboard-card account-summary" no-padding>
          <template v-if="overviewLoading">
            <div class="content-skeleton-block" style="width: 65%; height: 34px" aria-hidden="true"></div>
            <div class="content-skeleton-block" style="height: 56px" aria-hidden="true"></div>
            <div class="account-shortcuts content-skeleton-block" aria-hidden="true"></div>
          </template>
          <template v-else>
            <router-link class="account-identity" to="/profile">
              <span class="account-initial" aria-hidden="true"><component v-if="avatarIcon" :is="avatarIcon" :size="20"/><template v-else>{{ accountName.charAt(0).toUpperCase() }}</template></span>
              <strong :title="accountName">{{ accountName }}</strong>
              <IconChevronRight :size="16"/>
            </router-link>
            <div class="account-metrics">
              <component :is="isXiaoPanel ? 'button' : 'div'" class="account-balance" @click="isXiaoPanel && navigateToDeposit()">
                <span><IconWallet :size="16"/>{{ $t('dashboard.accountBalance') }}<IconChevronRight v-if="isXiaoPanel" :size="14"/></span>
                <strong>{{ userStats.accountBalance }}</strong>
              </component>
              <div v-if="DASHBOARD_CONFIG.showOnlineDevicesLimit" class="online-devices">
                <span><IconDevices :size="16"/>{{ $t('dashboard.deviceLimit') }}</span>
                <strong>{{ userPlan.onlineCount ?? '—' }}<small v-if="userPlan.deviceLimit !== undefined"> / {{ userPlan.deviceLimit || '∞' }}</small></strong>
              </div>
            </div>
            <div class="account-shortcuts">
              <button type="button" @click="openDocumentation"><IconFileText :size="17"/>{{ $t('menu.docs') }}</button>
              <button type="button" @click="goToSupport"><IconHeadset :size="17"/>{{ $t('menu.tickets') }}</button>
            </div>
          </template>
        </AppCard>
      </div>
      <AppCard v-if="hasPlan && showImportSubscription && (overviewLoading || canImport)" id="subscription-import"
               class="dashboard-card import-card" no-padding>
        <div v-if="overviewLoading" class="import-skeleton content-skeleton" aria-hidden="true">
          <div class="content-skeleton-block"></div><div class="content-skeleton-block"></div>
        </div>
        <template v-else>
          <div class="import-source">
            <div class="import-heading">
              <h2><IconShare :size="19"/>{{ $t('dashboard.importSubscription') }}</h2>
              <small v-if="currentProbe != null" class="subscription-link-status" aria-live="polite"
                     :class="probeClass(currentProbe)" :title="probeLabel(currentProbe)">
                <IconAlertTriangle v-if="currentProbe === 'probeFailed'" :size="14"/>
                <span>{{ currentProbe === 'probeFailed' && subscriptionEntries.length > 1 ? $t('dashboard.probeSwitchHint') : probeLabel(currentProbe) }}</span>
              </small>
            </div>
            <div class="subscription-link-display">
              <span class="subscription-link-value">{{ revealSubscription ? selectedSubscriptionUrl : '••••••••••••' }}</span>
              <button type="button" class="link-visibility" :aria-label="$t(revealSubscription ? 'dashboard.hideLink' : 'dashboard.showLink')"
                      :aria-pressed="revealSubscription" @click="revealSubscription = !revealSubscription">
                <IconEyeOff v-if="revealSubscription" :size="17"/><IconEye v-else :size="17"/>
              </button>
            </div>
            <div class="import-actions">
              <button type="button" class="subscription-link-button copy-action" :aria-label="$t(subscriptionCopyLabel)"
                      @click="copySubscriptionUrl(selectedSubscriptionUrl)">
                <IconCopy :size="16"/>{{ $t(subscriptionCopyLabel === 'dashboard.copiedSubscription' ? subscriptionCopyLabel : 'dashboard.copyLink') }}
              </button>
              <button ref="qrTrigger" type="button" class="subscription-link-button qrcode-action" aria-haspopup="dialog"
                      :aria-label="$t('dashboard.scanQRCode')" @click="showQrCode = true">
                <IconQrcode :size="17"/>{{ $t('dashboard.qrCode') }}
              </button>
              <button v-if="subscriptionEntries.length > 1" type="button" ref="domainTrigger" class="subscription-link-button"
                      aria-haspopup="dialog" @click="showBackupSubscriptions = true">
                <IconRefresh :size="16"/>{{ $t('dashboard.changeSubscriptionDomain') }}
              </button>
            </div>
          </div>
          <div class="import-clients">
            <div class="platform-selector" role="group" :aria-label="$t('site.selectPlatform')" :style="{ '--selected': importIndex }">
              <button v-for="(platform, index) in clientGuidePlatforms" :key="platform.id" type="button" class="platform-button"
                      :aria-pressed="importIndex === index" @click="selectImportPlatform(index)">
                <component :is="platform.icon" :size="platform.iconSize"/>{{ $t(platform.label) }}
              </button>
            </div>
            <div class="import-panels" :class="{ backwards: importBackwards }">
              <Transition name="client-slide" @before-leave="el => el.inert = true">
                <div :key="importIndex" class="platform-options">
                  <button v-for="client in importClients" :key="client.name" type="button" class="platform-option"
                          :aria-label="$t('dashboard.importSubscription') + ' · ' + client.name" @click="importToClient(client.importId)">
                    <img :src="client.icon" alt=""/><span>{{ client.name }}</span>
                  </button>
                  <span v-if="!importClients.length" class="no-clients-message">{{ $t('dashboard.noClientsAvailable') }}</span>
                </div>
              </Transition>
            </div>
          </div>
        </template>
      </AppCard>

      <transition name="fade">
        <div v-if="showBackupSubscriptions" class="qrcode-modal-overlay" @click="showBackupSubscriptions = false">
          <section class="qrcode-modal" role="dialog" aria-modal="true" aria-labelledby="backup-subscriptions-title"
                   @click.stop @keydown.esc.stop="showBackupSubscriptions = false">
            <div class="qrcode-header">
              <h3 id="backup-subscriptions-title">{{ $t('dashboard.backupSubscriptions') }}</h3>
              <button ref="backupCloseButton" class="close-btn" type="button" :aria-label="$t('common.close')" @click="showBackupSubscriptions = false">
                <span class="close-icon"></span>
              </button>
            </div>
            <div class="backup-subscriptions">
              <button v-for="entry in subscriptionEntries" :key="entry.host" type="button"
                      class="backup-subscription-row subscription-link-button"
                      :aria-current="entry.url === selectedSubscriptionUrl ? 'true' : undefined"
                      @click="chooseSubscription(entry.host)">
                <strong>{{ entry.host }}</strong>
                <small aria-live="polite" :class="probeClass(subscriptionStatus[entry.host])">
                  {{ probeLabel(subscriptionStatus[entry.host]) }}
                </small>
              </button>
            </div>
          </section>
        </div>
      </transition>

      <!-- QR码模态窗口 -->
      <transition name="fade">
        <div v-if="showQrCode" class="qrcode-modal-overlay" @click="showQrCode = false">
          <div class="qrcode-modal" role="dialog" aria-modal="true" aria-labelledby="subscription-qr-title"
               @click.stop @keydown.esc.stop="showQrCode = false">
            <div class="qrcode-header">
              <h3 id="subscription-qr-title">{{ $t('dashboard.scanQRCode') }}</h3>
              <button ref="qrCloseButton" class="close-btn" type="button" :aria-label="$t('common.close')" @click="showQrCode = false">
                <span class="close-icon"></span>
              </button>
            </div>
            <div class="qrcode-content">
              <div v-if="qrCodeLoading" class="qrcode-loading">
                <div class="loading-spinner"></div>
                <p>{{ $t('common.loadingQRCode') }}</p>
              </div>
              <img v-else-if="qrCodeUrl" :src="qrCodeUrl" alt="QR Code"/>
            </div>
          </div>
        </div>
      </transition>

      <AppCard v-if="!hasPlan && loadedReads.userInfo && !errors.userInfo"
           class="dashboard-card stats-card no-plan-card" variant="stats" hoverable no-padding>
        <div class="no-plan-content">
          <div class="no-plan-icon">
            <IconShoppingCart :size="45" class="icon-cart"/>
          </div>
          <div class="no-plan-message">
            <div class="no-plan-title">{{ $t('dashboard.noPlanPrompt') }}</div>
            <div class="no-plan-actions">
              <button class="action-button primary" @click="goToShop">
                <IconShoppingBag :size="18" class="btn-icon"/>
                <span>{{ $t('dashboard.purchasePlan') }}</span>
              </button>
              <button class="action-button secondary" @click="goToSupport">
                <IconHeadset :size="18" class="btn-icon"/>
                <span>{{ $t('dashboard.ticketSupport') }}</span>
              </button>
            </div>
          </div>
        </div>
      </AppCard>
      <!-- 官方客户端下载区域（已隐藏） -->
      <AppCard class="dashboard-card download-card"
           v-if="false" hoverable no-padding>
        <div class="card-header">
          <h2 class="card-title">{{ $t('dashboard.officialClients') }}</h2>
        </div>
        <div class="card-body">
          <div class="download-options">
            <div class="download-option" v-if="clientConfig.showIOS" @click="downloadClient('ios')">
              <div class="option-icon ios">
                <IconBrandApple :size="32"/>
              </div>
              <div class="option-name">iOS</div>
            </div>

            <div class="download-option" v-if="clientConfig.showAndroid" @click="downloadClient('android')">
              <div class="option-icon android">
                <IconBrandAndroid :size="32"/>
              </div>
              <div class="option-name">Android</div>
            </div>

            <div class="download-option" v-if="clientConfig.showMacOS" @click="downloadClient('macos')">
              <div class="option-icon macos">
                <IconBrandFinder :size="32"/>
              </div>
              <div class="option-name">MacOS</div>
            </div>

            <div class="download-option" v-if="clientConfig.showWindows" @click="downloadClient('windows')">
              <div class="option-icon windows">
                <IconBrandWindows :size="32"/>
              </div>
              <div class="option-name">Windows</div>
            </div>

            <div class="download-option" v-if="clientConfig.showLinux" @click="downloadClient('linux')">
              <div class="option-icon linux">
                <IconBrandDebian :size="32"/>
              </div>
              <div class="option-name">Linux</div>
            </div>

            <div class="download-option" v-if="clientConfig.showOpenWrt" @click="downloadClient('openwrt')">
              <div class="option-icon openwrt">
                <IconRouter :size="32"/>
              </div>
              <div class="option-name">OpenWrt</div>
            </div>
          </div>
        </div>
      </AppCard>

      <div class="dashboard-tools">
        <section class="dashboard-card ip-check-card">
          <header class="tool-header">
            <h2><IconCrosshair :size="19"/>{{ $t('site.exitTitle') }}</h2>
            <a class="ip-check-action" href="https://ip.net.coffee/ip/" target="_blank" rel="noopener noreferrer">
              {{ $t('site.viewScore') }}<IconChevronRight :size="15"/>
            </a>
          </header>
          <div class="ip-card-display" :aria-busy="ipCardState === 'loading'">
            <svg class="exit-globe" viewBox="0 0 160 160" aria-hidden="true" fill="none" stroke="currentColor">
              <g transform="rotate(-24 80 80)">
                <circle cx="80" cy="80" r="66"/>
                <ellipse cx="80" cy="80" rx="41" ry="66"/>
                <ellipse cx="80" cy="80" rx="15" ry="66"/>
                <path d="M14 80h132M22 48q58 14 116 0M22 112q58-14 116 0"/>
                <ellipse cx="80" cy="80" rx="83" ry="23" transform="rotate(-12 80 80)"/>
                <circle cx="39" cy="80" r="3.5" fill="currentColor"/>
                <circle cx="118" cy="52" r="3.5" fill="currentColor"/>
              </g>
            </svg>
            <button v-if="ipCardState === 'error'" class="ip-retry" type="button" @click="ipCardState = 'loading'">
              <IconRefresh :size="16"/>{{ $t('common.retry') }}
            </button>
            <img v-else class="ip-card-image" :class="{ ready: ipCardState === 'ready' }"
                 src="https://card.net.coffee/v1/card.svg?style=minimal&amp;sticker=none&amp;w=720"
                 :alt="$t('site.exitAlt')" loading="lazy" referrerpolicy="no-referrer"
                 @load="ipCardState = 'ready'" @error="ipCardState = 'error'"/>
          </div>
        </section>

        <section class="dashboard-card client-guide-section">
          <header class="tool-header">
            <h2><IconDeviceDesktop :size="19"/>{{ $t('site.download') }}</h2>
          </header>
          <div class="client-guide-tabs platform-selector" :aria-label="$t('site.selectPlatform')" role="group"
               :style="{ '--selected': clientGuideIndex }">
            <button v-for="(platform, index) in clientGuidePlatforms" :key="platform.id" class="client-guide-tab platform-button"
                    type="button" :aria-pressed="activeClientGuidePlatform === platform.id"
                    @click="selectClientPlatform(index)">
              <component :is="platform.icon" :size="platform.iconSize"/>
              {{ $t(platform.label) }}
            </button>
          </div>
          <div class="client-panels" :class="{ backwards: clientBackwards }">
            <Transition name="client-slide" @before-leave="el => el.inert = true">
              <div :key="activeClientGuidePlatform" class="client-download-list">
                <a v-for="client in activeClientGuideClients" :key="client.name" class="client-download-item"
                   :href="getClientDownloadUrl(client) || undefined" :aria-label="$t('site.download') + ' ' + client.name"
                   target="_blank" rel="noopener noreferrer">
                  <img :src="client.icon" alt="" class="client-guide-icon"/>
                  <span>{{ client.name }}</span>
                  <IconDownload :size="18" aria-hidden="true"/>
                </a>
              </div>
            </Transition>
          </div>
        </section>
      </div>
    </div>
    <!-- 弹窗组件 -->
    <CommonDialog
        :show-dialog="showPopup"
        :title="$t('invite.withdraw.tip')"
        :content="$t('dashboard.resetDataCycleNotice')"
        cancel-button-i18n-key="profile.cancel"
        confirm-button-i18n-key="profile.iKnow"
        @close="handlePopupClose"
        @confirm="handlePopupConfirm"
    />

  </div>

  <!-- 重置流量确认弹窗 -->
  <transition name="modal-fade">
    <div class="modal-overlay" v-if="showResetTrafficModal">
      <div class="modal-container">
        <div class="modal-card reset-traffic-modal">
          <div class="modal-header">
            <h3>{{ $t('dashboard.resetTrafficConfirm') }}</h3>
            <button class="close-button" @click="closeResetTrafficModal">×</button>
          </div>
          <div class="modal-body">
            <div class="warning-icon">
              <IconAlertTriangle :size="48"/>
            </div>
            <p v-if="resetOrderError" class="warning-text" role="alert">{{ resetOrderError }}</p>
            <p v-if="resetQuote" class="warning-text">{{ $t('dashboard.resetTrafficPrice', { price: resetQuote.currency_symbol + (resetQuote.reset_price / 100).toFixed(2) }) }}</p>
            <p v-if="resetQuote" class="note-text">{{ $t('dashboard.resetTrafficWarning') }}</p>
          </div>
          <div class="modal-footer">
            <button class="cancel-btn" @click="closeResetTrafficModal">
              {{ $t('common.cancel') }}
            </button>
            <button
                class="confirm-btn"
                :disabled="!resetQuote || isCreatingResetOrder"
                @click="createResetTrafficOrder"
            >
              <template v-if="isCreatingResetOrder">
                <span class="loading-container">
                  <div class="loader-small"></div>
                  <span>{{ $t('common.loading') }}</span>
                </span>
              </template>
              <template v-else>{{ $t('dashboard.createResetOrder') }}</template>
            </button>
          </div>
        </div>
      </div>


    </div>
  </transition>

</template>

<script>
import {
  computed,
  inject,
  nextTick,
  onActivated,
  onDeactivated,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  watch
} from 'vue';
import {useRouter} from 'vue-router';
import {useI18n} from 'vue-i18n';
import {CLIENT_CONFIG, DASHBOARD_CONFIG, isXiaoV2board, SITE_CONFIG} from '@/utils/baseConfig';
import {
  IconAlertTriangle,
  IconBox,
  IconBrandAndroid,
  IconBrandApple,
  IconBrandDebian,
  IconBrandFinder,
  IconBrandGithub,
  IconBrandWindows,
  IconCat,
  IconChevronLeft,
  IconChevronRight,
  IconCoins,
  IconCopy,
  IconCrosshair,
  IconDevices, IconDeviceDesktop,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconHelpCircle,
  IconMail,
  IconHeadset,
  IconMoon,
  IconPackage,
  IconQrcode,
  IconRefresh,
  IconRocket,
  IconRouter,
  IconSend,
  IconShare,
  IconShoppingBag,
  IconShoppingCart,
  IconUserPlus,
  IconWallet,
  IconWaveSawTool,
  IconWaveSine,
  IconX,
  IconCalendarPlus
} from '@tabler/icons-vue';
import CommonDialog from '@/components/popup/CommonDialog.vue';
import AppCard from '@/components/common/AppCard.vue';
import {getNotices, getSubscribe, getUserConfig, getUserInfo, getUserStats, setNextPeriod} from '@/api/dashboard';
import {useToast} from '@/composables/useToast';
import {fetchPlanById, submitOrder} from '@/api/shop';
import {fetchOrderList} from '@/api/orderlist';
import MarkdownIt from 'markdown-it';
import shadowrocketIconImg from '@/assets/images/client-img-ios/shadowrocket.png';
import surgeIconImg from '@/assets/images/client-img-ios/Surge.png';
import stashIconImg from '@/assets/images/client-img-ios/stash.png';
import quantumultIconImg from '@/assets/images/client-img-ios/quantumultx.png';
import singboxIconImg from '@/assets/images/client-img-ios/singbox.png';
import loonIconImg from '@/assets/images/client-img-ios/loon.png';
import v2rayNGIconImg from '@/assets/images/client-img-android/v2rayng.png';
import clashAndroidIconImg from '@/assets/images/client-img-android/clash.png';
import surfboardIconImg from '@/assets/images/client-img-android/surfboard.png';
import clashMetaAndroidIconImg from '@/assets/images/client-img-android/clashmeta.png';
import nekoboxIconImg from '@/assets/images/client-img-android/nekobox.png';
import singboxAndroidIconImg from '@/assets/images/client-img-android/singbox.png';
import hiddifyAndroidIconImg from '@/assets/images/client-img-android/hiddify.png';
import flclashIconImg from '@/assets/images/client-img-windows/flclash.png';
import clashvergeIconImg from '@/assets/images/client-img-windows/clashverge.png';
import clashWindowsIconImg from '@/assets/images/client-img-windows/clash.png';
import nekorayIconImg from '@/assets/images/client-img-windows/nekoray.png';
import singboxWindowsIconImg from '@/assets/images/client-img-windows/singbox.png';
import hiddifyWindowsIconImg from '@/assets/images/client-img-windows/hiddify.png';
import clashXIconImg from '@/assets/images/client-img-macos/clashx.png';
import clashMetaXIconImg from '@/assets/images/client-img-macos/clashmetax.png';
import surgeMacIconImg from '@/assets/images/client-img-macos/Surge.png';
import stashMacIconImg from '@/assets/images/client-img-macos/stash.png';
import quantumultXMacIconImg from '@/assets/images/client-img-macos/quantumultx.png';
import singboxMacIconImg from '@/assets/images/client-img-macos/singbox.png';
import hiddifyMacIconImg from '@/assets/images/client-img-macos/hiddify.png';

import {cleanupResources, createTimer} from '@/utils/componentLifecycle';
import {
  calculateTrafficPercentage,
  formatTrafficSize,
  isTrafficBelowThreshold,
  isTrafficEmpty
} from './composables/dashboardMetrics';

const md = new MarkdownIt({
  html: true,
  breaks: true,
  linkify: true,
  typographer: true,
});

md.renderer.rules.link_open = function (tokens, idx, options, env, self) {
  const token = tokens[idx];
  const hrefIndex = token.attrIndex('href');
  let href = '';

  if (hrefIndex >= 0) {
    href = token.attrs[hrefIndex][1];
  }

  if (href.includes('#eztheme-btn') || href.includes('class=eztheme-btn') || href.includes('?eztheme-btn')) {
    token.attrs[hrefIndex][1] = href
        .replace('#eztheme-btn', '')
        .replace('class=eztheme-btn', '')
        .replace('?eztheme-btn', '');

    const classIndex = token.attrIndex('class');
    if (classIndex < 0) {
      token.attrPush(['class', 'eztheme-btn']);
    } else {
      const classes = token.attrs[classIndex][1];
      if (!classes.includes('eztheme-btn')) {
        token.attrs[classIndex][1] = classes + ' eztheme-btn';
      }
    }
  }

  return self.renderToken(tokens, idx, options);
};

export default {
  name: 'UserDashboard',
  components: {
    IconBox,
    IconSend,
    IconUserPlus,
    IconShoppingCart,
    IconFileText,
    IconWallet,
    IconBrandApple,
    IconBrandAndroid,
    IconBrandWindows,
    IconBrandDebian,
    IconRouter,
    IconBrandFinder,
    IconChevronRight,
    IconShare,
    IconHeadset,
    IconMail,
    IconChevronLeft,
    IconCopy,
    IconQrcode,
    IconRocket,
    IconWaveSine,
    IconDevices, IconDeviceDesktop,
    IconCrosshair,
    IconPackage,
    IconMoon,
    IconWaveSawTool,
    IconBrandGithub,
    IconCat,
    IconEyeOff,
    IconShoppingBag,
    IconHelpCircle,
    IconCoins,
    IconDownload,
    IconEye,
    IconRefresh,
    IconAlertTriangle,
    IconX,
    IconCalendarPlus,
    AppCard,
    CommonDialog
  },
  setup() {
    const {t, locale} = useI18n();
    const router = useRouter();
    const clientConfig = reactive(CLIENT_CONFIG);
    const notices = ref([]);
    const autoRotateNotices = ref(true);
    const subscriptionUrls = ref([]);
    const userPlan = ref({
      deviceLimit: undefined,
      onlineCount: null,
      resetDay: null
    });
    const qrCodeLoading = ref(true);
    const showImportSubscription = ref(DASHBOARD_CONFIG.showImportSubscription)

    const languageChangedSignal = inject('languageChangedSignal', ref(0));

    const shadowrocketIcon = shadowrocketIconImg;
    const surgeIcon = surgeIconImg;
    const stashIcon = stashIconImg;
    const quantumultIcon = quantumultIconImg;
    const singboxIcon = singboxIconImg;
    const loonIcon = loonIconImg;

    const v2rayNGIcon = v2rayNGIconImg;
    const clashAndroidIcon = clashAndroidIconImg;
    const surfboardIcon = surfboardIconImg;
    const clashMetaAndroidIcon = clashMetaAndroidIconImg;
    const nekoboxIcon = nekoboxIconImg;
    const singboxAndroidIcon = singboxAndroidIconImg;
    const hiddifyAndroidIcon = hiddifyAndroidIconImg;

    const flclashIcon = flclashIconImg;
    const clashvergeIcon = clashvergeIconImg;
    const clashWindowsIcon = clashWindowsIconImg;
    const nekorayIcon = nekorayIconImg;
    const singboxWindowsIcon = singboxWindowsIconImg;
    const hiddifyWindowsIcon = hiddifyWindowsIconImg;

    const clashXIcon = clashXIconImg;
    const clashMetaXIcon = clashMetaXIconImg;
    const surgeMacIcon = surgeMacIconImg;
    const stashMacIcon = stashMacIconImg;
    const quantumultXMacIcon = quantumultXMacIconImg;
    const singboxMacIcon = singboxMacIconImg;
    const hiddifyMacIcon = hiddifyMacIconImg;

    const userStats = reactive({
      remainingTraffic: '',
      remainingDays: '',
      accountBalance: '0.00',
      pendingOrders: 0,
      pendingTickets: 0,
      userEmail: '',
      isRemainingDaysPermanent: false
    });
    const userBalance = ref('0.00');
    const currencySymbol = ref('$');
    const hasPlan = ref(true);
    const currentNoticeIndex = ref(0);
    const noticeSlide = ref('notice-next');
    const showNoticeDetails = ref(false);
    const revealSubscription = ref(false);
    const showQrCode = ref(false);
    const showBackupSubscriptions = ref(false);
    const backupCloseButton = ref(null);
    const subscriptionStatus = ref({});
    const copiedSubscriptionUrl = ref('');
    const {showToast} = useToast();
    const qrCodeUrl = ref('');

    //提前开启下月
    const allowNewPeriod = ref('')

    const ipCardState = ref('loading');

    const clientGuidePlatforms = [
      {id: 'android', label: 'site.android', icon: 'IconBrandAndroid', iconSize: 19},
      {id: 'ios', label: 'site.ios', icon: 'IconBrandApple', iconSize: 17},
      {id: 'windows', label: 'site.windows', icon: 'IconBrandWindows', iconSize: 18},
      {id: 'macos', label: 'site.macos', icon: 'IconBrandFinder', iconSize: 17}
    ];

    const initialPlatform = detectUserPlatform();
    const clientGuideIndex = ref(clientGuidePlatforms.findIndex(item => item.id === initialPlatform));
    const activeClientGuidePlatform = computed(() => clientGuidePlatforms[clientGuideIndex.value].id);
    const clientBackwards = ref(false);
    function selectClientPlatform(index) {
      if (index === clientGuideIndex.value) return;
      clientBackwards.value = index < clientGuideIndex.value;
      clientGuideIndex.value = index;
    }

    const clientGuideGroups = computed(() => ({
      ios: [
        {name: 'Shadowrocket', icon: shadowrocketIcon, platform: 'ios', linkKey: 'shadowrocket', importId: 'shadowrocket', visible: clientConfig.showShadowrocket}
      ],
      android: [
        {name: 'FlClash', icon: flclashIcon, platform: 'android', linkKey: 'flclashAndroid', importId: 'flclash', visible: clientConfig.showFlClashAndroid},
        {name: 'V2rayNG', icon: v2rayNGIcon, platform: 'android', linkKey: 'v2rayNG', importId: 'v2rayng', visible: clientConfig.showV2rayNG},
        {name: 'Clash Meta', icon: clashMetaAndroidIcon, platform: 'android', linkKey: 'clashMetaAndroid', importId: 'clash-meta-android', visible: clientConfig.showClashMetaAndroid},
        {name: 'Nekobox', icon: nekoboxIcon, platform: 'android', linkKey: 'nekobox', importId: 'nekobox', visible: clientConfig.showNekobox},
        {name: 'Singbox', icon: singboxAndroidIcon, platform: 'android', linkKey: 'singboxAndroid', importId: 'singbox-android', visible: clientConfig.showSingboxAndroid}
      ],
      windows: [
        {name: 'FlClash', icon: flclashIcon, platform: 'windows', linkKey: 'flclashWindows', importId: 'flclash', visible: clientConfig.showFlClashWindows},
        {name: 'ClashVerge', icon: clashvergeIcon, platform: 'windows', linkKey: 'clashVergeWindows', importId: 'clashverge', visible: clientConfig.showClashVergeWindows},
        {name: 'Nekoray', icon: nekorayIcon, platform: 'windows', linkKey: 'nekoray', importId: 'nekoray', visible: clientConfig.showNekoray},
        {name: 'Singbox', icon: singboxWindowsIcon, platform: 'windows', linkKey: 'singboxWindows', importId: 'singbox-windows', visible: clientConfig.showSingboxWindows}
      ],
      macos: [
        {name: 'FlClash', icon: flclashIcon, platform: 'macos', linkKey: 'flclashMac', importId: 'flclash', visible: clientConfig.showFlClashMac},
        {name: 'ClashVerge', icon: clashvergeIcon, platform: 'macos', linkKey: 'clashVergeMac', importId: 'clashverge', visible: clientConfig.showClashVergeMac},
        {name: 'Singbox', icon: singboxMacIcon, platform: 'macos', linkKey: 'singboxMac', importId: 'singbox-macos', visible: clientConfig.showSingboxMac}
      ]
    }));

    const importIndex = ref(clientGuideIndex.value);
    const importBackwards = ref(false);
    const importClients = computed(() => clientGuideGroups.value[clientGuidePlatforms[importIndex.value].id].filter(client => client.visible));
    function selectImportPlatform(index) {
      if (importIndex.value === index) return;
      importBackwards.value = index < importIndex.value;
      importIndex.value = index;
    }

    const activeClientGuideClients = computed(() => (clientGuideGroups.value[activeClientGuidePlatform.value] || []).filter(client => client.visible));

    function detectUserPlatform() {
      const userAgent = navigator.userAgent || navigator.vendor || window.opera;

      if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
        return 'ios';
      }

      if (/android/i.test(userAgent)) {
        return 'android';
      }

      if (/Mac/.test(userAgent)) {
        return 'macos';
      }

      return 'windows';
    }

    const loading = reactive({
      userInfo: true,
      userStats: true,
      notices: true,
      userPlan: true,
      subscribe: true
    });

    const errors = reactive({ userInfo: '', subscribe: '', notices: '', userStats: '', config: '' });
    const pendingReads = new Set();
    const loadedReads = reactive({ userInfo: false, subscribe: false, notices: false, userStats: false });
    const canImport = computed(() => !!(hasPlan.value && showImportSubscription.value && loadedReads.subscribe && loadedReads.userInfo && userPlan.value.subscribeUrl));
    const overviewLoading = computed(() => (loading.userInfo && !loadedReads.userInfo) || (loading.subscribe && !loadedReads.subscribe));
    const retryFailed = () => {
      if (errors.userInfo) fetchUserInfo();
      if (errors.subscribe) fetchSubscribe();
      if (errors.notices) fetchNotices();
      if (errors.userStats) fetchUserStats();
      if (errors.config) fetchUserConfig();
    };

    watch(() => locale.value, () => {
      if (userPlan.value.isExpireDatePermanent) {
        userPlan.value.expireDate = t('dashboard.permanent');
      }
    });

    const openDocumentation = () => {
      router.push('/docs');
    };

    const getClientDownloadUrl = (client) => {
      if (typeof client === 'string') {
        return clientConfig.clientLinks[client];
      }

      return clientConfig.clientLinks[client.linkKey] || clientConfig.clientLinks[client.platform];
    };

    const downloadClient = (client) => {
      const downloadUrl = getClientDownloadUrl(client);
      if (downloadUrl) {
        window.open(downloadUrl, '_blank');
      }
    };

    const goToShop = () => {
      router.push('/shop');
    };

    const userPlanId = ref(null);

    const showResetTrafficModal = ref(false);
    const isCreatingResetOrder = ref(false);
    const resetQuote = ref(null);
    const resetOrderError = ref('');

    const goToResetPayment = (tradeNo) => {
      closeResetTrafficModal();
      return router.push({path: '/payment', query: {trade_no: tradeNo}});
    };

    const resolvePendingResetOrder = async (planId) => {
      const {data} = await fetchOrderList();
      const openOrders = data.filter(order => [0, 1].includes(Number(order.status)));
      const pendingReset = openOrders.find(order => Number(order.status) === 0 &&
        order.period === 'reset_price' && Number(order.plan_id) === Number(planId) && order.trade_no);
      if (pendingReset) {
        await goToResetPayment(pendingReset.trade_no);
      } else if (openOrders.length) {
        closeResetTrafficModal();
        showToast(t('dashboard.resetOrderPending'), 'info');
        await router.push('/orders');
      }
      return openOrders.length > 0;
    };

    const loadResetQuote = async (planId) => {
      resetQuote.value = null;
      const {data} = await fetchPlanById(planId);
      if (!Number.isInteger(data?.reset_price) || data.reset_price < 0 ||
          !['USD', 'CNY'].includes(data.currency) || !data.currency_symbol) {
        resetOrderError.value = t('dashboard.resetPriceUnavailable');
        return;
      }
      resetQuote.value = data;
    };

    const openResetTrafficModal = async () => {
      if (isCreatingResetOrder.value || !userPlanId.value) return;
      isCreatingResetOrder.value = true;
      resetQuote.value = null;
      resetOrderError.value = '';
      showResetTrafficModal.value = true;
      try {
        const planId = userPlanId.value;
        if (!await resolvePendingResetOrder(planId)) await loadResetQuote(planId);
      } catch {
        resetOrderError.value = t('dashboard.resetPriceUnavailable');
      } finally {
        isCreatingResetOrder.value = false;
      }
    };
    const showPopup = ref(false);
    const popupConfig = reactive({

      title: t('invite.withdraw.tip'),

      content: t('dashboard.resetDataCycleNotice'),

      cooldownHours: 0,

      closeWaitSeconds: 0

    });
    const handlePopupClose = () => {

      showPopup.value = false;
      // console.log(showPopup.value,'111111111')
      // nextPeriod()

    };
    const handlePopupConfirm = async () => {
      try {
        const response = await setNextPeriod()
        console.log(response)
        if (response.data) {
          await fetchSubscribe(true)
          showToast(t('dashboard.nextPeriodSuccess'), 'success');
          showPopup.value = false;
        }
      } catch (error) {
        console.error('提前开启下月失败:', error);
        showToast(t('dashboard.nextPeriodError'), 'error');
      }

    }

    const closeResetTrafficModal = () => {
      showResetTrafficModal.value = false;
    };

    const createResetTrafficOrder = async () => {
      const quote = resetQuote.value;
      if (isCreatingResetOrder.value || !quote) return;
      isCreatingResetOrder.value = true;
      resetOrderError.value = '';
      try {
        const {data} = await submitOrder({
          plan_id: quote.id,
          period: 'reset_price',
          pricing_currency: quote.currency,
          quoted_amount: quote.reset_price
        });
        if (!data) throw new Error(t('common.error_occurred'));
        await goToResetPayment(data);
      } catch (error) {
        try {
          if (await resolvePendingResetOrder(quote.id)) return;
          if (error.response?.status === 409) {
            await loadResetQuote(quote.id);
            if (resetQuote.value) resetOrderError.value = t('dashboard.resetPriceChanged');
            return;
          }
        } catch {
          // Keep the original submission error if the follow-up request fails.
        }
        resetOrderError.value = error.response?.data?.message || t('common.error_occurred');
      } finally {
        isCreatingResetOrder.value = false;
      }
    };

    const fetchUserInfo = async (force = false) => {
      if (!localStorage.getItem('token')) {
        hasPlan.value = false;
        loading.userInfo = false;
        loadedReads.userInfo = true;
        return;
      }
      if (!force && loadedReads.userInfo && !errors.userInfo) return;

      if (pendingReads.has('userInfo')) return;
      pendingReads.add('userInfo');
      errors.userInfo = '';
      loading.userInfo = !loadedReads.userInfo;
      try {
        const response = await getUserInfo();
        if (response.data) {
          const info = response.data;

          userPlanId.value = info.plan_id;

          hasPlan.value = info.plan_id !== null && info.plan_id !== undefined;

          if (info.email) {
            userStats.userEmail = info.email;
          }
          if (info.balance !== undefined) {
            userBalance.value = info.balance;
            updateAccountBalanceDisplay();
          }
          if (info.expired_at) {
            userPlan.value.expireDate = formatDate(info.expired_at);
            userPlan.value.isExpireDatePermanent = false;

            const now = new Date();
            const expiredDate = new Date(info.expired_at * 1000);
            const diffTime = expiredDate - now;

            if (diffTime <= 0) {
              userStats.remainingDays = '0';
              userStats.isRemainingDaysPermanent = false;
            } else {
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              userStats.remainingDays = `${diffDays}`;
              userStats.isRemainingDaysPermanent = false;
            }
          } else {
            userPlan.value.expireDate = null;
            userPlan.value.isExpireDatePermanent = true;
            userStats.remainingDays = null;
            userStats.isRemainingDaysPermanent = true;
          }
        }
        loadedReads.userInfo = true;
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') errors.userInfo = error.response?.message || error.message || t('common.networkError');
        console.error('获取用户信息失败:', error);
      } finally {
        pendingReads.delete('userInfo');
        loading.userInfo = false;
      }
    };

    const isExpiringSoon = computed(() => {
      if (userStats.isRemainingDaysPermanent) return false;

      const days = parseInt(userStats.remainingDays, 10);
      return !isNaN(days) && days > 0 && days <= DASHBOARD_CONFIG.expiringThreshold;
    });

    const isExpired = computed(() => {
      if (userStats.isRemainingDaysPermanent) return false;

      const days = parseInt(userStats.remainingDays, 10);
      return !isNaN(days) && days <= 0;
    });

    const isLowTraffic = computed(() => {
      return isTrafficBelowThreshold(
          userStats.remainingTraffic,
          userPlan.value?.totalTraffic,
          DASHBOARD_CONFIG.lowTrafficThreshold
      ) && !isTrafficDepleted.value;
    });

    const isTrafficDepleted = computed(() => isTrafficEmpty(userStats.remainingTraffic));

    const showResetTrafficButton = computed(() => {
      if (!DASHBOARD_CONFIG.enableResetTraffic) return false;

      switch (DASHBOARD_CONFIG.resetTrafficDisplayMode) {
        case 'always':
          return true;
        case 'low':
          return isLowTraffic.value || isTrafficDepleted.value;
        case 'depleted':
          return isTrafficDepleted.value;
        default:
          return false;
      }
    });

    const showRenewPlanButton = computed(() => {
      if (!DASHBOARD_CONFIG.enableRenewPlan) return false;


      switch (DASHBOARD_CONFIG.renewPlanDisplayMode) {
        case 'always':
          return true;
        case 'expiring':
          return isExpiringSoon.value;
        case 'expired':
          return isExpired.value;
        default:
          return false;
      }
    });


    const fetchSubscribe = async (force = false) => {
      // 如果showResetTrafficButton为true，强制执行（跳过缓存逻辑）
      // if (showResetTrafficButton.value) {
      //   // 强制执行，但仍要防止并发
      //   if (loading.subscribe === true) return;
      // } else {
      // 正常的缓存逻辑
      if (!force && loadedReads.subscribe && !errors.subscribe) return;
      // }

      if (pendingReads.has('subscribe')) return;
      pendingReads.add('subscribe');
      errors.subscribe = '';
      loading.subscribe = !loadedReads.subscribe;
      try {
        const response = await getSubscribe();
        allowNewPeriod.value = response.data?.allow_new_period;
        if (response.data) {
          const subscribe = response.data;
          if (subscribe.plan && subscribe.plan.name) {
            userPlan.value.name = subscribe.plan.name;
          }
          if (subscribe.plan && subscribe.plan.id) {
            userPlanId.value = subscribe.plan.id;
          }
          if (subscribe.expired_at) {
            userPlan.value.expireDate = formatDate(subscribe.expired_at);
            userPlan.value.isExpireDatePermanent = false;

            const now = new Date();
            const expiredDate = new Date(subscribe.expired_at * 1000);
            const diffTime = expiredDate - now;

            if (diffTime <= 0) {
              userStats.remainingDays = '0';
              userStats.isRemainingDaysPermanent = false;
            } else {
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              userStats.remainingDays = `${diffDays}`;
              userStats.isRemainingDaysPermanent = false;
            }
          } else {
            userPlan.value.expireDate = null;
            userPlan.value.isExpireDatePermanent = true;
            userStats.remainingDays = null;
            userStats.isRemainingDaysPermanent = true;
          }
          if (subscribe.transfer_enable != null) {
            userPlan.value.totalTraffic = formatTraffic(subscribe.transfer_enable);
          }
          if (subscribe.transfer_enable != null && subscribe.u !== undefined && subscribe.d !== undefined) {
            const usedTraffic = subscribe.u + subscribe.d;
            const remainingTraffic = Math.max(0, subscribe.transfer_enable - usedTraffic);
            userStats.remainingTraffic = formatTraffic(remainingTraffic);
          }
          userPlan.value.resetDay = subscribe.reset_day || null;
          subscriptionUrls.value = Array.isArray(subscribe.subscribe_urls) ? subscribe.subscribe_urls : [];
          userPlan.value.subscribeUrl = subscribe.subscribe_url || '';
          userPlan.value.deviceLimit = subscribe.device_limit === undefined ? subscribe.plan?.device_limit : subscribe.device_limit;
          userPlan.value.onlineCount = subscribe.online_count ?? subscribe.alive_ip ?? null;

          if (subscribe.expired_at) {
            const now = new Date();
            const expiredDate = new Date(subscribe.expired_at * 1000);
            const diffTime = expiredDate - now;

            if (diffTime <= 0) {
              userStats.remainingDays = '0';
              userStats.isRemainingDaysPermanent = false;
            } else {
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              userStats.remainingDays = `${diffDays}`;
              userStats.isRemainingDaysPermanent = false;
            }
          } else {
            userStats.remainingDays = null;
            userStats.isRemainingDaysPermanent = true;
          }
        }
        loadedReads.subscribe = true;
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') errors.subscribe = error.response?.message || error.message || t('common.networkError');
        console.error('获取订阅信息失败:', error);
      } finally {
        pendingReads.delete('subscribe');
        loading.subscribe = false;
      }
    };

    const fetchNotices = async (force = false) => {
      if (!force && loadedReads.notices && !errors.notices) return;

      if (pendingReads.has('notices')) return;
      pendingReads.add('notices');
      errors.notices = '';
      loading.notices = !loadedReads.notices;
      try {
        const response = await getNotices();
        if (response && response.data) {
          notices.value = response;
          currentNoticeIndex.value = Math.min(currentNoticeIndex.value, Math.max(0, response.data.length - 1));

          checkForPopupNotices();
        }
        loadedReads.notices = true;
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') errors.notices = error.response?.message || error.message || t('common.networkError');
      } finally {
        pendingReads.delete('notices');
        loading.notices = false;
      }
    };

    const checkForPopupNotices = () => {
      if (!notices.value || !notices.value.data || notices.value.data.length === 0) return;

      const popupNoticeIndex = notices.value.data.findIndex(notice =>
          notice.tags && Array.isArray(notice.tags) && notice.tags.includes('\u5f39\u7a97')
      );

      if (popupNoticeIndex !== -1) {
        const noticeId = notices.value.data[popupNoticeIndex].id;
        const popupShownKey = `popup_notice_shown_${noticeId}`;

        if (!sessionStorage.getItem(popupShownKey)) {
          currentNoticeIndex.value = popupNoticeIndex;
          showNoticeDetails.value = true;
          sessionStorage.setItem(popupShownKey, 'true');
        }
      }
    };

    const fetchUserStats = async (force = false) => {
      if (!force && loadedReads.userStats && !errors.userStats) return;

      if (pendingReads.has('userStats')) return;
      pendingReads.add('userStats');
      errors.userStats = '';
      loading.userStats = !loadedReads.userStats;
      try {
        const response = await getUserStats();
        if (response.data && Array.isArray(response.data) && response.data.length >= 2) {
          const stats = response.data;
          userStats.pendingOrders = stats[0];
          userStats.pendingTickets = stats[1];
        }
        loadedReads.userStats = true;
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') errors.userStats = error.response?.message || error.message || t('common.networkError');
        console.error('获取统计数据失败:', error);
      } finally {
        pendingReads.delete('userStats');
        loading.userStats = false;
      }
    };

    const formatTraffic = formatTrafficSize;

    const hasPendingItems = computed(() => {
      return userStats.pendingOrders > 0 || userStats.pendingTickets > 0;
    });

    const prevNotice = () => {
      if (currentNoticeIndex.value > 0) {
        noticeSlide.value = 'notice-prev';
        currentNoticeIndex.value--;
        startAutoRotateNotices();
      }
    };

    const nextNotice = () => {
      if (currentNoticeIndex.value < notices.value.data.length - 1) {
        noticeSlide.value = 'notice-next';
        currentNoticeIndex.value++;
        startAutoRotateNotices();
      }
    };

    const showNoticeModal = () => {
      showNoticeDetails.value = true;
    };

    const restoreNoticeFocus = () => {
      if (document.activeElement === document.body) {
        const card = document.querySelector('.dashboard-container .notice-card');
        (card?.querySelector('.btn-notice:nth-child(2)') || card?.querySelector('.card-title'))?.focus({ preventScroll: true });
      }
    };

    const keepNoticeFocus = (event) => {
      if (event.key !== 'Tab') return;
      const first = event.currentTarget.querySelector('.popup-close-btn');
      const last = Array.from(event.currentTarget.querySelectorAll('button:enabled, a[href]')).at(-1);
      if (event.target === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };

    const closeNoticeModal = () => {
      showNoticeDetails.value = false;
      startAutoRotateNotices();
    };

    const formatDate = (dateString) => {
      if (!dateString) return '';
      const date = new Date(dateString * 1000);
      return date.toLocaleDateString();
    };

    const subscriptionHost = (url) => {
      if (typeof url !== 'string') return '';
      try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.host : '';
      } catch { return ''; }
    };

    const subscriptionEntries = computed(() => {
      const entries = new Map();
      const urls = [...subscriptionUrls.value, userPlan.value.subscribeUrl];
      for (const url of urls) {
        const host = subscriptionHost(url);
        if (host && !entries.has(host)) entries.set(host, { host, url });
      }
      return [...entries.values()];
    });

    const selectedSubscriptionHost = ref('');
    const selectedSubscriptionUrl = computed(() => subscriptionEntries.value.find(
      entry => entry.host === selectedSubscriptionHost.value
    )?.url || userPlan.value.subscribeUrl);
    const currentSubscriptionHost = computed(() => subscriptionHost(selectedSubscriptionUrl.value));
    const currentProbe = computed(() => subscriptionStatus.value[currentSubscriptionHost.value]);
    const probeClass = status => typeof status === 'number' ? 'probe-latency' : status === 'probeFailed' ? 'probe-failed' : '';
    const probeLabel = status => typeof status === 'number' ? status + ' ms' : t('dashboard.' + (status || 'probePending'));
    const subscriptionCopyLabel = computed(() => copiedSubscriptionUrl.value === selectedSubscriptionUrl.value
      ? 'dashboard.copiedSubscription' : 'dashboard.copySubscription');
    const chooseSubscription = (host) => {
      selectedSubscriptionHost.value = host;
      showBackupSubscriptions.value = false;
    };

    const copySubscriptionUrl = async (url) => {
      if (!url) return false;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(url);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = url;
          textarea.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
          document.body.appendChild(textarea);
          try {
            textarea.select();
            if (!document.execCommand('copy')) throw new Error('Copy failed');
          } finally {
            textarea.remove();
          }
        }
        copiedSubscriptionUrl.value = url;
        showToast(t('dashboard.subscriptionCopied'), 'success', 3000);
        return true;
      } catch {
        revealSubscription.value = true;
        showToast(t('dashboard.copyFailed'), 'error', 3000);
        return false;
      }
    };

    watch(showBackupSubscriptions, (visible) => {
      if (visible) nextTick(() => backupCloseButton.value?.focus());
      else domainTrigger.value?.focus({ preventScroll: true });
    });

    const probeSubscriptions = async (hosts, onCleanup) => {
      if (!hosts.length) return;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      let closed = false;
      onCleanup(() => {
        closed = true;
        clearTimeout(timeout);
        controller.abort();
      });
      await Promise.all(hosts.map(async (host) => {
        delete subscriptionStatus.value[host];
        let status = 'probeFailed';
        try {
          // Probe HTTPS without sending the subscription URL or browser credentials.
          const start = performance.now();
          await fetch('https://' + host + '/api/v1/client/subscribe', {
            method: 'HEAD', mode: 'no-cors', credentials: 'omit', cache: 'no-store',
            referrerPolicy: 'no-referrer', signal: controller.signal,
          });
          status = Math.max(1, Math.round(performance.now() - start));
        } catch {
          // A network error or timeout does not establish the cause.
        }
        if (!closed) subscriptionStatus.value[host] = status;
      }));
      clearTimeout(timeout);
    };

    watch(() => canImport.value && currentSubscriptionHost.value, (host, _, onCleanup) => {
      if (host) probeSubscriptions([host], onCleanup);
    });
    watch(showBackupSubscriptions, (visible, _, onCleanup) => {
      if (visible) probeSubscriptions(subscriptionEntries.value.map(entry => entry.host)
        .filter(host => host !== currentSubscriptionHost.value), onCleanup);
    });

    const importToClient = (clientType) => {
      if (!userPlan.value.subscribeUrl) {
        showToast(t('dashboard.noSubscription'), 'error', 3000);
        return;
      }

      const subscribeUrl = selectedSubscriptionUrl.value;
      const siteName = SITE_CONFIG.siteName || '订阅';

      let url = '';
      let shouldUseCurrentWindow = true;

      try {
        switch (clientType) {
          case 'shadowrocket':
            url = `shadowrocket://add/sub://${window.btoa(subscribeUrl).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}?remark=${encodeURIComponent(siteName)}`;
            break;
          case 'surge':
          case 'surge-mac':
            url = `surge:///install-config?url=${encodeURIComponent(subscribeUrl)}&name=${encodeURIComponent(siteName)}`;
            break;
          case 'stash':
          case 'stash-mac':
            url = `stash://install-config?url=${encodeURIComponent(subscribeUrl)}&name=${encodeURIComponent(siteName)}`;
            break;
          case 'quantumultx':
          case 'quantumultx-mac':
            url = `quantumult-x:///update-configuration?remote-resource=${encodeURI(JSON.stringify({server_remote: [`${subscribeUrl}, tag=${encodeURIComponent(siteName)}`,],}))}`;
            break;
          case 'loon':
            url = `loon://import?nodelist=${encodeURIComponent(subscribeUrl)}&name=${encodeURIComponent(siteName)}`;
            break;
          case 'v2rayng':
            url = `v2rayng://install-sub?url=${encodeURIComponent(subscribeUrl)}#${encodeURIComponent(siteName)}`;
            break;
          case 'clash':
          case 'clash-android':
          case 'clash-meta-android':
          case 'flclash':
          case 'clashverge':
          case 'nekobox':
          case 'nekoray':
          case 'clashx':
          case 'clashx-meta':
            url = `clash://install-config?url=${encodeURIComponent(subscribeUrl)}&name=${encodeURIComponent(siteName)}`;
            break;
          case 'surfboard':
            url = `surfboard:///install-config?url=${encodeURIComponent(subscribeUrl)}&name=${encodeURIComponent(siteName)}`;
            break;
          case 'singbox-ios':
          case 'singbox-android':
          case 'singbox-windows':
          case 'singbox-macos':
            url = `sing-box://import-remote-profile?url=${encodeURIComponent(subscribeUrl)}#${encodeURIComponent(siteName)}`;
            break;
          case 'hiddify-android':
          case 'hiddify-windows':
          case 'hiddify-macos':
          case 'hiddify-ios':
            url = `hiddify://import/${subscribeUrl}#${encodeURIComponent(siteName)}`;
            break;
          default:
            navigator.clipboard.writeText(subscribeUrl)
              .then(() => {
                showToast(t('dashboard.subscriptionCopied'), 'success', 3000);
              })
              .catch(() => {
                showToast(t('dashboard.copyFailed'), 'error', 3000);
              });
            return;
        }

        if (url) {
          if (shouldUseCurrentWindow) {
            window.location.href = url;
          } else {
            window.open(url, '_blank');
          }
        }
      } catch (error) {
        console.error('导入客户端失败:', error);
      }
    };

    const goToSupport = () => {
      if (window.innerWidth < 905) {
        router.push('/mobile/tickets');
      } else {
        router.push('/tickets');
      }
    };

    const fetchUserConfig = async () => {
      if (pendingReads.has('config')) return;
      pendingReads.add('config');
      errors.config = '';
      try {
        const response = await getUserConfig();
        if (response.data) {
          if (response.data.currency_symbol) {
            currencySymbol.value = response.data.currency_symbol;
            if (userStats.accountBalance) {
              updateAccountBalanceDisplay();
            }
          }
        }
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') errors.config = error.response?.message || error.message;
      } finally {
        pendingReads.delete('config');
      }
    };

    const updateAccountBalanceDisplay = () => {
      if (userBalance.value !== null && userBalance.value !== undefined) {
        userStats.accountBalance = `${currencySymbol.value}${(parseFloat(userBalance.value) / 100).toFixed(2)}`;
      }
    };

    onMounted(() => {
      fetchUserConfig();

      fetchUserInfo();

      fetchSubscribe();

      fetchNotices();

      fetchUserStats();
    });

    const domainTrigger = ref(null);
    const qrTrigger = ref(null);
    const qrCloseButton = ref(null);
    watch([showQrCode, selectedSubscriptionUrl], async ([visible, url], _, onCleanup) => {
      qrCodeUrl.value = '';
      qrCodeLoading.value = visible && !!url;
      if (!visible) {
        qrTrigger.value?.focus({ preventScroll: true });
        return;
      }
      if (!url) return;
      let active = true;
      onCleanup(() => { active = false; });
      nextTick(() => qrCloseButton.value?.focus());
      try {
        const image = await (await import('qrcode')).default.toDataURL(url, { width: 200, margin: 2 });
        if (active) qrCodeUrl.value = image;
      } catch {
        if (active) showToast(t('dashboard.qrCodeGenerationFailed'), 'error', 3000);
      } finally {
        if (active) qrCodeLoading.value = false;
      }
    });

    const noticePreview = computed(() => {
      const notice = notices.value?.data?.[currentNoticeIndex.value];
      if (!notice?.content) return '';
      // Keep embedded media inert and show plain text only in the carousel.
      const template = document.createElement('template');
      template.innerHTML = /<[a-z][\s\S]*>/i.test(notice.content) ? notice.content : md.render(notice.content);
      const fragment = template.content;
      fragment.querySelectorAll('script,style,iframe,svg,button,[hidden]').forEach(el => el.remove());
      const heading = fragment.firstElementChild;
      if (heading?.matches('h1,h2,h3,h4,h5,h6') && heading.textContent.trim() === notice.title?.trim()) heading.remove();
      fragment.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,h6,td').forEach(el => el.after(' '));
      const body = fragment.textContent.replace(/\s+/g, ' ').trim();
      return body.length > 240 ? body.slice(0, 240) + '…' : body;
    });

    const processedNoticeContent = computed(() => {
      if (!notices.value?.data?.[currentNoticeIndex.value]?.content) {
        return '';
      }

      const content = notices.value.data[currentNoticeIndex.value].content;

      const hasHtml = /<[a-z][\s\S]*>/i.test(content);

      if (hasHtml) {
        let processedContent = content.replace(/\n/g, '<br>');

        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = processedContent;

        const buttons = tempDiv.querySelectorAll('button, a');
        buttons.forEach(button => {
          if (button.className && button.className.includes('eztheme-btn')) {
            button.classList.remove('markdown-link');
            button.style.textDecoration = 'none';
            button.style.borderBottom = 'none';
            button.setAttribute('data-no-markdown-style', 'true');
          }

          if (button.tagName.toLowerCase() === 'a') {
            const href = button.getAttribute('href');
            if (href && (href.includes('#eztheme-btn') || href.includes('?eztheme-btn') || href.includes('class=eztheme-btn'))) {
              button.href = href
                  .replace('#eztheme-btn', '')
                  .replace('?eztheme-btn', '')
                  .replace('class=eztheme-btn', '');
              button.classList.add('eztheme-btn');
              button.style.textDecoration = 'none';
              button.style.borderBottom = 'none';
              button.setAttribute('data-no-markdown-style', 'true');
            }
          }
        });

        return tempDiv.innerHTML;
      } else {
        return md.render(content);
      }
    });

    const renewPlan = () => {
      if (!userPlanId.value) {
        showToast(t('dashboard.noPlanToRenew'), 'error', 3000);
        return;
      }

      router.push(`/order-confirm?id=${userPlanId.value}`);
    };

    const isXiaoPanel = isXiaoV2board();

    const navigateToDeposit = () => {
      router.push('/wallet/deposit');
    };

    const accountName = computed(() => (DASHBOARD_CONFIG.showUserEmail && userStats.userEmail) || t('menu.profile'));

    const timers = {};
    const listeners = {};

    const startAutoRotateNotices = () => {
      if (!autoRotateNotices.value) return;

      createTimer(timers, 'noticeRotation', () => {
        if (showNoticeDetails.value) return;
        if (notices.value && notices.value.data && notices.value.data.length > 1) {
          nextNotice();
        }
      }, 11000, true);
    };

    onActivated(() => {
      if (needRefreshData.value) {
        fetchUserInfo(true);
        fetchSubscribe(true);
        fetchUserStats(true);
        fetchNotices(true);
        needRefreshData.value = false;
      }

      startAutoRotateNotices();
    });

    onDeactivated(() => {
      revealSubscription.value = false;
      showQrCode.value = false;
      showBackupSubscriptions.value = false;
      showNoticeDetails.value = false;
      showPopup.value = false;
      closeResetTrafficModal();
      needRefreshData.value = true;

      cleanupResources(timers, listeners);
    });

    onUnmounted(() => {
      closeResetTrafficModal();
      cleanupResources(timers, listeners);
    });

    const needRefreshData = ref(false);

    const trafficPercentage = computed(() => Math.round(calculateTrafficPercentage(
      userStats.remainingTraffic,
      userPlan.value?.totalTraffic
    )));

    return {
      userStats,
      userBalance,
      currencySymbol,
      userPlan,
      clientConfig,
      notices,
      loading,
      errors,
      loadedReads,
      overviewLoading,
      retryFailed,
      languageChangedSignal,
      goToShop,
      openDocumentation,
      downloadClient,
      getClientDownloadUrl,
      hasPendingItems,
      router,
      currentNoticeIndex,
      noticeSlide,
      prevNotice,
      nextNotice,
      canImport, revealSubscription, accountName, avatarIcon: inject('avatarIcon'),
      showQrCode,
      importToClient,
      goToSupport,
      formatDate,
      formatTraffic,
      selectedSubscriptionUrl,
      subscriptionCopyLabel,
      chooseSubscription,
      qrCloseButton,
      qrTrigger,
      domainTrigger,
      copySubscriptionUrl,
      showBackupSubscriptions,
      backupCloseButton,
      subscriptionEntries,
      subscriptionStatus,
      currentProbe,
      probeClass,
      probeLabel,
      copiedSubscriptionUrl,
      importIndex, importClients, importBackwards, selectImportPlatform,
      ipCardState,
      clientGuidePlatforms, clientGuideIndex, clientBackwards, selectClientPlatform,
      activeClientGuidePlatform,
      activeClientGuideClients,
      qrCodeUrl,
      qrCodeLoading,
      showNoticeModal,
      closeNoticeModal,
      keepNoticeFocus,
      restoreNoticeFocus,
      showNoticeDetails,
      checkForPopupNotices,
      openResetTrafficModal,
      popupConfig,
      handlePopupClose,
      handlePopupConfirm,
      showPopup,
      closeResetTrafficModal,
      createResetTrafficOrder,
      showResetTrafficModal,
      resetQuote,
      resetOrderError,
      showResetTrafficButton,
      isCreatingResetOrder,
      shadowrocketIcon,
      surgeIcon,
      stashIcon,
      quantumultIcon,
      singboxIcon,
      loonIcon,
      v2rayNGIcon,
      clashAndroidIcon,
      surfboardIcon,
      clashMetaAndroidIcon,
      nekoboxIcon,
      singboxAndroidIcon,
      hiddifyAndroidIcon,
      flclashIcon,
      clashvergeIcon,
      clashWindowsIcon,
      nekorayIcon,
      singboxWindowsIcon,
      hiddifyWindowsIcon,
      clashXIcon,
      clashMetaXIcon,
      surgeMacIcon,
      stashMacIcon,
      quantumultXMacIcon,
      singboxMacIcon,
      hiddifyMacIcon,
      isExpiringSoon,
      isExpired,
      isLowTraffic,
      isTrafficDepleted,
      hasPlan,
      noticePreview,
      processedNoticeContent,
      showRenewPlanButton,
      renewPlan,
      isXiaoPanel,
      navigateToDeposit,
      needRefreshData,
      trafficPercentage,
      DASHBOARD_CONFIG,
      allowNewPeriod,
      showImportSubscription,
    };
  }
};
</script>

<style lang="scss" scoped>
.dashboard-container {
  padding: 20px;
  display: flex;
  justify-content: center;

  .dashboard-inner {
    width: 100%;
    max-width: 1200px;
  }

  .welcome-card {
    margin-bottom: 24px;

    .user-email {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid rgba(var(--theme-color-rgb), 0.1);
      color: var(--secondary-text-color);
      font-size: 14px;
    }
  }

  .dashboard-card {
    background-color: var(--card-background);
    border-radius: 12px;
    box-shadow: none;
    padding: 20px;
    margin-bottom: 24px;
    border: 1px solid var(--card-border-color);
    transition: border-color 0.3s ease, background-color 0.3s ease, transform 0.3s ease;

    &:hover {
      box-shadow: none;
      border-color: var(--card-hover-border-color);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;

      .card-title {
        font-size: 18px;
        font-weight: 600;
        margin: 0;
      }

      .card-actions {
        display: flex;
        gap: 10px;
      }
    }
  }

  .plan-overview {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(270px, 1fr);
    gap: 20px;
    margin-bottom: 24px;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
    .dashboard-card { margin: 0; min-width: 0; border-radius: 16px; }
    @media (prefers-reduced-motion: no-preference) {
      &[aria-busy="false"] .dashboard-card > * { animation: content-in var(--motion-fast) ease-out; }
    }
  }

  .subscription-card {
    container-type: inline-size;
    &, .skeleton-card { display: flex; flex-direction: column; }
    .plan-heading, .plan-identity, .plan-validity, .traffic-caption, .traffic-reset, .traffic-amount {
      display: flex;
      align-items: center;
    }
    .plan-heading { justify-content: space-between; flex-wrap: wrap; gap: 14px; }
    .plan-identity {
      gap: 12px;
      min-width: 0;
      h2 { margin: 0; font-size: 21px; line-height: 28px; font-weight: 650; }
    }
    .plan-symbol {
      flex: none;
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      border-radius: 14px;
      color: white;
      background: linear-gradient(135deg, var(--theme-color), color-mix(in srgb, var(--theme-color), #788eff 54%));
    }
    .plan-validity {
      flex-wrap: wrap;
      color: var(--status-color, var(--secondary-text-color));
      margin-top: 3px;
      font-size: 13px;
      line-height: 19px;
      span + span::before { content: '·'; margin: 0 7px; }
    }
    .warning { --status-color: var(--warning-color); }
    .depleted { --status-color: var(--danger-color, #dc4343); }
    .traffic-summary {
      margin-top: 18px;
      padding: 16px 18px;
      border-radius: 12px;
      background-color: rgba(var(--theme-color-rgb), .06);
      min-height: 110px;
    }
    .traffic-caption {
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 4px;
      color: var(--secondary-text-color);
      font-size: 13px;
      line-height: 20px;
    }
    .traffic-reset { gap: 5px; }
    .traffic-amount {
      align-items: baseline;
      flex-wrap: wrap;
      gap: 0 8px;
      margin: 4px 0 12px;
      color: var(--secondary-text-color);
      font-size: 14px;
      strong { color: var(--status-color, var(--text-color)); font-size: 29px; line-height: 35px; letter-spacing: -.025em; }
    }
    .traffic-track {
      height: 7px;
      border-radius: 8px;
      background: rgba(var(--theme-color-rgb), .12);
      div {
        height: 100%;
        border-radius: inherit;
        background: var(--status-color, var(--theme-color));
        @media (prefers-reduced-motion: no-preference) { transition: width .28s ease-out; }
      }
    }
    .subscription-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      button {
        min-height: 38px;
        padding: 8px 14px;
        .btn-icon { flex: none; margin: 0; }
      }
      .btn-outline:where(:not(.renew-warning, .renew-danger, .reset-warning, .reset-danger)) {
        color: var(--accent-ink, var(--theme-color));
        background-color: rgba(var(--theme-color-rgb), .075);
        border-color: transparent;
        &:hover, &:focus-visible { background-color: rgba(var(--theme-color-rgb), .14); transform: none; }
      }

      .content-skeleton-block { width: 104px; height: 38px; border-radius: 8px; }
      .reset-warning, .renew-warning { color: var(--warning-color); background-color: rgba(var(--warning-color-rgb), .1); border-color: currentColor; }
      .reset-danger, .renew-danger { color: var(--danger-color, #dc4343); background-color: rgba(244, 67, 54, .1); border-color: currentColor; }
    }
    @container (max-width: 550px) {
      .plan-heading { gap: 8px; flex-wrap: nowrap; }
      .plan-heading > .content-skeleton-block { min-width: 0; }
      .plan-identity { gap: 8px; }
      .subscription-actions { flex: none; }
      .plan-heading:has(.subscription-actions > :nth-child(2)) {
        flex-wrap: wrap;
        .subscription-actions { width: 100%; }
        button { flex: 1 1 108px; min-width: 0; }
      }
      .plan-identity h2 { font-size: 19px; }
      .plan-validity, .traffic-caption { font-size: 12px; }
      .subscription-actions button { padding: 6px 9px; white-space: normal; }
      .traffic-summary { margin-top: 14px; padding: 12px; min-height: 102px; }
      .traffic-amount strong { font-size: 25px; }
    }
    @container (max-width: 310px) {
      .plan-symbol { width: 38px; height: 38px; border-radius: 11px; }
      .subscription-actions button { font-size: 12px; padding-inline: 6px; gap: 3px; }
      .plan-validity span + span::before { display: none; }
      .plan-validity { column-gap: 6px; }
    }
  }

  .account-summary {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
    background-image: radial-gradient(ellipse at top right, rgba(var(--theme-color-rgb), .08), transparent 60%);
    button, .account-identity {
      display: flex;
      align-items: center;
      gap: 7px;
      border: 0;
      background: transparent;
      cursor: pointer;
      text-decoration: none;
      color: inherit;
      transition: color .16s ease, background-color .16s ease;
      &:hover, &:focus-visible { color: var(--accent-ink, var(--theme-color)); }
    }
    .account-identity {
      gap: 10px;
      strong { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 15px; }
      svg { color: var(--secondary-text-color); }
    }
    .account-initial {
      display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%;
      background: rgba(var(--theme-color-rgb), .12); color: var(--accent-ink, var(--theme-color)); font-size: 16px; font-weight: 650;
    }
    .account-metrics {
      display: flex;
      > * { flex: 1; min-width: 0; display: block; text-align: left; padding: 0; }
      .online-devices { padding-left: 14px; border-left: 1px solid var(--border-color); }
      span { display: flex; align-items: center; gap: 5px; color: var(--secondary-text-color); font-size: 13px; line-height: 20px; }
      strong { display: block; font-size: 25px; line-height: 30px; margin-top: 4px; letter-spacing: -.025em; }
      small { color: var(--secondary-text-color); font-size: 15px; font-weight: 500; }
    }
    .account-shortcuts {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; min-height: 38px;
      button { justify-content: center; border-radius: 9px; background: rgba(var(--theme-color-rgb), .07); color: var(--accent-ink, var(--theme-color)); font-size: 14px; }
      button:hover, button:focus-visible { background-color: rgba(var(--theme-color-rgb), .14); }
    }
  }
  @media (max-width: 940px) {
    .plan-overview { grid-template-columns: minmax(0, 1fr); gap: 12px; margin-bottom: 12px; }
    .account-summary { gap: 12px; }
    .account-summary .account-metrics strong { font-size: 22px; line-height: 26px; }
  }

  .download-card {
    .download-options {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
      gap: 20px;

      @media (min-width: 768px) {
        grid-template-columns: repeat(3, 1fr);
      }

      @media (min-width: 992px) {
        grid-template-columns: repeat(6, 1fr);
      }

      .download-option {
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
        padding: 15px;
        border-radius: 10px;
        transition: all 0.3s ease;
        border: 1px solid var(--border-color);

        &:hover {
          background-color: rgba(var(--theme-color-rgb), 0.05);
          transform: translateY(-2px);
        }

        .option-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 60px;
          height: 60px;
          border-radius: 50%;
          margin-bottom: 12px;

          &.ios {
            background-color: rgba(0, 122, 255, 0.1);
            color: #007aff;
          }

          &.android {
            background-color: rgba(61, 178, 74, 0.1);
            color: #3db24a;
          }

          &.macos {
            background-color: rgba(90, 90, 90, 0.1);
            color: #5a5a5a;
          }

          &.windows {
            background-color: rgba(0, 120, 215, 0.1);
            color: #0078d7;
          }

          &.linux {
            background-color: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
          }

          &.openwrt {
            background-color: rgba(0, 136, 204, 0.1);
            color: #0088cc;
          }
        }

        .option-name {
          font-size: 14px;
          font-weight: 500;
        }
      }
    }
  }
  .platform-selector {
    container-type: inline-size;
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
    position: relative; padding: 4px; border-radius: 11px; background-color: rgba(var(--theme-color-rgb), .065);
    &::before {
      content: ''; position: absolute; inset: 4px auto 4px 4px; width: calc((100% - 8px) / 4); border-radius: 8px;
      background-color: var(--card-background); box-shadow: 0 1px 5px rgba(18, 38, 82, .1);
      transform: translateX(calc(var(--selected) * 100%));
      @media (prefers-reduced-motion: no-preference) { transition: transform 250ms var(--motion-out); }
    }
  }
  .platform-button {
    display: flex;
    position: relative;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0;
    min-height: 36px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--secondary-text-color);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
    transition: color var(--motion-fast) ease;
    &[aria-pressed="true"], &:hover, &:focus-visible { color: var(--accent-ink, var(--theme-color)); }
    &[aria-pressed="true"] { font-weight: 600; }
  }
  @container (max-width: 400px) {
    .platform-button { min-height: 40px; font-size: 12px; gap: 3px; }
    .platform-button svg { width: 15px; height: 15px; }
  }
  @container (max-width: 310px) {
    .platform-button { flex-direction: column; gap: 1px; }
  }
  .client-panels, .import-panels {
    display: grid;
    margin-top: 12px;
    overflow: clip;
    overflow-clip-margin: 3px;
    --slide-offset: 18px;
    &.backwards { --slide-offset: -18px; }
    @media (prefers-reduced-motion: no-preference) {
      .client-slide-enter-active {
        transition: transform 260ms cubic-bezier(.22,.75,.25,1), opacity 180ms ease-out 40ms;
      }
      .client-slide-leave-active { transition: transform 160ms ease-out, opacity 120ms ease-in; }
      .client-slide-enter-from { opacity: 0; transform: translateX(var(--slide-offset)); }
      .client-slide-leave-to { opacity: 0; transform: translateX(calc(-1 * var(--slide-offset))); }
    }
  }

  .dashboard-tools {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: 20px;
    margin-bottom: 24px;

    .dashboard-card {
      min-width: 0;
      margin: 0;
      border-radius: 16px;
      padding: 20px;
    }

    .tool-header, h2, .ip-check-action, .ip-retry, .client-download-item {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .tool-header {
      justify-content: space-between;
      min-height: 26px;
      margin-bottom: 16px;
    }
    h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      svg { color: var(--tool-accent, var(--theme-color)); }
    }
    .ip-check-action, .ip-retry {
      gap: 4px;
      font-size: 13px;
      font-weight: 500;
      color: var(--tool-accent, var(--theme-color));
      text-decoration: none;
      svg { transition: translate var(--motion-base) var(--motion-out); }
      &:hover svg { translate: 2px 0; }
    }
    .ip-check-card, .client-guide-section {
      display: flex;
      flex-direction: column;
    }
    .ip-card-display {
      flex: 1;
      position: relative;
      display: grid;
      place-items: center;
      min-height: 145px;
      isolation: isolate;
      overflow: hidden;
      border-radius: 12px;
      background: linear-gradient(115deg, rgba(var(--theme-color-rgb), .035), rgba(var(--theme-color-rgb), .1));
      background-color: var(--card-background);
      &[aria-busy=true]::before {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(95deg, transparent 25%, rgba(var(--theme-color-rgb), .06), transparent 75%);
        animation: content-skeleton-shimmer 1.6s linear infinite;
      }
    }
    .exit-globe {
      position: absolute;
      width: 31%;
      right: 5%;
      top: 9%;
      color: var(--tool-accent, var(--theme-color));
      opacity: .26;
    }
    .ip-card-image {
      width: 100%;
      max-width: 490px;
      aspect-ratio: 720 / 340;
      mix-blend-mode: var(--ip-blend, multiply);
      filter: var(--ip-filter, none);
      opacity: 0;
      transition: opacity var(--motion-base) var(--motion-out);
      &.ready { opacity: 1; }
    }
    .ip-retry {
      min-height: 44px;
      border: none;
      background: transparent;
      cursor: pointer;
    }
    .client-download-list {
      grid-area: 1 / 1;
      min-width: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      // Reserve space for all five Android clients without stretching shorter lists.
      grid-template-rows: repeat(3, 46px);
      gap: 8px 10px;
    }
    .client-download-item {
      padding: 8px 14px;
      gap: 12px;
      border-radius: 12px;
      background: rgba(var(--theme-color-rgb), .045);
      color: var(--text-color);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: background-color var(--motion-fast) var(--motion-out), scale var(--motion-base) var(--motion-out);
      svg {
        margin-left: auto;
        color: var(--tool-accent, var(--theme-color));
        transition: translate var(--motion-base) var(--motion-out);
      }
      &:hover, &:focus-visible {
        background: rgba(var(--theme-color-rgb), .09);
        svg { translate: 0 2px; }
      }
      &:active { scale: .98; transition-duration: var(--motion-press); }
    }
    .client-guide-icon { width: 26px; height: 26px; object-fit: contain; }
    @media (prefers-reduced-motion: no-preference) {
      & { animation: tools-in var(--motion-base) var(--motion-out); }
    }
    @media (max-width: 940px) {
      grid-template-columns: minmax(0, 1fr);
      .ip-card-image { justify-self: start; }
      .exit-globe { width: min(31%, 148px); right: 6%; }
    }
    @media (max-width: 680px) {
      gap: 14px;
      .dashboard-card { padding: 14px; }
      .tool-header { margin-bottom: 12px; }
      h2 { font-size: 15px; }
      .ip-check-action { flex-shrink: 0; }
      .exit-globe { right: 4%; }
    }
    @media (max-width: 520px) {
      .client-download-list {
        grid-template-columns: 1fr;
        grid-template-rows: repeat(5, 48px);
      }
    }
  }
  :global(body.dark-theme .dashboard-tools) {
    --tool-accent: #9cb7ff;
    --ip-filter: invert(1) hue-rotate(180deg);
    --ip-blend: screen;
  }
  @keyframes tools-in {
    from { opacity: .2; translate: 0 5px; }
  }

  .notice-card {
    margin-bottom: 24px;

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .notice-counter {
        font-size: 14px;
        color: var(--secondary-text-color);
      }
    }

    .notice-item {
      position: relative;
      padding: 16px;
      border-radius: 8px;
      background-color: rgba(var(--theme-color-rgb), 0.05);

      .notice-preview {
        margin: 0 0 8px;
        font-size: 13px;
        line-height: 20px;
        height: 40px;
        color: var(--secondary-text-color);
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        overflow-wrap: anywhere;
      }

      .notice-title {
        font-size: 18px;
        line-height: 1.4;
        overflow-wrap: anywhere;
        font-weight: 600;
        margin-bottom: 8px;
        color: var(--text-color);
      }

      .notice-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;

        .notice-date {
          font-size: 12px;
          color: var(--secondary-text-color);
          opacity: 0.7;
        }

        .notice-nav {
          display: flex;
          gap: 8px;

          .btn-notice {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 6px 10px;
            border-radius: 6px;
            font-size: 13px;
            background-color: rgba(var(--theme-color-rgb), 0.1);
            color: var(--theme-color);
            border: none;
            cursor: pointer;
            transition: all 0.2s ease;

            &:hover:not(:disabled) {
              background-color: rgba(var(--theme-color-rgb), 0.2);
              transform: translateY(-1px);
            }

            &:disabled {
              opacity: 0.5;
              cursor: not-allowed;
            }
          }
        }

        @media (max-width: 576px) {
          flex-direction: column;
          align-items: flex-start;

          .notice-nav {
            width: 100%;

            .btn-notice {
              flex: 1;
              justify-content: center;
              padding: 8px;
            }
          }
        }

        @media (max-width: 470px) {
          .notice-nav {
            gap: 6px;
            .btn-notice { padding: 6px 2px; min-height: 36px; font-size: 12px; }
          }
        }
      }
    }
  }


  .pending-items-card {
    margin-bottom: 24px;

    .pending-items-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .pending-item {
      display: flex;
      align-items: center;
      padding: 15px;
      border-radius: 10px;
      background-color: rgba(var(--theme-color-rgb), 0.05);
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover {
        background-color: rgba(var(--theme-color-rgb), 0.1);
        transform: translateY(-2px);
      }

      .pending-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 8px;
        background-color: rgba(var(--theme-color-rgb), 0.15);
        color: var(--theme-color);
        margin-right: 15px;
      }

      .pending-info {
        flex: 1;
        font-weight: 500;
      }

      .pending-action {
        color: var(--secondary-text-color);
        transition: transform 0.3s ease;
      }

      &:hover .pending-action {
        transform: translateX(3px);
        color: var(--theme-color);
      }
    }
  }
}


.skeleton-loading {
  overflow: hidden;
  position: relative;

}



.btn-primary, .btn-outline, .btn-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;

  .btn-icon {
    margin-right: 4px;
  }
}

.btn-primary {
  background-color: var(--theme-color);
  color: white;
  border: none;

  &:hover {
    background-color: var(--primary-color-hover);
    transform: translateY(-1px);
  }
}

.btn-outline {
  background-color: transparent;
  color: var(--text-color);
  border: 1px solid var(--border-color);

  &:hover {
    border-color: var(--theme-color);
    color: var(--theme-color);
    background-color: rgba(var(--theme-color-rgb), 0.05);
    transform: translateY(-1px);
  }



}

.btn-action {
  background-color: transparent;
  color: var(--secondary-text-color);
  border: none;
  padding: 5px 10px;
  font-size: 13px;

  &:hover {
    color: var(--theme-color);
    background-color: rgba(var(--theme-color-rgb), 0.05);
  }

  .action-icon {
    width: 16px;
    height: 16px;
  }
}


@media (prefers-reduced-motion: no-preference) {
  .notice-next-enter-active,
  .notice-next-leave-active,
  .notice-prev-enter-active,
  .notice-prev-leave-active {
    transition: opacity 0.2s ease, transform 0.2s ease;
  }

  .notice-next-enter-from,
  .notice-prev-leave-to {
    opacity: 0;
    transform: translateX(20px);
  }

  .notice-next-leave-to,
  .notice-prev-enter-from {
    opacity: 0;
    transform: translateX(-20px);
  }
}


@media (max-width: 768px) {
  .dashboard-container {
    padding: 15px;
    padding-bottom: 80px;
  }

  .no-plan-content {
    flex-direction: column;
    text-align: center;
    align-items: center;
    gap: 16px;
    width: 100%;
  }

  .no-plan-icon {
    width: 65px;
    height: 65px;
    margin: 0 auto;
    transform: rotate(0deg);
  }

  .no-plan-icon .icon-cart {
    width: 36px;
    height: 36px;
  }

  .no-plan-message {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    text-align: center;
  }

  .no-plan-title {
    font-size: 1.1rem;
    margin-bottom: 12px;
    text-align: center;
  }

  .no-plan-actions {
    justify-content: center;
    width: 100%;
    gap: 10px;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
  }

  .no-plan-actions .action-button {
    padding: 8px 15px;
    min-width: 120px;
    justify-content: center;
  }

  .no-plan-actions .action-button span {
    font-size: 14px;
  }

  .no-plan-actions .action-button .btn-icon {
    width: 16px;
    height: 16px;
  }

  .stats-card.no-plan-card {
    padding: 15px 12px;
  }
}



.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background-color: transparent;
  border: none;
  position: relative;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    background-color: rgba(var(--theme-color-rgb), 0.1);
    transform: rotate(90deg);

    .close-icon::before,
    .close-icon::after {
      background-color: var(--theme-color);
    }
  }

  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(var(--theme-color-rgb), 0.2);
  }

  .close-icon {
    position: relative;
    width: 20px;
    height: 20px;

    &::before,
    &::after {
      content: '';
      position: absolute;
      width: 100%;
      height: 2px;
      background-color: var(--secondary-text-color);
      border-radius: 2px;
      top: 50%;
      left: 0;
      transition: background-color 0.2s ease;
    }

    &::before {
      transform: translateY(-50%) rotate(45deg);
    }

    &::after {
      transform: translateY(-50%) rotate(-45deg);
    }
  }
}

.qrcode-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.qrcode-modal {
  background-color: rgba(var(--card-background-rgb, 255, 255, 255), 1);
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(var(--theme-color-rgb), 0.15);
  width: 90%;
  max-width: 360px;
  overflow: hidden;
  animation: modal-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);

  @media (prefers-color-scheme: dark) {
    background-color: rgba(var(--card-background-rgb, 30, 30, 30), 1);
  }
}

@keyframes modal-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.qrcode-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  background-color: rgba(var(--theme-color-rgb), 0.03);

  h3 {
    margin: 0;
    font-size: 18px;
    color: var(--text-color);
    font-weight: 600;
  }
}

.dashboard-container .import-card {
  display: grid;
  grid-template-columns: minmax(315px, 2fr) minmax(0, 3fr);
  gap: 24px;
  border-radius: 16px;
  container-type: inline-size;
  .import-skeleton { display: contents; > div:first-child { min-height: 122px; } > div { min-height: 134px; border-radius: 10px; } }
  .import-source, .import-clients { min-width: 0; }
  .import-source { min-height: 122px; }
  .import-clients { padding-left: 24px; border-left: 1px solid var(--border-color); }
  h2, .import-actions, .subscription-link-display, .link-visibility, .platform-option {
    display: flex; align-items: center; gap: 7px;
  }
  h2 { font-size: 17px; line-height: 26px; margin: 0; svg { color: var(--theme-color); } }
  .subscription-link-display {
    padding: 0 4px 0 12px;
    margin: 10px 0;
    border-radius: 9px;
    background: rgba(var(--theme-color-rgb), .06);
    color: var(--secondary-text-color);
    font-size: 13px;
  }
  .subscription-link-value {
    flex: 1; min-width: 0; user-select: all; white-space: nowrap; overflow-x: auto; scrollbar-width: none;
  }
  .link-visibility, .platform-option {
    cursor: pointer; font: inherit; background: transparent; border: 0; color: inherit;
    border-radius: 8px; justify-content: center; transition: background-color .16s ease, color .16s ease;
    &:hover, &:focus-visible { color: var(--accent-ink, var(--theme-color)); background-color: rgba(var(--theme-color-rgb), .09); }
  }
  .link-visibility { width: 36px; height: 38px; flex: none; }
  .import-actions {
    flex-wrap: wrap;
    .subscription-link-button { justify-content: center; flex: 1 1 auto; gap: 5px; font-size: 13px; min-height: 38px; padding: 6px 8px; }
    .copy-action { color: white; border-color: transparent; background: var(--theme-color); }
    .copy-action:hover { opacity: .92; }
  }
  .import-heading, .subscription-link-status { display: flex; align-items: center; gap: 5px; }
  .import-heading { justify-content: space-between; flex-wrap: wrap; }
  .subscription-link-status {
    font-size: 12px;
    line-height: 18px;
    &.probe-failed {
      color: var(--secondary-text-color);
      svg { color: var(--probe-warning, #d4a000); }
    }
  }
  .platform-options { grid-area: 1 / 1; display: flex; flex-wrap: wrap; gap: 8px; align-content: center; justify-content: center; }
  .platform-option {
    flex: 0 0 calc((100% - 32px) / 5); min-width: 0; padding: 4px 2px; flex-direction: column; height: 78px; font-size: 13px;
    background: rgba(var(--theme-color-rgb), .045); overflow-wrap: anywhere;
    img { width: 26px; height: 26px; object-fit: contain; }
  }
  .no-clients-message { width: 100%; text-align: center; padding: 18px 0; color: var(--secondary-text-color); }
  @container (max-width: 880px) {
    .import-source, .import-clients, .import-skeleton > div { grid-column: 1 / -1; }
    .import-clients { padding: 0; border: 0; }
  }
  @container (max-width: 500px) {
    .platform-options { min-height: 114px; gap: 6px; }
    .platform-option { flex-basis: calc((100% - 12px) / 3); font-size: 12px; height: 54px; padding: 3px 1px; gap: 3px; img { width: 21px; height: 21px; } }
    .platform-options:has(> :nth-child(4):last-child) { padding-inline: calc((100% + 6px) / 6); }
    .platform-options:has(> :nth-child(4):last-child) .platform-option { flex-basis: calc((100% - 6px) / 2); }
    .import-skeleton > div:last-child { min-height: 174px; }
    .import-actions .subscription-link-button { padding-inline: 6px; font-size: 12px; }
  }
  @container (max-width: 310px) {
    .import-actions .subscription-link-button { padding-inline: 4px; gap: 3px; }
  }
  @media (max-width: 940px) { grid-template-columns: minmax(0, 1fr); gap: 14px; }
}
:global(body.dark-theme .subscription-link-status) { --probe-warning: #facc15; }
.probe-latency { color: var(--success-color); }
.probe-failed { color: var(--error-color); }

.subscription-link-button {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 5px 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  color: var(--theme-color);
  background: transparent;
  cursor: pointer;

  &:hover, &[aria-current="true"] { background: rgba(var(--theme-color-rgb), 0.10); }
  &:active { background: rgba(var(--theme-color-rgb), 0.16); }
}

.backup-subscriptions {
  padding: 16px 20px;

  .backup-subscription-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    text-align: start;
    margin-bottom: 6px;
  }

  strong, small { display: block; overflow-wrap: anywhere; }
}

.qrcode-content {
  padding: 30px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(to bottom, rgba(var(--theme-color-rgb), 0.02), transparent);

  img {
    width: 220px;
    height: 220px;
    border-radius: 12px;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
    background-color: white;
    padding: 15px;
    object-fit: cover;
    transition: box-shadow 0.3s ease;

    &:hover {
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
    }
  }

  .qrcode-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 25px;
    min-height: 220px;

    .loading-spinner {
      width: 50px;
      height: 50px;
      border: 3px solid rgba(var(--theme-color-rgb), 0.2);
      border-radius: 50%;
      border-top-color: var(--theme-color);
      animation: spin 1s ease-in-out infinite;
      margin-bottom: 15px;
    }

    p {
      font-size: 15px;
      color: var(--secondary-text-color);
      font-weight: 500;
    }
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.notice-card .content-skeleton .btn-notice {
  min-width: 5rem;
  height: 32px;
  background: var(--content-skeleton-color);
  @media (max-width: 576px) { min-width: 0; height: 36px; }
}

@media (min-width: 1200px) {
  .stats-card.no-plan-card {
    padding: 25px 30px;
  }

  .no-plan-content {
    gap: 30px;
  }

  .no-plan-title {
    font-size: 1.3rem;
  }

  .no-plan-actions .action-button {
    padding: 12px 22px;
    font-size: 16px;
  }
}


.no-plan-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.no-plan-actions .action-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}


@media screen and (min-width: 769px) {
  .no-plan-content {
    display: flex;
    align-items: center;
    gap: 24px;
    position: relative;
    z-index: 1;
    flex-direction: row;
  }

  .no-plan-message {
    flex: 1;
    text-align: left;
    align-items: flex-start;
    width: auto;
  }

  .no-plan-title {
    text-align: left;
    width: auto;
  }

  .no-plan-actions {
    justify-content: flex-start;
    width: auto;
    flex-direction: row;
  }

  .no-plan-actions .action-button {
    width: auto;
    max-width: none;
  }
}


.notice-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  box-sizing: border-box;
  backdrop-filter: blur(4px);
}

.notice-modal {
  width: 100%;
  max-width: 500px;
  background-color: rgba(var(--card-background-rgb, 255, 255, 255), 1);
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(var(--theme-color-rgb), 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: min(620px, 80dvh, 100%);
  animation: modal-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);

  @media (prefers-color-scheme: dark) {
    background-color: rgba(var(--card-background-rgb, 30, 30, 30), 1);
  }
}

.notice-modal-header {
  flex-shrink: 0;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-color);
  background-color: rgba(var(--theme-color-rgb), 0.03);

  .popup-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: var(--text-color);
  }

  .popup-close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--secondary-text-color);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
    margin: -8px;
    border-radius: 50%;
    transition: all 0.3s ease;

    &:hover {
      background-color: rgba(0, 0, 0, 0.05);
      color: var(--text-color);
      transform: rotate(90deg);
    }
  }
}

.notice-modal-content {
  min-height: 0;
  padding: 20px;
  overflow-y: auto;
  flex: 1;
  background: linear-gradient(to bottom, rgba(var(--theme-color-rgb), 0.02), transparent);

  .notice-content {
    font-size: 14px;
    line-height: 1.6;

    :deep(p) {
      margin: 12px 0;
      line-height: 1.6;
      color: var(--text-color);
    }

    :deep(strong) {
      color: var(--theme-color);
      font-weight: 600;
    }

    :deep(a) {
      color: var(--theme-color);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    :deep(img) {
      max-width: 100%;
      height: auto;
      margin: 10px 0;
      border-radius: 8px;
    }

    :deep(ul), :deep(ol) {
      padding-left: 20px;
      margin-bottom: 16px;

      li {
        margin-bottom: 8px;
        list-style-position: outside;
      }
    }

    :deep(ul) li {
      list-style-type: disc;
    }

    :deep(ol) li {
      list-style-type: decimal;
    }

    :deep(h1), :deep(h2), :deep(h3), :deep(h4), :deep(h5), :deep(h6) {
      margin-top: 24px;
      margin-bottom: 16px;
      font-weight: 600;
    }

    :deep(> :first-child) {
      margin-top: 0;
    }

    :deep(blockquote) {
      border-left: 4px solid var(--theme-color);
      padding: 10px 15px;
      margin: 16px 0;
      background-color: rgba(var(--theme-color-rgb), 0.05);
      border-radius: 0 6px 6px 0;

      p {
        margin: 8px 0;
      }
    }

    :deep(code) {
      font-family: monospace;
      background-color: rgba(var(--theme-color-rgb), 0.1);
      padding: 2px 4px;
      border-radius: 4px;
      font-size: 0.9em;
    }

    :deep(pre) {
      background-color: rgba(var(--theme-color-rgb), 0.05);
      padding: 12px;
      border-radius: 6px;
      overflow-x: auto;
      margin: 16px 0;

      code {
        background-color: transparent;
        padding: 0;
      }
    }

    :deep(table) {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;

      th, td {
        border: 1px solid var(--border-color);
        padding: 8px 12px;
        text-align: left;
      }

      th {
        background-color: rgba(var(--theme-color-rgb), 0.05);
        font-weight: 600;
      }

      tr:nth-child(even) {
        background-color: rgba(var(--theme-color-rgb), 0.02);
      }
    }

    :deep(a.eztheme-btn) {
      display: inline-block;
      padding: 8px 16px;
      background-color: var(--theme-color);
      color: white;
      border-radius: 8px;
      margin: 10px 0;
      text-decoration: none;
      transition: all 0.3s ease;

      &:hover {
        background-color: var(--primary-color-hover);
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(var(--theme-color-rgb), 0.3);
      }
    }
  }
}

.notice-modal-footer {
  flex-shrink: 0;
  padding: 15px 20px;
  border-top: 1px solid var(--border-color);
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;

  .popup-action-btn {
    padding: 8px 20px;
    background-color: var(--theme-color);
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
    min-width: 120px;

    &.adaptive-btn {
      min-width: auto;
      padding: 8px 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    &:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 4px 10px rgba(var(--theme-color-rgb), 0.3);
    }

    &:disabled {
      opacity: 0.7;
      cursor: not-allowed;
      background-color: var(--secondary-text-color);
    }
  }
}

.popup-slide-enter-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.popup-slide-leave-active {
  transition: all 0.2s ease-out;
}

.popup-slide-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.98);
}

.popup-slide-leave-to {
  opacity: 0;
  transform: scale(0.95);
}


@media (max-width: 768px) {
  .notice-modal-overlay {
    padding: 15px;

    .notice-modal {
      max-width: 100%;
      height: min(620px, 75dvh, 100%);

      .notice-modal-header {
        padding: 15px;

        .popup-title {
          font-size: 16px;
        }
      }

      .notice-modal-content {
        padding: 15px;
      }

      .notice-modal-footer {
        padding: 12px 15px;

        .adaptive-btn {
          min-height: 44px;
          padding-inline: 12px;
        }
      }
    }
  }
}


.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-container {
  width: 90%;
  max-width: 400px;
  max-height: 90vh;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modal-card {
  background-color: var(--card-background);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.reset-traffic-modal {
  .modal-header {
    padding: 16px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border-color);

    h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      color: var(--text-color);
    }

    .close-button {
      background: none;
      border: none;
      font-size: 24px;
      color: var(--secondary-text-color);
      cursor: pointer;
      padding: 0;

      &:hover {
        color: var(--text-color);
      }
    }
  }

  .modal-body {
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;

    .warning-icon {
      margin-bottom: 16px;
      color: var(--warning-color);
    }

    .warning-text {
      font-size: 16px;
      line-height: 1.5;
      margin-bottom: 12px;
      text-align: center;
      color: var(--text-color);
    }

    .note-text {
      font-size: 14px;
      color: var(--secondary-text-color);
      text-align: center;
      margin-bottom: 0;
      padding: 8px 12px;
      background-color: rgba(var(--theme-color-rgb), 0.05);
      border-radius: 6px;
      width: 100%;
    }
  }

  .modal-footer {
    padding: 16px 20px;
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    border-top: 1px solid var(--border-color);

    button {
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;

      &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
        transform: none !important;
      }
    }

    .cancel-btn {
      background-color: transparent;
      border: 1px solid var(--border-color);
      color: var(--text-color);

      &:hover:not(:disabled) {
        background-color: rgba(0, 0, 0, 0.05);
      }
    }

    .confirm-btn {
      background-color: #f44336;
      color: white;
      border: none;

      &:hover:not(:disabled) {
        background-color: #e53935;
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(244, 67, 54, 0.3);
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


.loader-small {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top: 2px solid #fff;
  animation: spin 1s linear infinite;
  margin-right: 8px;
}


.loading-container {
  display: flex;
  align-items: center;
  justify-content: center;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}


@media (max-width: 768px) {
  .dashboard-container {
    padding: 0;
    .dashboard-card {
      padding: 14px;
      margin-bottom: 12px;
      .card-header { margin-bottom: 10px; }
      .card-header .card-title { font-size: 16px; }
    }
    .notice-card .notice-item {
      padding: 10px;
      .notice-title { font-size: 16px; margin-bottom: 6px; }
      .notice-footer { gap: 6px; }
    }
  }
}
</style>

<!-- 全局样式，不受scoped限制 -->
<style lang="scss">
@use '@/assets/styles/no-plan-card' as *;

.eztheme-btn {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 8px 16px !important;
  border-radius: 6px !important;
  font-size: 14px !important;
  background-color: rgba(var(--theme-color-rgb), 0.1) !important;
  color: var(--theme-color) !important;
  border: none !important;
  cursor: pointer !important;
  transition: all 0.2s ease !important;
  font-weight: 500 !important;
  margin: 8px 0 !important;
  text-decoration: none !important;
  border-bottom: none !important;
  text-align: center !important;
  box-shadow: none !important;
  border-color: transparent !important;
  width: auto !important;

  &:hover, &:active, &:focus, &:visited {
    background-color: rgba(var(--theme-color-rgb), 0.2) !important;
    transform: translateY(-1px) !important;
    box-shadow: none !important;
    border-bottom: none !important;
    text-decoration: none !important;
    color: var(--theme-color) !important;
    border-color: transparent !important;
  }

  &:active {
    transform: translateY(0) !important;
    box-shadow: none !important;
  }

  &:focus {
    outline: none !important;
    box-shadow: 0 0 0 2px rgba(var(--theme-color-rgb), 0.3) !important;
  }
}


a.eztheme-btn {
  background-image: none !important;
  background-repeat: no-repeat !important;
  background-position: initial !important;
  background-size: initial !important;
  text-decoration: none !important;
  border-bottom: none !important;

  &::after, &::before {
    display: none !important;
    content: none !important;
  }
}


</style>
