<template>
  <div ref="container" class="user-avatar-container" @keydown.esc.stop="closeMenu" @focusout="onFocusOut">
    <button ref="trigger" type="button" class="avatar-wrapper" :aria-label="$t('menu.profile')"
            :aria-expanded="open" @click="open ? closeMenu() : open = true">
      <component :is="avatarIcon || IconUser" :size="20" aria-hidden="true" />
    </button>
    <Transition name="dropdown-fade">
      <div v-if="open" class="dropdown-menu">
        <template v-if="!choosing">
          <router-link class="menu-item" to="/profile" @click="closeMenu">
            <IconUser :size="18" />{{ $t('menu.profile') }}
          </router-link>
          <button ref="pickerTrigger" type="button" class="menu-item" @click="showChoices(true)">
            <IconPhoto :size="18" />{{ $t('profile.avatar') }}
          </button>
          <button type="button" class="menu-item logout-item" @click="closeMenu(); $emit('logout')">
            <IconLogout :size="18" />{{ $t('common.logoutText') }}
          </button>
        </template>
        <template v-else>
          <button type="button" class="menu-item" :aria-label="$t('common.back')" @click="showChoices(false)">
            <IconArrowLeft :size="17" />{{ $t('profile.avatar') }}
          </button>
          <div class="avatar-choices">
            <button v-for="(icon, key) in choices" :key="key" type="button" :aria-pressed="avatarKey === key"
                    :aria-label="$t('profile.avatarChoices.' + key)" @click="avatarKey = key; closeMenu()">
              <component :is="icon" :size="22" />
            </button>
          </div>
        </template>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { inject, nextTick, ref } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { IconUser, IconPhoto, IconLogout, IconArrowLeft } from '@tabler/icons-vue';

defineEmits(['logout']);
const avatarKey = inject('avatarKey');
const avatarIcon = inject('avatarIcon');
const choices = { default: IconUser, ...inject('avatarChoices') };
const container = ref(null);
const trigger = ref(null);
const pickerTrigger = ref(null);
const open = ref(false);
const choosing = ref(false);

function closeMenu() {
  if (container.value?.contains(document.activeElement)) trigger.value.focus({ preventScroll: true });
  open.value = false;
  choosing.value = false;
}
function onFocusOut(event) {
  if (event.relatedTarget && !container.value.contains(event.relatedTarget)) closeMenu();
}
async function showChoices(visible) {
  choosing.value = visible;
  await nextTick();
  const target = visible ? container.value?.querySelector('[aria-pressed=true]') : pickerTrigger.value;
  target?.focus({ preventScroll: true });
}
onClickOutside(container, closeMenu);
</script>

<style lang="scss" scoped>
.user-avatar-container { position: relative; }
button, .menu-item {
  display: flex;
  align-items: center;
  border: 0;
  background: transparent;
  color: var(--text-color);
  font: inherit;
  cursor: pointer;
}
.avatar-wrapper, .avatar-choices button {
  width: 38px;
  height: 38px;
  padding: 0;
  justify-content: center;
  border-radius: 50%;
  color: var(--accent-ink, var(--theme-color));
}
.avatar-wrapper, .avatar-choices [aria-pressed=true] {
  background: rgba(var(--theme-color-rgb), .1);
  border: 1px solid rgba(var(--theme-color-rgb), .3);
}
.dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 200;
  box-sizing: border-box;
  width: 154px;
  padding: 6px;
  border-radius: 12px;
  background: rgba(var(--card-background-rgb), .9);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  border: 1px solid var(--border-color);
  display: grid;
  gap: 4px;
  overflow: hidden;
  :focus-visible { outline-offset: -3px; }
}
.menu-item {
  width: 100%;
  box-sizing: border-box;
  min-height: 42px;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 14px;
  text-decoration: none;
}
.avatar-wrapper[aria-expanded=true] { border-color: var(--theme-color); }
.menu-item:hover, .avatar-choices button:hover { background: rgba(var(--theme-color-rgb), .1); }
.menu-item[aria-current=page], .avatar-choices button[aria-pressed=true] {
  background: rgba(var(--theme-color-rgb), .2);
  color: var(--accent-ink, var(--theme-color));
  font-weight: 500;
}
.logout-item {
  color: var(--danger-color, #ed5757);
  &:hover, &:focus-visible { background: rgba(245, 108, 108, .12); }
}
.avatar-choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  justify-items: center;
  row-gap: 4px;
  padding-block: 0 4px;
}
</style>
