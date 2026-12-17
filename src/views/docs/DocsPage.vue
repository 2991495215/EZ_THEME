<template>

  <div class="docs-container">

    <!-- 域名授权验证提示 - 如果不需要域名授权功能，移除此组件即可 -->


    

    <div class="docs-inner" :aria-busy="loading">

      <!-- 欢迎卡片 -->

      <div v-if="false" class="dashboard-card welcome-card">

        <div class="card-header">

          <h2 class="card-title">{{ $t('docs.welcome.title') || '文档中心' }}</h2>

        </div>

        <div class="card-body">

          <p>{{ $t('docs.welcome.description') || '查找并阅读有关使用和配置的详细文档。' }}</p>

        </div>

      </div>

      

      <!-- 标题栏 -->

      <div class="docs-header">

        <h1 class="docs-title">{{ $t('docs.title') }}</h1>

        

        <!-- 搜索框 -->

        <div class="search-wrapper">

          <div class="search-input-wrapper">

            <IconSearch class="search-icon" :size="20" />

            <input 

              type="text" 

              v-model="searchQuery" 

              :placeholder="$t('docs.searchPlaceholder')" 

              class="search-input"

              @input="handleSearch"

            />

            <button v-if="searchQuery" @click="clearSearch" class="clear-button">

              <IconX :size="18" />

            </button>

          </div>

        </div>

      </div>



      <!-- 加载状态 -->

      <div v-if="loading && !hasDocuments" class="doc-category content-skeleton" role="status" :aria-label="$t('docs.loading')">
        <div class="category-title" aria-hidden="true">
          <div class="content-skeleton-block" style="width: 7rem; height: 1lh"></div>
        </div>
        <div class="doc-items" aria-hidden="true">
          <div v-for="i in 3" :key="i" class="doc-item">
            <div class="doc-info">
              <div class="doc-title content-skeleton-block" style="width: 65%; height: 1lh"></div>
              <div class="doc-date content-skeleton-block" style="width: 42%; height: 1lh"></div>
            </div>
            <div class="doc-action content-skeleton-block" style="width: 1rem; height: 1rem"></div>
          </div>
        </div>
      </div>



      <!-- 错误提示 -->

      <div v-if="error" class="docs-error">

        <IconAlertTriangle :size="48" class="error-icon" />

        <p>{{ error }}</p>

        <button class="retry-button" @click="fetchKnowledge">{{ $t('docs.retry') }}</button>

      </div>



      <!-- 文档列表 -->

      <div v-if="hasDocuments && Object.keys(filteredDocs).length > 0" class="docs-content">

        <!-- 遍历每个分类 -->

        <div v-for="(items, category) in filteredDocs" :key="category" class="doc-category">

          <h2 class="category-title">{{ category }}</h2>

          

          <div class="doc-items">

            <div v-for="item in items" :key="item.id" class="doc-item" role="link" tabindex="0" @keydown.enter="goToDocument(item.id)" @click="goToDocument(item.id)">

              <div class="doc-info">

                <h3 class="doc-title">{{ item.title }}</h3>

                <p class="doc-date">{{ $t('docs.lastUpdated') }}: {{ formatDate(item.updated_at) }}</p>

              </div>

              <div class="doc-action">

                <IconChevronRight :size="20" />

              </div>

            </div>

          </div>

        </div>

      </div>



      <!-- 空状态 - 增强版 -->

      <div v-else-if="!loading && !error" class="docs-empty">

        <IconFileSearch :size="48" class="empty-icon" />

        

        <!-- 根据搜索状态显示不同提示 -->

        <p v-if="searchQuery">{{ $t('docs.noSearchResults') }}</p>

        

        <!-- 无文档时的语言切换提示 -->

        <template v-else>

          <p>{{ $t('docs.noDocuments') }}</p>

          <div class="language-hint">

            <IconLanguage :size="20" class="language-icon" />

            <p class="hint-text">{{ $t('docs.languageHint', { currentLang: currentLanguage, alternateLang: alternateLanguage }) || `当前语言 ${currentLanguage} 暂无文档，请尝试切换到 ${alternateLanguage}` }}</p>

          </div>

        </template>

        

        <!-- 搜索清除按钮 -->

        <button v-if="searchQuery" @click="clearSearch" class="retry-button">{{ $t('docs.clearSearch') }}</button>

      </div>

    </div>

  </div>

</template>



<script setup name="DocsPage">
import { guestSnapshot } from '@/api/client/guestCache';

import { ref, computed, onMounted, onUnmounted, inject, watch } from 'vue';

import { useI18n } from 'vue-i18n';

import { useRouter } from 'vue-router';

