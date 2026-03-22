<script setup>
import { inject, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getReturnToPath } from '../router/navigation'
import ViewTransition from '../components/ViewTransition.vue'

defineOptions({
  name: 'MapsView',
})

const brawlStat = inject('brawlStat')
const mapping   = inject('mapping')
const route     = useRoute()
const router    = useRouter()

const searchQuery    = ref('')
const previewMapLimit = 6

const getBrawlerName = (id) => {
  const entry = mapping.value?.brawler?.[String(id)]
  return entry?.name_zh || entry?.name_en || `ID: ${id}`
}

const getBrawlerImage = (id) => {
  return mapping.value?.brawler?.[String(id)]?.image || null
}

const getModeName = (mode) => {
  return mapping.value?.mode?.[mode]?.name_zh || mode
}

const getModeImage = (mode) => {
  return mapping.value?.mode?.[mode]?.image || null
}

const getModeSortId = (mode) => {
  const entry = mapping.value?.mode?.[mode]
  if (Number.isFinite(entry?.id)) {
    return entry.id
  }

  if (Number.isFinite(entry?.mode_id)) {
    return entry.mode_id
  }

  return Number.MAX_SAFE_INTEGER
}

const getMapName = (mapKey) => {
  return mapping.value?.map?.[mapKey]?.name_zh || mapKey
}

const getMapImage = (mapKey) => {
  return mapping.value?.map?.[mapKey]?.image || null
}

const normalizeQueryValue = (value) => {
  if (Array.isArray(value)) {
    return value[0] ? String(value[0]) : null
  }
  return value ? String(value) : null
}

const routeSelectedMap = computed(() =>
  normalizeQueryValue(route.query.map),
)

const routeSelectedMode = computed(() =>
  normalizeQueryValue(route.query.mode),
)

const routeMapSource = computed(() =>
  normalizeQueryValue(route.query.mapSource),
)

const returnTo = computed(() =>
  normalizeQueryValue(route.query.returnTo),
)

const selectedTimeframe = computed(() =>
  normalizeQueryValue(route.query.timeframe) || 'daily',
)

const validDays = computed(() =>
  brawlStat.value?.valid_days || 1,
)

const allMaps = computed(() =>
  brawlStat.value?.[selectedTimeframe.value]?.maps || {},
)

const dailyModesWithData = computed(() => {
  const modes = new Set()

  for (const mapData of Object.values(brawlStat.value?.daily?.maps || {})) {
    if (mapData?.mode) {
      modes.add(mapData.mode)
    }
  }

  return modes
})

const modeHasDailyData = (mode) =>
  dailyModesWithData.value.has(mode)

const getMapDataScore = (mapData) => {
  const topBrawlerWins = (mapData?.top_brawlers || []).reduce(
    (total, entry) => total + (entry.win_count || 0),
    0,
  )
  const topComboWins = (mapData?.top_combos || []).reduce(
    (total, entry) => total + (entry.combo_count || 0),
    0,
  )

  return topBrawlerWins + topComboWins
}

const sortedMapEntries = computed(() =>
  Object.entries(allMaps.value).sort(([mapKeyA, mapDataA], [mapKeyB, mapDataB]) => {
    const isInRotationA = Boolean(mapDataA?.is_in_rotation)
    const isInRotationB = Boolean(mapDataB?.is_in_rotation)

    if (isInRotationA !== isInRotationB) {
      return Number(isInRotationB) - Number(isInRotationA)
    }

    const scoreDiff = getMapDataScore(mapDataB) - getMapDataScore(mapDataA)
    if (scoreDiff !== 0) {
      return scoreDiff
    }

    const rotationRankA = mapDataA?.rotation_rank ?? Number.MAX_SAFE_INTEGER
    const rotationRankB = mapDataB?.rotation_rank ?? Number.MAX_SAFE_INTEGER
    if (rotationRankA !== rotationRankB) {
      return rotationRankA - rotationRankB
    }

    return getMapName(mapKeyA).localeCompare(getMapName(mapKeyB), 'zh-Hant')
  }),
)

