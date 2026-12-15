<template>
  <div class="more-container">
    <div class="more-inner">
      <header class="more-intro">
        <h1 class="more-heading">{{ t('menu.more') }}</h1>
        <p>{{ t('pageIntro.More') }}</p>
      </header>
      <div class="more-grid">
        <component v-for="item in items" :key="item.id"
          :is="item.path ? 'router-link' : 'a'" class="more-link" :style="{ '--accent': item.color }"
          v-bind="item.path ? { to: { path: item.path, state: { fromMore: true } } } : { href: item.url }" :target="item.openInNewTab ? '_blank' : undefined"
          :rel="item.openInNewTab ? 'noopener noreferrer' : undefined">
          <span class="more-icon" aria-hidden="true">
            <span v-if="item.svgIcon" class="custom-icon" v-html="item.svgIcon"></span>
            <component v-else :is="item.icon" :size="22" :stroke-width="1.8" />
          </span>
          <span class="more-copy">
            <strong>{{ item.title }}</strong>
            <span v-if="item.description">{{ item.description }}</span>
          </span>
          <span class="more-arrow" aria-hidden="true">
            <component :is="item.path ? IconChevronRight : IconArrowUpRight" :size="16" />
          </span>
        </component>
      </div>
    </div>
  </div>
</template>

<script setup name="MoreOptions">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useMediaQuery } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import {
  IconFileText, IconShoppingCart, IconUser, IconDevices, IconSettings, IconTicket,
  IconLogout, IconBrandTelegram, IconBrandGithub, IconBrandDiscord, IconBrandTwitter,
  IconMailForward, IconChevronRight, IconServer, IconMessages, IconChartBar, IconWallet,
  IconUserPlus, IconArrowUpRight, IconReceipt, IconHeadset
} from '@tabler/icons-vue';
import { TRAFFICLOG_CONFIG, isXiaoV2board, MORE_PAGE_CONFIG, NAVIGATION_CONFIG } from '@/utils/baseConfig';

const { t } = useI18n();
const router = useRouter();
const mobileTickets = useMediaQuery('(max-width: 904px)');
const topNav = [NAVIGATION_CONFIG?.thirdNavItem || 'invite', NAVIGATION_CONFIG?.fourthNavItem];
const customIcons = {
  IconFileText, IconShoppingCart, IconUser, IconDevices, IconSettings, IconTicket,
  IconLogout, IconBrandTelegram, IconBrandGithub, IconBrandDiscord, IconBrandTwitter,
  IconMailForward, IconChevronRight, IconServer, IconMessages, IconChartBar, IconWallet, IconUserPlus
};

const items = computed(() => {
  const link = (id, icon, color, title, path = '/' + id) => ({
    id, path, icon, color, title: t(title), description: t('pageIntro.' + router.resolve(path).name)
  });
  const custom = MORE_PAGE_CONFIG.enableCustomCards ? MORE_PAGE_CONFIG.customCards.map(card => ({
    ...card, icon: customIcons[card.icon] || IconArrowUpRight, color: '#7755ed'
  })) : [];
  return [
    link('nodes', IconServer, '#1477ee', 'menu.nodes'),
    link('orders', IconReceipt, '#db650c', 'menu.orders'),
    TRAFFICLOG_CONFIG.enableTrafficLog && link('traffic', IconChartBar, '#009764', 'menu.traffic', '/trafficlog'),
    isXiaoV2board() && link('wallet', IconWallet, '#7654ef', 'menu.wallet', '/wallet/deposit'),
    link('invite', IconUserPlus, '#7654ef', 'menu.invite'),
    link('docs', IconFileText, '#087f96', 'menu.docs'),
    link('tickets', IconHeadset, '#3665de', 'menu.tickets', mobileTickets.value ? '/mobile/tickets' : '/tickets'),
    link('profile', IconUser, '#3665de', 'menu.profile'),
    ...custom
  ].filter(item => item && (!item.path || !topNav.includes(item.id)));
});
</script>

<style scoped lang="scss">
.more-container { padding: 16px 20px 40px; }
.more-inner { max-width: 1200px; margin-inline: auto; }
.more-intro {
  h1 { margin: 0; font-size: 25px; line-height: 32px; font-weight: 700; }
  p { margin: 3px 0 22px; font-size: 13px; line-height: 19px; color: var(--secondary-text-color); }
}
@media (min-width: 1100px) {
  // Keep one heading in the page flow as the rail opens into the top gutter.
  .more-intro { height: 90px; }
  :global(.side-open .more-intro) { margin-top: -90px; }
  @media (prefers-reduced-motion: no-preference) {
    .more-intro { transition: margin-top 300ms cubic-bezier(.2,.8,.2,1); }
  }
}
.more-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.more-link {
  --ink: var(--accent);
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 84px;
  padding: 16px 18px;
  border-radius: 20px;
  border: 1px solid rgba(var(--text-color-rgb), .075);
  background: radial-gradient(ellipse at 100% 0%, color-mix(in srgb, var(--accent) 6%, transparent), transparent 47%), var(--card-background);
  box-shadow: 0 2px 5px rgba(20, 35, 65, .07);
  text-decoration: none;
  color: var(--text-color);
  &:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
  @media (hover: hover) {
    &:hover {
      border-color: color-mix(in srgb, var(--ink) 36%, transparent);
      box-shadow: 0 8px 20px rgba(20, 35, 65, .09);
      .more-arrow { background: color-mix(in srgb, var(--ink) 12%, transparent); color: var(--ink); }
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    transition: transform 240ms var(--motion-out), box-shadow 240ms ease, border-color 240ms ease;
    @media (hover: hover) { &:hover { transform: translateY(-2px); } }
    &:active { transform: scale(.985); }
  }
}
:global(body.dark-theme .more-link) { --ink: color-mix(in srgb, var(--accent) 65%, white); }
.more-icon, .more-arrow { display: grid; place-items: center; flex-shrink: 0; }
.more-icon {
  width: 46px; height: 46px; border-radius: 14px;
  color: var(--ink);
  border: 1px solid color-mix(in srgb, var(--ink) 20%, transparent);
  background: color-mix(in srgb, var(--ink) 10%, transparent);
}
.custom-icon :deep(svg) { display: block; width: 22px; height: 22px; }
.more-copy {
  flex: 1; min-width: 0; overflow-wrap: anywhere;
  strong { display: block; font-size: 16px; font-weight: 650; }
  span { display: block; margin-top: 2px; font-size: 13px; line-height: 1.5; color: var(--secondary-text-color); }
}
.more-arrow {
  width: 30px; height: 30px; border-radius: 50%;
  background: rgba(var(--text-color-rgb), .04); color: var(--secondary-text-color);
}
@media (max-width: 1100px) { .more-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 740px) {
  .more-container { padding: 8px 12px 72px; }
  .more-intro h1 { font-size: 23px; }
  .more-intro p { margin: 3px 0 16px; font-size: 13px; }
  .more-grid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .more-link { min-height: 68px; padding: 12px 14px; gap: 12px; border-radius: 16px; }
  .more-copy span { font-size: 12px; }
  .more-icon { width: 40px; height: 40px; border-radius: 12px; }
}
</style>
