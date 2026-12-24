<template>
  <div class="page">
    <eb-table-page
      :key="`members-table-${locale}`"
      ref="tablePageRef"
      :title="t('pages.members')"
      :description="t('members.desc')"
      :request="request"
      :fields="fields"
      :columns="columns"
      :fit="false"
      :page-sizes="[10, 20, 50]"
      :operations-label="t('list.operations')"
      :operations-width="136"
      :operations-fixed="false"
      selectable
      @selection-change="(rows) => (selection = rows)"
    >
      <template #toolbar="{ selection, selectionCount, refresh }">
        <eb-button type="primary" size="small" class="members-create-btn" @click="openCreate">
          <eb-icon name="plus" :size="14" />
          <span>{{ t('members.create') }}</span>
        </eb-button>
        <eb-button size="small" class="members-export-btn" @click="exportMembers(selection)">
          <eb-icon name="download" :size="14" />
          <span>{{ t('list.export') }}</span>
        </eb-button>
        <eb-button text size="small" @click="refresh">{{ t('list.refresh') }}</eb-button>
      </template>

      <template #role="{ row }">
        {{ row.role === 'admin' ? t('members.roleAdmin') : t('members.roleMember') }}
      </template>
      <template #status="{ row }">
        <eb-status-tag :value="row.status" :statuses="statuses" />
      </template>
      <template #operations="{ row }">
        <eb-button text type="primary" size="small" @click="openEdit(row)">{{ t('list.edit') }}</eb-button>
        <eb-popconfirm :title="t('list.deleteConfirm')" @confirm="removeRow(row)">
          <eb-button text type="danger" size="small">{{ t('list.delete') }}</eb-button>
        </eb-popconfirm>
      </template>
    </eb-table-page>

    <!-- 新建 / 编辑成员表单弹窗 -->
    <eb-dialog v-model="dialogOpen" :title="editingId ? t('members.editTitle') : t('members.newTitle')" width="480px">
      <eb-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <eb-form-item :label="t('profile.name')" prop="name">
          <eb-input v-model="form.name" class="member-name-input" :placeholder="t('members.namePlaceholder')" />
        </eb-form-item>
        <eb-form-item :label="t('profile.email')" prop="email">
          <eb-input v-model="form.email" class="member-email-input" :placeholder="t('members.emailPlaceholder')" />
        </eb-form-item>
        <eb-form-item :label="t('members.role')" prop="role">
          <eb-select v-model="form.role" :placeholder="t('members.role')" style="width: 100%">
            <eb-option :label="t('members.roleAdmin')" value="admin" />
            <eb-option :label="t('members.roleMember')" value="member" />
          </eb-select>
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="dialogOpen = false">{{ t('list.cancel') }}</eb-button>
        <eb-button type="primary" class="member-submit-btn" @click="submitForm">{{ t('list.save') }}</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
/** 成员列表：EbTablePage + 真实新建 / 编辑 / 删除闭环 + CSV 导出 */
import { computed, reactive, ref } from 'vue'
import { useSettings } from '../settings'
import { members, addMember, updateMember, removeMember } from '../data/members'
import { downloadCsv } from '../utils/csv'

const { t, notify, locale } = useSettings()
const tablePageRef = ref(null)
const selection = ref([])

const fields = computed(() => [
  { prop: 'keyword', label: t('members.keyword'), placeholder: t('members.keywordPlaceholder') },
  {
    prop: 'role',
    label: t('members.role'),
    type: 'select',
    options: [
      { label: t('members.roleAdmin'), value: 'admin' },
      { label: t('members.roleMember'), value: 'member' },
    ],
  },
])

const columns = computed(() => [
  { prop: 'name', label: t('members.colName'), stack: (row) => row.email },
  { prop: 'role', label: t('members.colRole'), slot: 'role' },
  { prop: 'status', label: t('members.colStatus'), slot: 'status' },
  { prop: 'lastActive', label: t('members.colLast') },
])

const statuses = computed(() => [
  { value: 'active', label: t('members.statusActive'), type: 'success' },
  { value: 'disabled', label: t('members.statusDisabled'), type: 'danger' },
])

async function request(params) {
  const { page = 1, pageSize = 10, keyword, role } = params
  let list = members
  if (keyword) list = list.filter((m) => m.name.includes(keyword) || m.email.includes(keyword))
  if (role) list = list.filter((m) => m.role === role)
  await new Promise((r) => setTimeout(r, 100))
  const start = (page - 1) * pageSize
  return { list: list.slice(start, start + pageSize), total: list.length }
}

const dialogOpen = ref(false)
const editingId = ref(null)
const formRef = ref(null)
const form = reactive({ name: '', email: '', role: 'member' })

const rules = computed(() => ({
  name: [{ required: true, message: t('members.nameRequired'), trigger: 'blur' }],
  email: [
    { required: true, message: t('members.emailRequired'), trigger: 'blur' },
    { type: 'email', message: t('members.emailInvalid'), trigger: 'blur' },
  ],
}))

function resetForm() {
  form.name = ''
  form.email = ''
  form.role = 'member'
}

function openCreate() {
  editingId.value = null
  resetForm()
  dialogOpen.value = true
  formRef.value?.clearValidate?.()
}

function openEdit(row) {
  editingId.value = row.id
  form.name = row.name
  form.email = row.email
  form.role = row.role
  dialogOpen.value = true
  formRef.value?.clearValidate?.()
}

async function submitForm() {
  try {
    const ok = await formRef.value?.validate()
    if (!ok) return
  } catch {
    return
  }
  if (editingId.value != null) {
    updateMember(editingId.value, { name: form.name.trim(), email: form.email.trim(), role: form.role })
    notify({ type: 'success', title: t('members.updated') })
  } else {
    addMember(form)
    notify({ type: 'success', title: t('members.created') })
  }
  dialogOpen.value = false
  await tablePageRef.value?.search()
}

function removeRow(row) {
  removeMember(row.id)
  notify({ type: 'success', title: t('list.deleted') })
  tablePageRef.value?.refresh()
}

function exportMembers(selected) {
  const source = selected?.length ? selected : tablePageRef.value?.data || members
  downloadCsv(
    'members.csv',
    [t('members.colName'), t('profile.email'), t('members.colRole'), t('members.colStatus'), t('members.colLast')],
    source.map((row) => [
      row.name,
      row.email,
      row.role === 'admin' ? t('members.roleAdmin') : t('members.roleMember'),
      row.status === 'active' ? t('members.statusActive') : t('members.statusDisabled'),
      row.lastActive,
    ]),
  )
  notify({ type: 'success', title: t('list.exported') })
}
</script>
