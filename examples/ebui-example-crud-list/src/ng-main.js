import { createApp } from 'vue'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'
import '@wil-works/evoke-charts/styles'
import NgCrudList from './pages/ng/NgCrudList.vue'

document.documentElement.classList.add('eb-ng-theme')

createApp(NgCrudList).use(EvokeBusinessUI).mount('#app')
