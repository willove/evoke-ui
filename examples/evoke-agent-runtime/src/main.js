import { createApp } from 'vue'
import EvokeUI from '@wil-works/evoke-ui'
import '@wil-works/evoke-ui/styles'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'
import '@wil-works/evoke-charts/styles'
import App from './App.vue'
import './style.css'

createApp(App).use(EvokeUI).use(EvokeBusinessUI).mount('#app')
