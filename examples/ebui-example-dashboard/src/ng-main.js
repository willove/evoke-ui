import { createApp } from 'vue'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'
import '@wil-works/evoke-charts/styles'
import NgDashboard from './pages/ng/NgDashboard.vue'

document.documentElement.classList.add('eb-ng-theme')

createApp(NgDashboard).use(EvokeBusinessUI).mount('#app')
