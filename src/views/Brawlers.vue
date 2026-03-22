<script setup>
import { inject, ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getReturnToPath } from '../router/navigation'
import ViewTransition from '../components/ViewTransition.vue'

defineOptions({
  name: 'BrawlersView',
})

const brawlStat = inject('brawlStat')
const mapping   = inject('mapping')

const searchQuery       = ref('')
const debouncedQuery    = ref('')
const mapsTimeframe     = ref('daily')
const countersTimeframe = ref('daily')
const route             = useRoute()
const router            = useRouter()

const FALLBACK_RARITY_ORDER = {
  'starting brawler': 0,
  starter: 0,
  'trophy road': 1,
  trophyroad: 1,
  rare: 2,
  'super rare': 3,
  epic: 4,
  mythic: 5,
  legendary: 6,
  'ultra legendary': 7,
  chromatic: 8,
}

const RARITY_LABELS = {
  'starting brawler': '初始英雄',
  starter: '初始英雄',
  'trophy road': '榮耀之路',
  trophyroad: '榮耀之路',
  rare: '稀有',
  'super rare': '超稀有',
  epic: '史詩',
  mythic: '神話',
  legendary: '傳奇',
  'ultra legendary': '至尊傳奇',
  chromatic: '彩虹',
}

let timeoutId = null
watch(searchQuery, (val) => {
  clearTimeout(timeoutId)
  timeoutId = setTimeout(() => { debouncedQuery.value = val }, 300)
})

const clearSearch = () => {
  searchQuery.value    = ''
  debouncedQuery.value = ''
}

const getBrawlerName = (id) => {
  const entry = mapping.value?.brawler?.[String(id)]
  return entry?.name_zh || entry?.name_en || `ID: ${id}`
}

const getBrawlerImage = (id) => {
  return mapping.value?.brawler?.[String(id)]?.image || null
}

const getBrawlerRarity = (id) => {
  return mapping.value?.brawler?.[String(id)]?.rarity || null
}

const getBrawlerRarityRank = (id) => {
  const entry = mapping.value?.brawler?.[String(id)]
  if (Number.isFinite(entry?.rarity_rank)) {
    return entry.rarity_rank
  }

  const normalizedRarity = entry?.rarity?.trim().toLowerCase()
  if (!normalizedRarity) {
    return Number.MAX_SAFE_INTEGER
  }

  return FALLBACK_RARITY_ORDER[normalizedRarity] ?? Number.MAX_SAFE_INTEGER
}

const getBrawlerRarityLabel = (id) => {
  const rarity = getBrawlerRarity(id)
  if (!rarity) {
    return '未分類'
  }

  const normalizedRarity = rarity.trim().toLowerCase()
  return RARITY_LABELS[normalizedRarity] || rarity
}

const getModeName = (mode) => {
  return mapping.value?.mode?.[mode]?.name_zh || mode
}

const getMapName = (mapKey) => {
  return mapping.value?.map?.[mapKey]?.name_zh || mapKey
}

const normalizeQueryValue = (value) => {
  if (Array.isArray(value)) {
    return value[0] ? String(value[0]) : null
  }
  return value ? String(value) : null
}

const selectedBrawlerId = computed(() =>
  normalizeQueryValue(route.query.brawler),
)

const returnTo = computed(() =>
  normalizeQueryValue(route.query.returnTo),
)

const openBrawler = (id) => {
  const nextBrawlerId = String(id)
  if (selectedBrawlerId.value === nextBrawlerId) {
    return
  }

  router.push({
    path: '/brawlers',
    query: {
      brawler: nextBrawlerId,
      returnTo: getReturnToPath(route, router),
    },
  })
}

const openMap = (mode, map) => {
  router.push({
    path: '/maps',
    query: {
      timeframe: mapsTimeframe.value,
      mode,
      map,
      returnTo: getReturnToPath(route, router),
    },
  })
}

const goBack = () => {
  if (returnTo.value) {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }

    router.push(returnTo.value)
    return
  }

  router.push({ path: '/brawlers' })
}

const validDays = computed(() => 
  brawlStat.value?.valid_days || 1
)

// 英雄列表永遠從 daily 的 brawlers 取 key，只是顯示資料時按 timeframe 切換
const allBrawlers = computed(() => brawlStat.value?.daily?.brawlers || {})

const sortedBrawlerIds = computed(() =>
  Object.keys(allBrawlers.value).sort((idA, idB) => {
    const rankDiff = getBrawlerRarityRank(idA) - getBrawlerRarityRank(idB)
    if (rankDiff !== 0) {
      return rankDiff
    }

    return Number(idA) - Number(idB)
  }),
)

