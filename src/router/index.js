import { createRouter, createWebHistory } from 'vue-router'
import Overview from '../views/Overview.vue'
import Brawlers from '../views/Brawlers.vue'
import Maps from '../views/Maps.vue'

const routes = [
  { path: '/',         component: Overview },
  { path: '/brawlers', component: Brawlers },
  { path: '/maps',     component: Maps },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})