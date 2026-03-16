<script setup>
import { inject, computed } from 'vue'

const brawlStat = inject('brawlStat')
const mapping   = inject('mapping')

const getBrawlerName = (id) => {
  const entry = mapping.value?.brawler?.[String(id)]
  return entry?.name_zh || entry?.name_en || `ID: ${id}`
}

const getBrawlerImage = (id) => {
  return mapping.value?.brawler?.[String(id)]?.image || null
}

const daily = computed(() => brawlStat.value?.daily)
</script>

<template>
  <div class="space-y-8 md:space-y-12">

    <header class="text-center">
      <p class="text-gray-500 text-xs md:text-sm font-medium bg-gray-800 inline-block px-4 py-1 rounded-full border border-gray-700">
        ⏱️ 數據同步時間：{{ new Date(brawlStat.update_time).toLocaleString() }}
      </p>
    </header>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8">

      <!-- 今日勝率 Top 15 -->
      <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700">
        <h2 class="text-xl md:text-2xl font-bold text-green-400 mb-6 flex items-center gap-2">🏆 今日勝率 Top 15</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            v-for="(brawler, index) in daily.top_win_rates"
            :key="brawler.brawler_id"
            class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-gray-500 transition-colors"
          >
            <div class="flex items-center gap-2">
              <span class="text-gray-500 w-5 text-sm">{{ index + 1 }}.</span>
              <img
                v-if="getBrawlerImage(brawler.brawler_id)"
                :src="getBrawlerImage(brawler.brawler_id)"
                class="w-8 h-8 rounded-full object-cover"
              />
              <span class="font-bold text-gray-200 text-sm">{{ getBrawlerName(brawler.brawler_id) }}</span>
            </div>
            <span class="text-green-400 font-black bg-green-900/30 px-2 py-1 rounded text-sm">{{ brawler.win_rate_pct }}%</span>
          </div>
        </div>
      </section>

      <!-- 全服環境毒瘤 -->
      <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700">
        <h2 class="text-xl md:text-2xl font-bold text-red-400 mb-6 flex items-center gap-2">👿 全服環境毒瘤</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            v-for="(brawler, index) in daily.top_nemesis_brawlers"
            :key="brawler.enemy_brawler_id"
            class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-red-900/50 transition-colors"
          >
            <div class="flex items-center gap-2">
              <span class="text-gray-500 w-5 text-sm">{{ index + 1 }}.</span>
              <img
                v-if="getBrawlerImage(brawler.enemy_brawler_id)"
                :src="getBrawlerImage(brawler.enemy_brawler_id)"
                class="w-8 h-8 rounded-full object-cover"
              />
              <span class="font-bold text-gray-200 text-sm">{{ getBrawlerName(brawler.enemy_brawler_id) }}</span>
            </div>
            <span class="text-red-400 font-black bg-red-900/30 px-2 py-1 rounded text-sm shadow-inner">威脅度: {{ brawler.nemesis_count }}</span>
          </div>
        </div>
      </section>

    </div>
  </div>
</template>