import { 

  IconSearch, 

  IconX,

  IconChevronRight,

  IconAlertTriangle,

  IconFileSearch,

  IconLanguage

} from '@tabler/icons-vue';

import { fetchKnowledgeList } from '@/api/docs';




const { t, locale } = useI18n();

const router = useRouter();

const $toast = inject('$toast');



const loading = ref(true);

const error = ref('');

const documents = ref({});

const searchQuery = ref('');







const currentLanguage = computed(() => locale.value === 'zh-CN' ? '中文' : 'English');

const alternateLanguage = computed(() => locale.value === 'zh-CN' ? 'English' : '中文');



const hasDocuments = computed(() => {

  return documents.value && 

    typeof documents.value === 'object' && 

    Object.keys(documents.value).length > 0 &&

    Object.values(documents.value).some(items => 

      Array.isArray(items) && items.length > 0

    );

});



const filteredDocs = computed(() => {

  if (!searchQuery.value.trim()) {

    return documents.value || {};

  }



  if (!hasDocuments.value) {

    return {};

  }



  const query = searchQuery.value.toLowerCase();

  const filtered = {};



  Object.entries(documents.value).forEach(([category, items]) => {

    if (!Array.isArray(items)) return;

    

    const matchedItems = items.filter(item => 

      (item.title && item.title.toLowerCase().includes(query)) || 

      (category && category.toLowerCase().includes(query))

    );



    if (matchedItems.length > 0) {

      filtered[category] = matchedItems;

    }

  });



  return filtered;

});



const formatDate = (timestamp) => {

  const date = new Date(timestamp * 1000);

  return date.toLocaleDateString(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {

    year: 'numeric',

    month: 'short',

    day: 'numeric'

  });

};



const handleSearch = () => {

};



const clearSearch = () => {

  searchQuery.value = '';

};



const goToDocument = (id) => {

  router.push(`/docs/${id}`);

};



let listController;
let listSequence = 0;
const fetchKnowledge = async () => {

  listController?.abort();
  const controller = new AbortController();
  listController = controller;
  const sequence = ++listSequence;
  const snapshot = guestSnapshot('docs', locale.value);
  if (snapshot.value) documents.value = snapshot.value;
  loading.value = !snapshot.value;

  error.value = '';



  try {

    const result = await fetchKnowledgeList(locale.value, { signal: controller.signal });
    if (sequence !== listSequence) return;

    

    if (result && result.data) {

      snapshot.save(result.data);
      documents.value = result.data;

    } else {

      documents.value = {};

    }

  } catch (err) {
    if (sequence !== listSequence || controller.signal.aborted || err.code === 'ERR_CANCELED') return;

    console.error('Failed to fetch knowledge list:', err);

    error.value = err.response?.message || (err && err.message ? err.message : t('docs.unknownError'));

    

    if ($toast) {

      $toast.showToast.error(error.value);

    }

  } finally {

    if (sequence === listSequence) loading.value = false;

  }

};



onUnmounted(() => { listSequence += 1; listController?.abort(); });

watch(locale, () => {

  fetchKnowledge();

});



onMounted(() => {



  

  fetchKnowledge();

});

</script>



<style lang="scss" scoped>

.docs-container {

  padding: 1.25rem;

  padding-bottom: calc(1.25rem + 64px); 

  

  @media (min-width: 768px) {

    padding: 2rem;

    padding-bottom: 3rem; 

  }

}



.docs-inner {


  margin: 0 auto;

}





.dashboard-card {

  background-color: var(--card-background);

  border-radius: 12px;

  box-shadow: none;

  padding: 20px;

  margin-bottom: 24px;

  border: 1px solid var(--card-border-color, var(--border-color));

  transition: all 0.3s ease;

  position: relative;

  

  &:hover {

    box-shadow: none;

    border-color: var(--card-hover-border-color, rgba(var(--theme-color-rgb), 0.3));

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

  }

  

  .card-body {

    p {

      color: var(--text-muted);

      margin: 0;

      line-height: 1.5;

    }

  }

}



.welcome-card {

  margin-bottom: 10px;

}



.docs-header {

  margin-bottom: 2rem;

  

  .docs-title {

    font-size: 1.75rem;

    font-weight: 700;

    margin-bottom: 1.5rem;

    background: linear-gradient(45deg, var(--theme-color), var(--secondary-color));

    -webkit-background-clip: text;

    background-clip: text;

    -webkit-text-fill-color: transparent;

    display: inline-block;

  }

}



.search-wrapper {

  margin: 0 0 1.5rem;

}



