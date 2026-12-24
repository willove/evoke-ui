<template>
  <div class="page profile-page">
    <eb-card :title="t('pages.profile')" :description="t('profile.desc')" :hoverable="false" class="profile-card">
      <eb-form ref="formRef" :model="form" :rules="rules" label-width="96px" class="profile-form">
        <eb-form-item :label="t('profile.name')" prop="name">
          <eb-input v-model="form.name" :placeholder="t('profile.namePlaceholder')" />
        </eb-form-item>
        <eb-form-item :label="t('profile.email')" prop="email">
          <eb-input v-model="form.email" :placeholder="t('profile.emailPlaceholder')" />
        </eb-form-item>
        <eb-form-item :label="t('profile.dept')" prop="dept">
          <eb-select v-model="form.dept" :placeholder="t('profile.deptPlaceholder')" style="width: 100%">
            <eb-option :label="t('profile.deptSales')" value="sales" />
            <eb-option :label="t('profile.deptDelivery')" value="delivery" />
            <eb-option :label="t('profile.deptProduct')" value="product" />
            <eb-option :label="t('profile.deptOps')" value="ops" />
          </eb-select>
        </eb-form-item>
        <eb-form-item :label="t('profile.bio')" prop="bio">
          <eb-textarea v-model="form.bio" :rows="4" :placeholder="t('profile.bioPlaceholder')" />
        </eb-form-item>
        <eb-form-item>
          <div class="profile-actions">
            <eb-button type="primary" @click="save">{{ t('form.save') }}</eb-button>
            <eb-button @click="reset">{{ t('form.cancel') }}</eb-button>
          </div>
        </eb-form-item>
      </eb-form>
    </eb-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useSettings } from '../settings'

const PROFILE_KEY = 'ebui-admin-scaffold-profile'
const { t, notify } = useSettings()
const formRef = ref(null)

function defaultProfile() {
  return {
    name: 'Alex Lin',
    email: 'alex.lin@example.com',
    dept: 'product',
    bio: t('profile.bioDefault'),
  }
}

function loadSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null')
    if (raw && raw.name) return raw
  } catch {
    /* 本地数据损坏时回落默认资料 */
  }
  return defaultProfile()
}

const initial = ref(loadSaved())
const form = ref({ ...initial.value })

const rules = computed(() => ({
  name: [{ required: true, message: t('profile.nameRequired'), trigger: 'blur' }],
  email: [
    { required: true, message: t('profile.emailRequired'), trigger: 'blur' },
    { type: 'email', message: t('profile.emailInvalid'), trigger: 'blur' },
  ],
}))

async function save() {
  try {
    const ok = await formRef.value?.validate()
    if (!ok) return
  } catch {
    return
  }
  initial.value = { ...form.value }
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(initial.value))
  } catch {
    /* 隐私模式下仍保留会话内更新 */
  }
  notify({ type: 'success', title: t('form.saved') })
}

function reset() {
  form.value = { ...initial.value }
  formRef.value?.clearValidate?.()
  notify({ type: 'info', title: t('form.reset') })
}
</script>

<style scoped>
.profile-card {
  max-width: 780px;
}
.profile-form {
  max-width: 560px;
}
.profile-actions {
  display: flex;
  gap: var(--eb-space-2);
}
</style>
