<script setup>
// 1. 🌟 優化：引入 shallowRef 來取代 ref，大幅節省巨大 JSON 帶來的記憶體消耗
import { shallowRef, ref, onMounted, watch, computed } from 'vue'
import { brawlerNames, modeNames, mapNames, t } from './utils/mappings'

const metaData = shallowRef(null)
const isLoading = ref(true)
const errorMessage = ref('')

const currentTab = ref('overview')
const selectedBrawlerId = ref(null)

// 2. 🌟 優化：捨棄 raw.github，改用全球 CDN (jsDelivr) 加速讀取！
const API_URL = 'https://cdn.jsdelivr.net/gh/PySong01/brawl-stat/brawl_stat_latest.json'

// ==========================================
//  搜尋與防抖 (Debounce) 邏輯
// ==========================================
const searchQuery = ref('')      // 綁定輸入框的即時文字
const debouncedQuery = ref('')   // 真正用來過濾的文字 (延遲後)
let timeoutId = null

// 監聽 searchQuery 的變化，實作 300ms 防抖
watch(searchQuery, (newVal) => {
  clearTimeout(timeoutId)
  timeoutId = setTimeout(() => {
    debouncedQuery.value = newVal
  }, 300)
})

// 清除搜尋的便捷函式
const clearSearch = () => {
  searchQuery.value = ''
  debouncedQuery.value = ''
}

// ==========================================
//  利用 computed 進行高效快取運算
// ==========================================
const filteredBrawlers = computed(() => {
  const allBrawlers = metaData.value?.daily?.brawlers
  if (!allBrawlers) return {}

  const query = debouncedQuery.value.trim().toLowerCase()
  // 如果沒有輸入搜尋字串，直接回傳全部英雄
  if (!query) return allBrawlers

  // 如果有輸入，過濾出符合條件的英雄 (目前先用 ID 搜尋)
  const result = {}
  for (const [id, data] of Object.entries(allBrawlers)) {
    if (id.includes(query)) {
      result[id] = data
    }
  }
  return result
})

onMounted(async () => {
  try {
    const response = await fetch(API_URL)
    if (!response.ok) throw new Error('網路回應不成功，無法取得 CDN 資料')
    metaData.value = await response.json()
  } catch (error) {
    console.error(error)
    errorMessage.value = '無法載入 Meta 數據，請稍後再試。'
  } finally {
    // 為了讓你肉眼能看清楚骨架屏的美感，你可以把這裡加上 setTimeout 測試延遲
    // setTimeout(() => { isLoading.value = false }, 1500)
    isLoading.value = false
  }
})

const changeTab = (tabName) => {
  currentTab.value = tabName
  selectedBrawlerId.value = null
}
</script>

