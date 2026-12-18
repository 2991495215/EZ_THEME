<template>
  <div ref="container" class="user-avatar-container" @keydown.esc.stop="closeMenu" @focusout="onFocusOut">
    <button ref="trigger" type="button" class="avatar-wrapper toolbar-menu-trigger" :aria-label="$t('menu.profile')"
            :aria-expanded="open" @click="open ? closeMenu() : open = true">
      <Transition name="toolbar-icon">
        <component :key="avatarKey" :is="avatarIcon || IconUser" :size="20" aria-hidden="true" />
      </Transition>
    </button>
    <Transition name="dropdown-fade">
      <div v-if="open" class="dropdown-menu toolbar-menu-panel">
        <template v-if="!choosing">
          <router-link class="menu-item toolbar-menu-item active" to="/profile" @click="closeMenu">
            <IconUser :size="18" />{{ $t('menu.profile') }}
          </router-link>
          <button ref="pickerTrigger" type="button" class="menu-item toolbar-menu-item" @click="showChoices(true)">
            <IconPhoto :size="18" />{{ $t('profile.avatar') }}
          </button>
          <button type="button" class="menu-item toolbar-menu-item logout-item" @click="closeMenu(); $emit('logout')">
            <IconLogout :size="18" />{{ $t('common.logoutText') }}
          </button>
        </template>
        <template v-else>
          <button type="button" class="menu-item toolbar-menu-item" :aria-label="$t('common.back')" @click="showChoices(false)">
            <IconArrowLeft :size="17" />{{ $t('profile.avatar') }}
          </button>
          <div class="avatar-choices">
            <button class="toolbar-menu-item" v-for="(icon, key) in choices" :key="key" type="button" :aria-pressed="avatarKey === key"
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
.menu-item svg { width: 24px; }
.logout-item { color: var(--danger-color, #ed5757); }
.avatar-choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;

  button {
    justify-content: center;
    min-width: 36px;
    height: 38px;
    padding: 0;
  }
}
</style>
