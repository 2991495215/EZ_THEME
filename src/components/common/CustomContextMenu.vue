<template>
  <transition name="context-menu">
    <div 
      v-if="show" 
      ref="menu"
      class="custom-context-menu" 
      :style="{ top: position.y + 'px', left: position.x + 'px' }"
      @click.stop
    >
      <div class="menu-items">
        <div class="menu-item" @click="handleRefresh">
          <div class="menu-icon">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 4v6h-6"></path>
              <path d="M1 20v-6h6"></path>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
          </div>
          <div class="menu-text">{{ $t('contextMenu.refresh') }}</div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { ref, nextTick, onMounted, onUnmounted } from 'vue';

export default {
  name: 'CustomContextMenu',
  setup() {
    const menu = ref(null);
    const show = ref(false);
    const position = ref({ x: 0, y: 0 });
    const handleContextMenu = async (event) => {
      event.preventDefault();
      
      show.value = true;
      await nextTick();
      if (!show.value || !menu.value) return;

      position.value = {
        x: Math.max(0, Math.min(event.clientX, window.innerWidth - menu.value.offsetWidth)),
        y: Math.max(0, Math.min(event.clientY, window.innerHeight - menu.value.offsetHeight))
      };
      
      setTimeout(() => {
        const menuItems = document.querySelectorAll('.menu-item');
        menuItems.forEach((item, index) => {
          setTimeout(() => {
            item.classList.add('appear');
          }, index * 50);
        });
      }, 50);
    };
    
    const handleClickOutside = () => {
      if (show.value) {
        show.value = false;
        
        const menuItems = document.querySelectorAll('.menu-item');
        menuItems.forEach(item => {
          item.classList.remove('appear');
        });
      }
    };
    
    const handleRefresh = () => window.location.reload();

    onMounted(() => {
      document.addEventListener('contextmenu', handleContextMenu);
      document.addEventListener('click', handleClickOutside);
      window.addEventListener('resize', handleClickOutside);
      window.addEventListener('scroll', handleClickOutside);
    });
    
    onUnmounted(() => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('resize', handleClickOutside);
      window.removeEventListener('scroll', handleClickOutside);
    });
    
    return {
      menu,
      show,
      position,
      handleRefresh
    };
  }
};
</script>

<style lang="scss" scoped>
.custom-context-menu {
  position: fixed;
  z-index: 1000;
  min-width: 180px;
  background-color: rgba(var(--card-background-rgb), 0.6);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1), 0 5px 10px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(var(--theme-color-rgb), 0.1);
  padding: 8px;
  transform-origin: top left;
}

.menu-items {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  opacity: 0;
  transform: translateY(10px);
  
  &.appear {
    opacity: 1;
    transform: translateY(0);
  }
  
  &:hover {
    background-color: rgba(var(--theme-color-rgb), 0.1);
    
    .menu-icon {
      color: var(--theme-color);
      transform: scale(1.1);
    }
  }
  
  &:active {
    background-color: rgba(var(--theme-color-rgb), 0.2);
    transform: scale(0.98);
  }
}

.menu-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  margin-right: 12px;
  background-color: rgba(var(--theme-color-rgb), 0.08);
  color: var(--text-color);
  transition: all 0.3s ease;
}

.menu-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
}


.context-menu-enter-active,
.context-menu-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.context-menu-enter-from,
.context-menu-leave-to {
  transform: scale(0.95);
  opacity: 0;
}


:deep(.dark-theme) {
  .custom-context-menu {
    background-color: rgba(30, 30, 32, 0.8);
    border-color: rgba(255, 255, 255, 0.05);
  }
  
  .menu-icon {
    background-color: rgba(255, 255, 255, 0.05);
  }
}
</style> 