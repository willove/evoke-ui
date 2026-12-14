import { createApp } from 'vue'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'
import '@wil-works/evoke-charts/styles'
import CrudListPage from './pages/app/CrudListPage.vue'

createApp(CrudListPage).use(EvokeBusinessUI).mount('#app')