const filteredBrawlerIds = computed(() => {
  const query = debouncedQuery.value.trim().toLowerCase()
  if (!query) return sortedBrawlerIds.value

  return sortedBrawlerIds.value.filter((id) => {
    const name   = getBrawlerName(id).toLowerCase()
    const nameEn = (mapping.value?.brawler?.[id]?.name_en || '').toLowerCase()
    return name.includes(query) || nameEn.includes(query) || id.includes(query)
  })
})

const groupedBrawlerSections = computed(() => {
  const sections = []
  const sectionByKey = new Map()

  for (const id of filteredBrawlerIds.value) {
    const rarityRank = getBrawlerRarityRank(id)
    const rarityLabel = getBrawlerRarityLabel(id)
    const sectionKey = `${rarityRank}:${rarityLabel}`

    if (!sectionByKey.has(sectionKey)) {
      const section = {
        key: sectionKey,
        label: rarityLabel,
        rank: rarityRank,
        brawlerIds: [],
      }
      sectionByKey.set(sectionKey, section)
      sections.push(section)
    }

    sectionByKey.get(sectionKey).brawlerIds.push(id)
  }

  return sections
})

const selectedBrawlerMaps = computed(() =>
  brawlStat.value?.[mapsTimeframe.value]?.brawlers?.[selectedBrawlerId.value]?.top_maps || []
)

const selectedBrawlerCounters = computed(() =>
  brawlStat.value?.[countersTimeframe.value]?.brawlers?.[selectedBrawlerId.value]?.top_counters || []
)

const brawlersViewKey = computed(() =>
  selectedBrawlerId.value ? `detail:${selectedBrawlerId.value}` : 'list'
)
</script>

