import { createApp } from 'vue'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'
import '@wil-works/evoke-charts/styles'
import DashboardPage from './pages/app/DashboardPage.vue'

createApp(DashboardPage).use(EvokeBusinessUI).mount('#app')