<template>
  <div class="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
    
    <nav class="bg-gray-800 border-b border-gray-700 sticky top-0 z-50 shadow-md">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          <div class="flex-shrink-0 font-black text-xl text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-600 tracking-wider">
            Brawl Meta
          </div>
          <div class="flex space-x-2 sm:space-x-4 overflow-x-auto">
            <button @click="changeTab('overview')" :class="[ currentTab === 'overview' ? 'bg-gray-900 text-white shadow-inner' : 'text-gray-400 hover:bg-gray-700 hover:text-white', 'px-3 py-2 rounded-md text-sm font-bold transition-all whitespace-nowrap' ]">
              📊 全域總覽
            </button>
            <button @click="changeTab('brawlers')" :class="[ currentTab === 'brawlers' ? 'bg-gray-900 text-white shadow-inner' : 'text-gray-400 hover:bg-gray-700 hover:text-white', 'px-3 py-2 rounded-md text-sm font-bold transition-all whitespace-nowrap' ]">
              🦸‍♂️ 英雄圖鑑
            </button>
            <button @click="changeTab('maps')" :class="[ currentTab === 'maps' ? 'bg-gray-900 text-white shadow-inner' : 'text-gray-400 hover:bg-gray-700 hover:text-white', 'px-3 py-2 rounded-md text-sm font-bold transition-all whitespace-nowrap' ]">
              🗺️ 地圖分析
            </button>
          </div>
        </div>
      </div>
    </nav>

    <main class="flex-grow max-w-6xl mx-auto w-full p-4 md:p-8">
      
      <div v-if="isLoading" class="w-full space-y-12 animate-pulse pt-4">
        <div class="h-6 bg-gray-800 rounded-md w-48 mx-auto mb-8"></div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div class="bg-gray-800 rounded-2xl p-6 border border-gray-700 h-[500px]">
            <div class="h-8 bg-gray-700 rounded w-1/3 mb-6"></div>
            <div class="space-y-4"><div v-for="i in 6" :key="i" class="h-12 bg-gray-750 rounded-lg"></div></div>
          </div>
          <div class="bg-gray-800 rounded-2xl p-6 border border-gray-700 h-[500px]">
            <div class="h-8 bg-gray-700 rounded w-1/3 mb-6"></div>
            <div class="space-y-4"><div v-for="i in 6" :key="i" class="h-12 bg-gray-750 rounded-lg"></div></div>
          </div>
        </div>
      </div>

      <div v-else-if="errorMessage" class="bg-red-900/30 border border-red-500 text-red-300 p-6 rounded-xl text-center font-bold shadow-lg">
        {{ errorMessage }}
      </div>
      
      <div v-else class="animate-fade-in">
        
        <div v-if="currentTab === 'overview'" class="space-y-8 md:space-y-12">
          <header class="text-center">
            <p class="text-gray-500 text-xs md:text-sm font-medium bg-gray-800 inline-block px-4 py-1 rounded-full border border-gray-700">
              ⏱️ 數據同步時間: {{ new Date(metaData.update_time).toLocaleString() }}
            </p>
          </header>

          <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8">
            <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700">
              <h2 class="text-xl md:text-2xl font-bold text-green-400 mb-6 flex items-center gap-2">🏆 今日勝率 Top 15</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div v-for="(brawler, index) in metaData.daily.top_win_rates" :key="brawler.brawler_id" class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-gray-500 transition-colors">
                  <span class="font-bold text-gray-200"><span class="text-gray-500 w-5 inline-block">{{ index + 1 }}.</span> ID: {{ brawler.brawler_id }}</span>
                  <span class="text-green-400 font-black bg-green-900/30 px-2 py-1 rounded">{{ brawler.win_rate_pct }}%</span>
                </div>
              </div>
            </section>

            <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700">
              <h2 class="text-xl md:text-2xl font-bold text-red-400 mb-6 flex items-center gap-2">👿 全服環境毒瘤</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div v-for="(brawler, index) in metaData.daily.top_nemesis_brawlers" :key="brawler.enemy_brawler_id" class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-red-900/50 transition-colors">
                  <span class="font-bold text-gray-200"><span class="text-gray-500 w-5 inline-block">{{ index + 1 }}.</span> ID: {{ brawler.enemy_brawler_id }}</span>
                  <span class="text-red-400 font-black bg-red-900/30 px-2 py-1 rounded shadow-inner">威脅度: {{ brawler.nemesis_count }}</span>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div v-else-if="currentTab === 'brawlers'">
          <div v-if="!selectedBrawlerId" class="animate-fade-in">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <h2 class="text-2xl md:text-3xl font-bold text-white">英雄圖鑑</h2>
              
              <div class="relative w-full sm:w-auto">
                <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">🔍</span>
                <input 
                  type="text" 
                  v-model="searchQuery"
                  placeholder="輸入英雄 ID 搜尋..." 
                  class="w-full sm:w-64 bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all shadow-inner"
                >
                <button 
                  v-if="searchQuery" 
                  @click="clearSearch"
                  class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                >
                  ✖️
                </button>
              </div>
            </div>
            
            <div v-if="Object.keys(filteredBrawlers).length > 0" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 md:gap-4">
              <div 
                v-for="(brawlerData, brawlerId) in filteredBrawlers" 
                :key="brawlerId" 
                @click="selectedBrawlerId = brawlerId" 
                class="bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-yellow-500 rounded-xl p-3 md:p-4 flex flex-col items-center justify-center cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-yellow-900/20 group"
              >
                <div class="w-10 h-10 md:w-14 md:h-14 bg-gray-700 group-hover:bg-gray-600 rounded-full mb-2 md:mb-3 flex items-center justify-center text-xs font-bold text-gray-400 transition-colors">
                  ID
                </div>
                <span class="text-xs md:text-sm font-bold text-gray-300 group-hover:text-yellow-400 transition-colors">{{ brawlerId }}</span>
              </div>
            </div>

            <div v-else class="flex flex-col items-center justify-center py-20 bg-gray-800/50 rounded-2xl border border-gray-700 border-dashed">
              <div class="text-6xl mb-4 opacity-50">🤷‍♂️</div>
              <h3 class="text-xl font-bold text-gray-300 mb-2">找不到符合的英雄</h3>
              <p class="text-gray-500 mb-6 text-sm">請確認您輸入的 ID 是否正確，或嘗試其他關鍵字。</p>
              <button 
                @click="clearSearch"
                class="px-6 py-2 bg-yellow-600 hover:bg-yellow-500 text-gray-900 font-black rounded-lg transition-colors shadow-lg"
              >
                清除搜尋條件
              </button>
            </div>
          </div>

          <div v-else class="animate-fade-in">
            <div class="flex flex-col md:flex-row md:items-center gap-4 mb-6 border-b border-gray-700 pb-4">
              <button @click="selectedBrawlerId = null" class="self-start bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 border border-gray-600 shadow-sm">
                ⬅️ 返回列表
              </button>
              <h2 class="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-200">
                英雄 ID: {{ selectedBrawlerId }}
              </h2>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
              <section class="bg-gray-800 rounded-2xl p-5 md:p-6 border border-gray-700 shadow-xl">
                <h3 class="text-lg md:text-xl font-bold text-blue-400 mb-4 flex items-center gap-2">🗺️ 最佳發揮地圖</h3>
                <ul class="space-y-2 md:space-y-3">
                  <li v-for="(mapStat, index) in metaData.daily.brawlers[selectedBrawlerId].top_maps" :key="index" class="bg-gray-750/50 p-3 rounded-lg border border-gray-600 flex justify-between items-center hover:bg-gray-700 transition-colors">
                    <span class="font-bold text-gray-200 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                      <span class="text-gray-500 text-xs uppercase tracking-wider">[{{ mapStat.mode }}]</span>
                      <span class="text-sm md:text-base">{{ mapStat.map }}</span>
                    </span>
                    <span class="text-blue-300 bg-blue-900/30 px-2 py-1 rounded text-xs md:text-sm font-bold whitespace-nowrap border border-blue-800/50">
                      勝率: {{ mapStat.map_win_pct }}%
                    </span>
                  </li>
                </ul>
              </section>

              <section class="bg-gray-800 rounded-2xl p-5 md:p-6 border border-gray-700 shadow-xl">
                <h3 class="text-lg md:text-xl font-bold text-red-400 mb-4 flex items-center gap-2">☠️ 致命天敵</h3>
                <ul class="space-y-2 md:space-y-3">
                  <li v-for="(counter, index) in metaData.daily.brawlers[selectedBrawlerId].top_counters" :key="index" class="bg-gray-750/50 p-3 rounded-lg border border-gray-600 flex justify-between items-center hover:bg-gray-700 transition-colors">
                    <span class="font-bold text-gray-200 text-sm md:text-base">ID: {{ counter.enemy_brawler_id }}</span>
                    <span class="text-red-400 font-bold bg-red-900/30 px-2 py-1 rounded text-xs md:text-sm whitespace-nowrap border border-red-800/50">
                      額外風險: +{{ counter.excess_risk_pct }}%
                    </span>
                  </li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<style>
/* 補上淡入動畫，讓畫面切換時更滑順 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fadeIn 0.3s ease-out forwards;
}
</style>