const filteredMaps = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return sortedMapEntries.value

  return sortedMapEntries.value.filter(([key]) => {
    const zhName = getMapName(key).toLowerCase()
    return zhName.includes(query) || key.toLowerCase().includes(query)
  })
})

const buildGroupedMapSections = (mapEntries) => {
  const groupedSections = []
  const sectionByMode = new Map()

  for (const [mapKey, mapData] of mapEntries) {
    const modeKey = mapData?.mode || 'unknown'

    if (!sectionByMode.has(modeKey)) {
      const section = {
        mode: modeKey,
        maps: [],
        rotationCount: 0,
        totalDataScore: 0,
      }
      sectionByMode.set(modeKey, section)
      groupedSections.push(section)
    }

    const section = sectionByMode.get(modeKey)
    section.maps.push({ mapKey, mapData })
    section.totalDataScore += getMapDataScore(mapData)
    if (mapData?.is_in_rotation) {
      section.rotationCount += 1
    }
  }

  return groupedSections.sort((sectionA, sectionB) => {
    const dailyDataDiff = Number(modeHasDailyData(sectionB.mode)) - Number(modeHasDailyData(sectionA.mode))
    if (dailyDataDiff !== 0) {
      return dailyDataDiff
    }

    const modeIdDiff = getModeSortId(sectionA.mode) - getModeSortId(sectionB.mode)
    if (modeIdDiff !== 0) {
      return modeIdDiff
    }

    return getModeName(sectionA.mode).localeCompare(getModeName(sectionB.mode), 'zh-Hant')
  })
}

const filteredGroupedMapSections = computed(() =>
  buildGroupedMapSections(filteredMaps.value),
)

const allGroupedMapSections = computed(() =>
  buildGroupedMapSections(sortedMapEntries.value),
)

const selectedMap = computed(() =>
  routeSelectedMap.value,
)

const selectedMode = computed(() =>
  routeSelectedMode.value || (selectedMap.value ? allMaps.value[selectedMap.value]?.mode || null : null),
)

const selectedModeSection = computed(() =>
  selectedMode.value
    ? allGroupedMapSections.value.find((section) => section.mode === selectedMode.value) || null
    : null,
)

const buildMapsQuery = ({
  timeframe = selectedTimeframe.value,
  mode = selectedMode.value,
  map = selectedMap.value,
  mapSource = routeMapSource.value,
} = {}) => {
  const query = {}

  if (timeframe) query.timeframe = timeframe
  if (mode) query.mode = mode
  if (map) query.map = map
  if (map && mapSource) query.mapSource = mapSource
  if (returnTo.value) query.returnTo = returnTo.value

  return query
}

const setTimeframe = (timeframe) => {
  router.push({
    path: '/maps',
    query: buildMapsQuery({ timeframe }),
  })
}

const openModeSection = (mode) => {
  router.push({
    path: '/maps',
    query: buildMapsQuery({ mode, map: null }),
  })
}

const closeModeSection = () => {
  if (returnTo.value) {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }

    router.push(returnTo.value)
    return
  }

  router.push({ path: '/maps' })
}

const openMapDetail = (mapKey, mapSource = selectedMode.value ? 'mode' : 'overview') => {
  router.push({
    path: '/maps',
    query: buildMapsQuery({
      mode: allMaps.value[mapKey]?.mode || selectedMode.value,
      map: mapKey,
      mapSource,
    }),
  })
}

const closeMapDetail = () => {
  if (returnTo.value) {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }

    router.push(returnTo.value)
    return
  }

  if (routeMapSource.value === 'overview') {
    router.push({
      path: '/maps',
      query: buildMapsQuery({ mode: null, map: null, mapSource: null }),
    })
    return
  }

  if (selectedMode.value) {
    router.push({
      path: '/maps',
      query: buildMapsQuery({ mode: selectedMode.value, map: null, mapSource: null }),
    })
    return
  }

  router.push({ path: '/maps' })
}