<template>
  <ViewTransition :transition-key="brawlersViewKey">
    <div>

      <!-- 英雄列表 -->
      <div v-if="!selectedBrawlerId">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 class="text-2xl md:text-3xl font-bold text-white">英雄圖鑑</h2>
          <div class="relative w-full sm:w-auto">
            <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">🔍</span>
            <input
              type="text"
              v-model="searchQuery"
              placeholder="輸入英雄名稱搜尋..."
              class="w-full sm:w-64 bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all shadow-inner"
            />
            <button
              v-if="searchQuery"
              @click="clearSearch"
              class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
            >✖️</button>
          </div>
        </div>

        <div v-if="groupedBrawlerSections.length > 0" class="space-y-8">
          <section
            v-for="section in groupedBrawlerSections"
            :key="section.key"
            class="rounded-2xl border border-gray-700 bg-gray-800/60 p-4 md:p-5 shadow-xl"
          >
            <div class="mb-4 flex items-center justify-between border-b border-gray-700 pb-3">
              <div>
                <h3 class="text-lg md:text-xl font-black text-yellow-300">{{ section.label }}</h3>
                <p class="text-xs text-gray-500">共 {{ section.brawlerIds.length }} 位英雄</p>
              </div>
            </div>

            <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 md:gap-4">
              <div
                v-for="brawlerId in section.brawlerIds"
                :key="brawlerId"
                @click="openBrawler(brawlerId)"
                class="bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-yellow-500 rounded-xl p-3 md:p-4 flex flex-col items-center justify-center cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-yellow-900/20 group"
              >
                <img
                  v-if="getBrawlerImage(brawlerId)"
                  :src="getBrawlerImage(brawlerId)"
                  class="w-10 h-10 md:w-14 md:h-14 rounded-full object-cover mb-2 md:mb-3"
                />
                <div v-else class="w-10 h-10 md:w-14 md:h-14 bg-gray-700 group-hover:bg-gray-600 rounded-full mb-2 md:mb-3 flex items-center justify-center text-xs font-bold text-gray-400 transition-colors">
                  ?
                </div>
                <span class="text-xs md:text-sm font-bold text-gray-300 group-hover:text-yellow-400 transition-colors text-center">{{ getBrawlerName(brawlerId) }}</span>
              </div>
            </div>
          </section>
        </div>

        <div v-else class="flex flex-col items-center justify-center py-20 bg-gray-800/50 rounded-2xl border border-gray-700 border-dashed">
          <div class="text-6xl mb-4 opacity-50">🤷‍♂️</div>
          <h3 class="text-xl font-bold text-gray-300 mb-2">找不到符合的英雄</h3>
          <p class="text-gray-500 mb-6 text-sm">請確認輸入的名稱是否正確</p>
          <button @click="clearSearch" class="px-6 py-2 bg-yellow-600 hover:bg-yellow-500 text-gray-900 font-black rounded-lg transition-colors shadow-lg">
            清除搜尋條件
          </button>
        </div>
      </div>

      <!-- 英雄詳細頁 -->
      <div v-else>
        <div class="flex flex-col md:flex-row md:items-center gap-4 mb-6 border-b border-gray-700 pb-4">
          <button
            @click="goBack"
            class="self-start bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 border border-gray-600 shadow-sm"
          >
            {{ returnTo ? '⬅️ 返回上一頁' : '⬅️ 返回列表' }}
          </button>
          <div class="flex items-center gap-3">
            <img
              v-if="getBrawlerImage(selectedBrawlerId)"
              :src="getBrawlerImage(selectedBrawlerId)"
              class="w-12 h-12 rounded-full object-cover"
            />
            <h2 class="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-200">
              {{ getBrawlerName(selectedBrawlerId) }}
            </h2>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">

          <!-- 最佳發揮地圖 -->
          <section class="bg-gray-800 rounded-2xl p-5 md:p-6 border border-gray-700 shadow-xl">
            <div class="flex items-center mb-4 gap-2">
              <h3 class="text-lg md:text-xl font-bold text-blue-400 flex items-center gap-2">🗺️ 最佳發揮地圖</h3>
              <div class="flex gap-1 ml-auto">
                <button
                  @click="mapsTimeframe = 'daily'"
                  :class="mapsTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                  class="px-2 py-1 rounded text-xs font-bold transition-colors"
                >今日</button>
                <button
                  @click="mapsTimeframe = 'rolling_28d'"
                  :class="mapsTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                  class="px-2 py-1 rounded text-xs font-bold transition-colors"
                >{{ validDays }}天</button>
              </div>
            </div>
            <ul class="space-y-2 md:space-y-3">
              <li
                v-for="(mapStat, index) in selectedBrawlerMaps"
                :key="index"
                @click="openMap(mapStat.mode, mapStat.map)"
                class="bg-gray-750/50 p-3 rounded-lg border border-gray-600 flex justify-between items-center hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <span class="font-bold text-gray-200 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                  <span class="text-gray-500 text-xs uppercase tracking-wider">[{{ getModeName(mapStat.mode) }}]</span>
                  <span class="text-sm md:text-base">{{ getMapName(mapStat.map) }}</span>
                </span>
                <span class="text-blue-300 bg-blue-900/30 px-2 py-1 rounded text-xs md:text-sm font-bold whitespace-nowrap border border-blue-800/50">
                  勝率: {{ mapStat.win_map_pct }}%
                </span>
              </li>
              <li v-if="selectedBrawlerMaps.length === 0" class="text-gray-500 text-sm text-center py-4">
                此時間範圍內無資料
              </li>
            </ul>
          </section>

          <!-- 致命天敵 -->
          <section class="bg-gray-800 rounded-2xl p-5 md:p-6 border border-gray-700 shadow-xl">
            <div class="flex items-center mb-4 gap-2">
              <h3 class="text-lg md:text-xl font-bold text-red-400 flex items-center gap-2">☠️ 致命天敵</h3>
              <div class="flex gap-1 ml-auto">
                <button
                  @click="countersTimeframe = 'daily'"
                  :class="countersTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                  class="px-2 py-1 rounded text-xs font-bold transition-colors"
                >今日</button>
                <button
                  @click="countersTimeframe = 'rolling_28d'"
                  :class="countersTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                  class="px-2 py-1 rounded text-xs font-bold transition-colors"
                >{{ validDays }}天</button>
              </div>
            </div>
            <ul class="space-y-2 md:space-y-3">
              <li
                v-for="(counter, index) in selectedBrawlerCounters"
                :key="index"
                @click="openBrawler(counter.enemy_brawler_id)"
                class="bg-gray-750/50 p-3 rounded-lg border border-gray-600 flex justify-between items-center hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <div class="flex items-center gap-2">
                  <img
                    v-if="getBrawlerImage(counter.enemy_brawler_id)"
                    :src="getBrawlerImage(counter.enemy_brawler_id)"
                    class="w-8 h-8 rounded-full object-cover"
                  />
                  <span class="font-bold text-gray-200 text-sm md:text-base">{{ getBrawlerName(counter.enemy_brawler_id) }}</span>
                </div>
                <div class="flex flex-col items-end gap-1">
                  <span class="text-red-400 font-bold bg-red-900/30 px-2 py-1 rounded text-xs whitespace-nowrap border border-red-800/50">
                    相對額外敗率: +{{ counter.excess_risk_pct }}%
                  </span>
                  <span class="text-gray-500 text-xs">樣本: {{ counter.encounters }} 場</span>
                </div>
              </li>
              <li v-if="selectedBrawlerCounters.length === 0" class="text-gray-500 text-sm text-center py-4">
                此時間範圍內無資料
              </li>
            </ul>
          </section>

        </div>
      </div>

    </div>
  </ViewTransition>
</template>