.search-input-wrapper {

  position: relative;

  display: flex;

  align-items: center;

  width: 100%;
  min-height: 46px;
  border: 1px solid var(--card-border-color, var(--border-color));
  border-radius: 12px;
  background-color: var(--card-background);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:focus-within {
    border-color: var(--card-hover-border-color, var(--theme-color));
    background-color: var(--card-hover-background, var(--card-background));
  }

  

  .search-icon {

    position: absolute;

    left: 1rem;

    color: var(--text-muted);

    transition: color 0.2s ease;
    pointer-events: none;

  }

  &:focus-within .search-icon {
    color: var(--theme-color);
  }

  

  .search-input {

    width: 100%;

    height: 44px;
    padding: 0 2.75rem;

    border-radius: 11px;

    border: 0;

    background-color: transparent;

    color: var(--text-color);

    font-size: 0.95rem;
    line-height: 44px;

    transition: none;

    

    &:focus {

      outline: none;
      box-shadow: none;
      transform: none;

    }

    

    &::placeholder {

      color: var(--text-muted);

    }

  }

  

  .clear-button {

    position: absolute;

    right: 0.55rem;

    width: 30px;
    height: 30px;
    background: transparent;

    border: none;

    color: var(--text-muted);

    cursor: pointer;

    padding: 0;

    display: flex;

    align-items: center;

    justify-content: center;

    border-radius: 8px;

    transition: background-color 0.2s ease, color 0.2s ease;

    

    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.1);

      color: var(--theme-color);
      transform: none;

    }

  }

}



.docs-content {

  display: flex;

  flex-direction: column;

  gap: 2rem;


  width: 100%;

  margin: 0 auto;

}



.doc-category {

  .category-title {

    font-size: 1.3rem;

    font-weight: 600;

    margin-bottom: 1.25rem;

    padding-bottom: 0.75rem;

    border-bottom: 1px solid rgba(var(--theme-color-rgb), 0.1);

    color: var(--text-color);

  }

}







.doc-item {

  display: flex;

  align-items: center;

  padding: 1rem 1.25rem;

  border-radius: 12px;

  background-color: var(--card-background);

  cursor: pointer;

  transition: all 0.25s ease;

  box-shadow: none;

  border: 1px solid var(--card-border-color, var(--border-color));

  

  &:hover {

    transform: translateY(-2px);

    box-shadow: none;

    border-color: var(--card-hover-border-color, rgba(var(--theme-color-rgb), 0.3));

  }

  

  .doc-info {

    flex: 1;

    overflow: hidden;

    

    .doc-title {

      font-size: 1rem;

      font-weight: 600;

      margin-bottom: 0.35rem;

      color: var(--text-color);

      line-height: 1.4;

      overflow: hidden;

      text-overflow: ellipsis;

      display: -webkit-box;

      -webkit-line-clamp: 2;

      line-clamp: 2;

      -webkit-box-orient: vertical;

    }

    

    .doc-date {

      font-size: 0.8rem;

      color: var(--text-muted);

    }

  }

  

  .doc-action {

    color: var(--text-muted);

    margin-left: 1rem;

    transition: all 0.3s ease;

  }

  

  &:hover {

    .doc-action {

      color: var(--theme-color);

      transform: translateX(3px);

    }

  }

}




.docs-error, 

.docs-empty {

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

  

  .error-icon, 

  .empty-icon {

    color: var(--text-muted);

    opacity: 0.7;

  }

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

  backdrop-filter: blur(8px);

  -webkit-backdrop-filter: blur(8px);

  

  &:hover {

    transform: translateY(-2px);

    box-shadow: 0 10px 25px rgba(var(--theme-color-rgb), 0.35);

    background-color: rgba(var(--theme-color-rgb), 0.95);

  }

  

  &:active {

    transform: translateY(0);

    box-shadow: 0 5px 15px rgba(var(--theme-color-rgb), 0.3);

  }

}





.doc-items {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(286px, (100% - 2rem) / 3)), 1fr));
  gap: 1rem;
}

.language-hint {

  display: flex;

  align-items: center;

  margin-top: 0.5rem;

  padding: 0.75rem 1rem;

  background-color: rgba(var(--theme-color-rgb), 0.05);

  border-radius: 8px;

  border-left: 3px solid var(--theme-color);

  

  .language-icon {

    color: var(--theme-color);

    margin-right: 0.5rem;

    flex-shrink: 0;

  }

  

  .hint-text {

    font-size: 0.9rem;

    margin: 0;

    color: var(--text-color);

    line-height: 1.5;

  }

}

@media (max-width: 768px) {
  .docs-header {
    margin-bottom: 16px;
    .docs-title { display: none; }
    .search-wrapper { margin: 0; }
  }
}
@media (min-width: 769px) {
  .docs-inner .search-wrapper { max-width: 640px; width: 100%; }
}
</style> 
