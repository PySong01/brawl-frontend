<script setup>
import { inject, computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getReturnToPath } from '../router/navigation'

defineOptions({
  name: 'OverviewView',
})

const brawlStat = inject('brawlStat')
const mapping   = inject('mapping')
const route     = useRoute()
const router    = useRouter()

const winRateTimeframe = ref('daily')
const nemesisTimeframe = ref('daily')
const strengthTimeframe = ref('daily')
const pickRateTimeframe = ref('daily')

const getBrawlerName = (id) => {
  const entry = mapping.value?.brawler?.[String(id)]
  return entry?.name_zh || entry?.name_en || `ID: ${id}`
}

const getBrawlerImage = (id) => {
  return mapping.value?.brawler?.[String(id)]?.image || null
}

const topWinRates = computed(() =>
  brawlStat.value?.[winRateTimeframe.value]?.top_win_rates || []
)

const topNemesis = computed(() =>
  brawlStat.value?.[nemesisTimeframe.value]?.top_nemesis_brawlers || []
)

const topStrength = computed(() =>
  brawlStat.value?.[strengthTimeframe.value]?.top_strength_brawlers || []
)

const topPickRates = computed(() =>
  brawlStat.value?.[pickRateTimeframe.value]?.top_pick_rates || []
)

const validDays = computed(() => 
  brawlStat.value?.valid_days || 1
)

const openBrawler = (id) => {
  router.push({
    path: '/brawlers',
    query: {
      brawler: String(id),
      returnTo: getReturnToPath(route, router),
    },
  })
}
</script>

<template>
  <div class="flex flex-col gap-4 md:gap-5 h-auto md:h-[calc(100vh-8rem)] min-h-150">

    <header class="text-center shrink-0">
      <p class="text-gray-500 text-xs md:text-sm font-medium bg-gray-800 inline-block px-4 py-1 rounded-full border border-gray-700">
        ⏱️ 數據同步時間：{{ new Date(brawlStat.update_time).toLocaleString() }}
      </p>
    </header>

    <div class="grid grid-cols-1 md:grid-cols-2 md:grid-rows-2 gap-4 md:gap-5 flex-1 min-h-0">

      <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700 flex flex-col min-h-0">
        <div class="flex items-center mb-4 gap-2 shrink-0">
          <h2 class="text-xl md:text-2xl font-bold text-yellow-400 flex items-center gap-2 whitespace-nowrap">⚡ 強勢 Top 15</h2>
          <div class="flex gap-1 ml-auto">
            <button
              @click="strengthTimeframe = 'daily'"
              :class="strengthTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >今日</button>
            <button
              @click="strengthTimeframe = 'rolling_28d'"
              :class="strengthTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >{{ validDays }}天</button>
          </div>
        </div>
        <div class="overflow-y-auto flex-1 min-h-0 pr-1 space-y-2">
          <div
            v-for="(brawler, index) in topStrength"
            :key="brawler.brawler_id"
            @click="openBrawler(brawler.brawler_id)"
            class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-yellow-800/50 transition-colors cursor-pointer"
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
            <span class="text-yellow-400 font-black bg-yellow-900/30 px-2 py-1 rounded text-sm">{{ brawler.strength_score }}</span>
          </div>
        </div>
      </section>

      <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700 flex flex-col min-h-0">
        <div class="flex items-center mb-4 gap-2 shrink-0">
          <h2 class="text-xl md:text-2xl font-bold text-red-400 flex items-center gap-2 whitespace-nowrap">👿 全服環境毒瘤</h2>
          <div class="flex gap-1 ml-auto">
            <button
              @click="nemesisTimeframe = 'daily'"
              :class="nemesisTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >今日</button>
            <button
              @click="nemesisTimeframe = 'rolling_28d'"
              :class="nemesisTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >{{ validDays }}天</button>
          </div>
        </div>
        <div class="overflow-y-auto flex-1 min-h-0 pr-1 space-y-2">
          <div
            v-for="(brawler, index) in topNemesis"
            :key="brawler.enemy_brawler_id"
            @click="openBrawler(brawler.enemy_brawler_id)"
            class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-red-900/50 transition-colors cursor-pointer"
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

      <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700 flex flex-col min-h-0">
        <div class="flex items-center mb-4 gap-2 shrink-0">
          <h2 class="text-xl md:text-2xl font-bold text-blue-400 flex items-center gap-2 whitespace-nowrap">📊 出場率 Top 15</h2>
          <div class="flex gap-1 ml-auto">
            <button
              @click="pickRateTimeframe = 'daily'"
              :class="pickRateTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >今日</button>
            <button
              @click="pickRateTimeframe = 'rolling_28d'"
              :class="pickRateTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >{{ validDays }}天</button>
          </div>
        </div>
        <div class="overflow-y-auto flex-1 min-h-0 pr-1 space-y-2">
          <div
            v-for="(brawler, index) in topPickRates"
            :key="brawler.brawler_id"
            @click="openBrawler(brawler.brawler_id)"
            class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-blue-900/50 transition-colors cursor-pointer"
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
            <span class="text-blue-400 font-black bg-blue-900/30 px-2 py-1 rounded text-sm">{{ brawler.pick_rate_pct }}%</span>
          </div>
        </div>
      </section>

      <section class="bg-gray-800 rounded-2xl p-4 md:p-6 shadow-xl border border-gray-700 flex flex-col min-h-0">
        <div class="flex items-center mb-4 gap-2 shrink-0">
          <h2 class="text-xl md:text-2xl font-bold text-green-400 flex items-center gap-2 whitespace-nowrap">🏆 勝率 Top 15</h2>
          <div class="flex gap-1 ml-auto">
            <button
              @click="winRateTimeframe = 'daily'"
              :class="winRateTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >今日</button>
            <button
              @click="winRateTimeframe = 'rolling_28d'"
              :class="winRateTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap"
            >{{ validDays }}天</button>
          </div>
        </div>
        <div class="overflow-y-auto flex-1 min-h-0 pr-1 space-y-2">
          <div
            v-for="(brawler, index) in topWinRates"
            :key="brawler.brawler_id"
            @click="openBrawler(brawler.brawler_id)"
            class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-transparent hover:border-gray-500 transition-colors cursor-pointer"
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

    </div>
  </div>
</template>
