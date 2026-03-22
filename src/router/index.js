import { createRouter, createWebHistory } from 'vue-router'
import Overview from '../views/Overview.vue'
import Brawlers from '../views/Brawlers.vue'
import Maps from '../views/Maps.vue'
import { queuePendingScroll } from './scroll'

const routes = [
  { path: '/',         component: Overview },
  { path: '/brawlers', component: Brawlers },
  { path: '/maps',     component: Maps },
]

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      queuePendingScroll(savedPosition)
      return false
    }

    if (to.fullPath !== from.fullPath) {
      queuePendingScroll({ top: 0, left: 0 })
      return false
    }

    return false
  },
})