const openBrawler = (id) => {
  router.push({
    path: '/brawlers',
    query: {
      brawler: String(id),
      returnTo: getReturnToPath(route, router),
    },
  })
}

const selectedMapData = computed(() =>
  selectedMap.value ? allMaps.value[selectedMap.value] : null
)

const selectedMapMode = computed(() =>
  selectedMapData.value?.mode || selectedMode.value,
)

const mapsViewKey = computed(() => {
  if (selectedMap.value) {
    return `map:${selectedTimeframe.value}:${selectedMap.value}`
  }

  if (selectedMode.value) {
    return `mode:${selectedTimeframe.value}:${selectedMode.value}`
  }

  return `overview:${selectedTimeframe.value}`
})
</script>

<template>
  <ViewTransition :transition-key="mapsViewKey">
    <div>

      <!-- 模式總覽 -->
      <div v-if="!selectedMode && !selectedMap">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 class="text-2xl md:text-3xl font-bold text-white">地圖分析</h2>
          <div class="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
            <div class="flex gap-1 self-start sm:self-auto">
              <button
                @click="setTimeframe('daily')"
                :class="selectedTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                class="px-2 py-1 rounded text-xs font-bold transition-colors"
              >今日</button>
              <button
                @click="setTimeframe('rolling_28d')"
                :class="selectedTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                class="px-2 py-1 rounded text-xs font-bold transition-colors"
              >{{ validDays }}天</button>
            </div>
            <div class="relative w-full sm:w-auto">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">🔍</span>
              <input
                type="text"
                v-model="searchQuery"
                placeholder="輸入地圖名稱搜尋..."
                class="w-full sm:w-64 bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all shadow-inner"
              />
              <button
                v-if="searchQuery"
                @click="searchQuery = ''"
                class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
              >✖️</button>
            </div>
          </div>
        </div>

        <div v-if="filteredGroupedMapSections.length" class="space-y-6">
          <section
            v-for="section in filteredGroupedMapSections"
            :key="section.mode"
            class="rounded-2xl border border-gray-700 bg-gradient-to-br from-gray-800 to-gray-900 p-4 md:p-5 shadow-xl"
          >
            <div class="mb-4 flex flex-col gap-3 border-b border-gray-700 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3">
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-900/70 ring-1 ring-gray-700">
                  <img
                    v-if="getModeImage(section.mode)"
                    :src="getModeImage(section.mode)"
                    class="h-7 w-7"
                  />
                  <span v-else class="text-lg">🎮</span>
                </div>
                <div>
                  <p class="text-sm font-black tracking-wide text-white">{{ getModeName(section.mode) }}</p>
                  <p class="text-xs text-gray-400">顯示前 {{ previewMapLimit }} 張，共 {{ section.maps.length }} 張地圖</p>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span
                  v-if="section.rotationCount"
                  class="rounded-full bg-yellow-400 px-3 py-1 text-gray-900"
                >
                  {{ section.rotationCount }} 張在 Rotation
                </span>
                <span class="rounded-full border border-gray-600 bg-gray-900/70 px-3 py-1 text-gray-300">
                  資料量 {{ section.totalDataScore }}
                </span>
                <button
                  @click="openModeSection(section.mode)"
                  class="rounded-full border border-yellow-500/60 bg-yellow-500/10 px-3 py-1 text-yellow-300 transition-colors hover:bg-yellow-500 hover:text-gray-900"
                >
                  查看全部
                </button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              <div
                v-for="{ mapKey, mapData } in section.maps.slice(0, previewMapLimit)"
                :key="mapKey"
                @click="openMapDetail(mapKey, 'overview')"
                class="bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-yellow-500 rounded-xl overflow-hidden cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-yellow-900/20 group"
              >
                <div class="relative aspect-[3/4] bg-gray-750">
                  <img
                    v-if="getMapImage(mapKey)"
                    :src="getMapImage(mapKey)"
                    loading="lazy"
                    class="w-full h-full object-cover"
                  />
                  <div v-else class="w-full h-full flex items-center justify-center text-gray-600 text-4xl">🗺️</div>
                  <div class="absolute top-2 left-2">
                    <img
                      v-if="getModeImage(mapData.mode)"
                      :src="getModeImage(mapData.mode)"
                      class="w-6 h-6"
                    />
                  </div>
                  <div
                    v-if="mapData.is_in_rotation"
                    class="absolute top-2 right-2 rounded-full bg-yellow-400 px-2 py-1 text-[10px] font-black tracking-wide text-gray-900 shadow"
                  >
                    ROTATION
                  </div>
                </div>
                <div class="p-3">
                  <p class="text-xs text-gray-500 mb-1">{{ getModeName(mapData.mode) }}</p>
                  <p class="text-sm font-bold text-gray-200 group-hover:text-yellow-400 transition-colors leading-tight">{{ getMapName(mapKey) }}</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-gray-700 bg-gray-800/60 px-6 py-12 text-center text-gray-400"
        >
          找不到符合搜尋條件的地圖。
        </div>
      </div>

      <!-- 模式完整頁 -->
      <div v-else-if="selectedMode && !selectedMap">
        <div class="mb-6 border-b border-gray-700 pb-4">
          <div class="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <button
              @click="closeModeSection"
              class="self-start bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 border border-gray-600 shadow-sm"
            >
              {{ returnTo ? '⬅️ 返回上一頁' : '⬅️ 返回模式列表' }}
            </button>
            <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span
                v-if="selectedModeSection?.rotationCount"
                class="rounded-full bg-yellow-400 px-3 py-1 text-gray-900"
              >
                {{ selectedModeSection.rotationCount }} 張在 Rotation
              </span>
              <span class="rounded-full border border-gray-600 bg-gray-900/70 px-3 py-1 text-gray-300">
                共 {{ selectedModeSection?.maps.length || 0 }} 張地圖
              </span>
              <div class="flex gap-1">
                <button
                  @click="setTimeframe('daily')"
                  :class="selectedTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                  class="px-2 py-1 rounded text-xs font-bold transition-colors"
                >今日</button>
                <button
                  @click="setTimeframe('rolling_28d')"
                  :class="selectedTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
                  class="px-2 py-1 rounded text-xs font-bold transition-colors"
                >{{ validDays }}天</button>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-800 ring-1 ring-gray-700">
              <img
                v-if="getModeImage(selectedMode)"
                :src="getModeImage(selectedMode)"
                class="h-8 w-8"
              />
              <span v-else class="text-xl">🎮</span>
            </div>
            <div>
              <p class="text-sm text-gray-500">模式地圖總覽</p>
              <h2 class="text-2xl md:text-3xl font-black text-white">{{ getModeName(selectedMode) }}</h2>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          <div
            v-for="{ mapKey, mapData } in selectedModeSection?.maps || []"
            :key="mapKey"
            @click="openMapDetail(mapKey)"
            class="bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-yellow-500 rounded-xl overflow-hidden cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-yellow-900/20 group"
          >
            <div class="relative aspect-[3/4] bg-gray-750">
              <img
                v-if="getMapImage(mapKey)"
                :src="getMapImage(mapKey)"
                loading="lazy"
                class="w-full h-full object-cover"
              />
              <div v-else class="w-full h-full flex items-center justify-center text-gray-600 text-4xl">🗺️</div>
              <div
                v-if="mapData.is_in_rotation"
                class="absolute top-2 right-2 rounded-full bg-yellow-400 px-2 py-1 text-[10px] font-black tracking-wide text-gray-900 shadow"
              >
                ROTATION
              </div>
            </div>
            <div class="p-3">
              <p class="text-xs text-gray-500 mb-1">{{ getModeName(mapData.mode) }}</p>
              <p class="text-sm font-bold text-gray-200 group-hover:text-yellow-400 transition-colors leading-tight">{{ getMapName(mapKey) }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 地圖詳細頁 -->
      <div v-else>
        <div class="flex flex-col md:flex-row md:items-center gap-4 mb-6 border-b border-gray-700 pb-4">
        <button
          @click="closeMapDetail"
          class="self-start bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 border border-gray-600 shadow-sm"
        >
          {{ returnTo ? '⬅️ 返回上一頁' : (routeMapSource === 'overview' ? '⬅️ 返回模式列表' : (selectedMode ? '⬅️ 返回模式地圖' : '⬅️ 返回列表')) }}
        </button>
          <div class="flex items-center gap-3">
            <img
              v-if="getModeImage(selectedMapMode)"
              :src="getModeImage(selectedMapMode)"
              class="w-8 h-8"
            />
            <div>
              <p class="text-gray-500 text-sm">{{ getModeName(selectedMapMode) }}</p>
              <h2 class="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-200">
                {{ getMapName(selectedMap) }}
              </h2>
            </div>
          </div>
          <div class="flex gap-1 md:ml-auto">
            <button
              @click="setTimeframe('daily')"
              :class="selectedTimeframe === 'daily' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors"
            >今日</button>
            <button
              @click="setTimeframe('rolling_28d')"
              :class="selectedTimeframe === 'rolling_28d' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 text-gray-400 hover:text-white'"
              class="px-2 py-1 rounded text-xs font-bold transition-colors"
            >{{ validDays }}天</button>
          </div>
        </div>

        <div v-if="selectedMapData" class="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">

          <!-- 最強英雄 Top 10 -->
          <section class="bg-gray-800 rounded-2xl p-5 md:p-6 border border-gray-700 shadow-xl">
            <h3 class="text-lg md:text-xl font-bold text-green-400 mb-4 flex items-center gap-2">🏆 本圖最強英雄</h3>
            <ul class="space-y-2">
              <li
                v-for="(brawler, index) in selectedMapData.top_brawlers"
                :key="brawler.brawler_id"
                @click="openBrawler(brawler.brawler_id)"
                class="flex justify-between items-center p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-gray-600 transition-colors cursor-pointer"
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
                <span class="text-green-400 bg-green-900/30 px-2 py-1 rounded text-xs font-bold border border-green-800/50">
                  {{ brawler.win_count }} 勝
                </span>
              </li>
            </ul>
          </section>

          <!-- 最強三人組合 Top 5 -->
          <section class="bg-gray-800 rounded-2xl p-5 md:p-6 border border-gray-700 shadow-xl">
            <h3 class="text-lg md:text-xl font-bold text-purple-400 mb-4 flex items-center gap-2">⚡ 最強三人組合</h3>
            <ul class="space-y-3">
              <li
                v-for="(combo, index) in selectedMapData.top_combos"
                :key="index"
                class="p-3 bg-gray-750/50 hover:bg-gray-700 rounded-lg border border-gray-600 transition-colors"
              >
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="text-gray-500 w-5 text-sm">{{ index + 1 }}.</span>
                    <div class="flex items-center gap-1">
                      <div
                        v-for="id in combo.brawlers"
                        :key="id"
                        @click.stop="openBrawler(id)"
                        class="flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <img
                          v-if="getBrawlerImage(id)"
                          :src="getBrawlerImage(id)"
                          class="w-8 h-8 rounded-full object-cover"
                        />
                        <span class="text-xs text-gray-400">{{ getBrawlerName(id) }}</span>
                      </div>
                    </div>
                  </div>
                  <span class="text-purple-400 bg-purple-900/30 px-2 py-1 rounded text-xs font-bold border border-purple-800/50 whitespace-nowrap">
                    {{ combo.combo_count }} 勝
                  </span>
                </div>
              </li>
            </ul>
          </section>

        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-gray-700 bg-gray-800/60 px-6 py-12 text-center text-gray-400"
        >
          這張地圖在目前時間範圍內沒有資料。
        </div>
      </div>

    </div>
  </ViewTransition>
</template>
