<script setup>
import { shallowRef, ref, onMounted, provide } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import ViewTransition from './components/ViewTransition.vue'

const brawlStat  = shallowRef(null)
const mapping    = shallowRef(null)
const isLoading  = ref(true)
const errorMessage = ref('')
const timeframe = ref('daily')
provide('timeframe', timeframe)

//代管，但快取會保留一天，要想辦法清
//const STAT_URL    = 'https://cdn.jsdelivr.net/gh/PySong01/brawl-data@main/stat/brawl_stat_latest.json'
//const MAPPING_URL = 'https://cdn.jsdelivr.net/gh/PySong01/brawl-data@main/mapping.json'
const STAT_URL    = 'https://raw.githubusercontent.com/PySong01/brawl-data/main/stat/brawl_stat_latest.json'
const MAPPING_URL = 'https://raw.githubusercontent.com/PySong01/brawl-data/main/mapping.json'


onMounted(async () => {
  try {
    const [statRes, mappingRes] = await Promise.all([
      fetch(STAT_URL),
      fetch(MAPPING_URL),
    ])
    if (!statRes.ok || !mappingRes.ok) throw new Error('資料載入失敗')
    const [statData, mappingData] = await Promise.all([
      statRes.json(),
      mappingRes.json(),
    ])
    brawlStat.value = statData
    mapping.value   = mappingData
  } catch (error) {
    console.error(error)
    errorMessage.value = '無法載入數據，請稍後再試。'
  } finally {
    isLoading.value = false
  }
})

provide('brawlStat', brawlStat)
provide('mapping',   mapping)

const route = useRoute()
const navLinks = [
  { to: '/',         label: '📊 全域總覽' },
  { to: '/brawlers', label: '🦸 英雄圖鑑' },
  { to: '/maps',     label: '🗺️ 地圖分析' },
]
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
            <RouterLink
              v-for="link in navLinks"
              :key="link.to"
              :to="link.to"
              class="px-3 py-2 rounded-md text-sm font-bold transition-all whitespace-nowrap"
              :class="route.path === link.to
                ? 'bg-gray-900 text-white shadow-inner'
                : 'text-gray-400 hover:bg-gray-700 hover:text-white'"
            >
              {{ link.label }}
            </RouterLink>
          </div>
        </div>
      </div>
    </nav>

    <main class="flex-grow max-w-6xl mx-auto w-full p-4 md:p-8">

      <!-- 載入中 -->
      <div v-if="isLoading" class="w-full space-y-12 animate-pulse pt-4">
        <div class="h-6 bg-gray-800 rounded-md w-48 mx-auto mb-8"></div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div class="bg-gray-800 rounded-2xl p-6 border border-gray-700 h-[500px]">
            <div class="h-8 bg-gray-700 rounded w-1/3 mb-6"></div>
            <div class="space-y-4">
              <div v-for="i in 6" :key="i" class="h-12 bg-gray-750 rounded-lg"></div>
            </div>
          </div>
          <div class="bg-gray-800 rounded-2xl p-6 border border-gray-700 h-[500px]">
            <div class="h-8 bg-gray-700 rounded w-1/3 mb-6"></div>
            <div class="space-y-4">
              <div v-for="i in 6" :key="i" class="h-12 bg-gray-750 rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 錯誤 -->
      <div v-else-if="errorMessage" class="bg-red-900/30 border border-red-500 text-red-300 p-6 rounded-xl text-center font-bold shadow-lg">
        {{ errorMessage }}
      </div>

      <!-- 正常顯示 -->
      <RouterView v-else v-slot="{ Component, route: currentRoute }">
        <ViewTransition
          :transition-key="currentRoute.path"
          appear
        >
          <KeepAlive>
            <component
              :is="Component"
              :key="currentRoute.path"
            />
          </KeepAlive>
        </ViewTransition>
      </RouterView>

    </main>
  </div>
</template>
