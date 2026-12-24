<template>
  <div class="fq-page">
    <div class="fq-toolbar-top">
      <p class="fq-lead">沉淀高频业务问题与标准答案，减少重复沟通</p>
      <eb-button type="primary" @click="openCreate">
        <eb-icon name="plus" :size="14" />
        新增问答
      </eb-button>
    </div>

    <eb-section-card title="高频问答">
      <div class="fq-toolbar">
        <eb-input v-model="keyword" placeholder="搜索问题或答案关键词" clearable style="width: 300px">
          <template #prefix><eb-icon name="search" :size="14" /></template>
        </eb-input>
        <eb-segmented
          v-model="category"
          :options="[{ label: '全部', value: 'all' }, ...categories]"
          size="small"
        />
      </div>

      <eb-collapse v-if="filteredFaqs.length" v-model="activeNames" class="fq-collapse">
        <eb-collapse-item v-for="faq in filteredFaqs" :key="faq.id" :name="faq.id">
          <template #title>
            <div class="fq-head">
              <span class="fq-head__q">{{ faq.question }}</span>
              <span class="fq-head__meta">
                <eb-tag v-if="faq.accepted" size="small" type="success" effect="plain">已采纳</eb-tag>
                <eb-tag size="small" effect="plain">{{ faq.category }}</eb-tag>
              </span>
            </div>
          </template>
          <div class="fq-answer">
            <p class="fq-answer__text">{{ faq.answer }}</p>
            <div class="fq-answer__foot">
              <span>{{ faq.author }} 回复</span>
              <eb-button size="small" :disabled="helpfulMarked.has(faq.id)" @click="markHelpful(faq)">
                {{ helpfulMarked.has(faq.id) ? '已反馈有用' : `有帮助（${faq.helpful}）` }}
              </eb-button>
            </div>
          </div>
        </eb-collapse-item>
      </eb-collapse>
      <eb-empty-state v-else icon="search" title="没有匹配的问答" description="尝试更换关键词或分类，也可以点击右上角新增一条问答。" />
    </eb-section-card>

    <eb-dialog v-model="createVisible" title="新增问答" width="560px">
      <eb-form :model="form" label-width="72px">
        <eb-form-item label="所属分类">
          <eb-select v-model="form.category" style="width: 220px">
            <eb-option v-for="c in categoryOptions" :key="c.value" :label="c.label" :value="c.value" />
          </eb-select>
        </eb-form-item>
        <eb-form-item label="问题">
          <eb-input v-model="form.question" placeholder="输入用户最常问的具体问题" maxlength="80" />
        </eb-form-item>
        <eb-form-item label="标准答案">
          <eb-textarea v-model="form.answer" :rows="6" placeholder="给出可直接执行的解决步骤或说明" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="createVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveCreate">发布问答</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { faqs } from '../mock.js'

const keyword = ref('')
const category = ref('all')
const activeNames = ref([faqs[0]?.id])
const helpfulMarked = reactive(new Set())

const categories = computed(() => {
  const names = [...new Set(faqs.map((f) => f.category))]
  return names.map((c) => ({ label: c, value: c }))
})
const categoryOptions = computed(() => categories.value)

const filteredFaqs = computed(() => {
  const kw = keyword.value.trim()
  return faqs.filter((f) => {
    const hitCategory = category.value === 'all' || f.category === category.value
    const hitKeyword = !kw || f.question.includes(kw) || f.answer.includes(kw)
    return hitCategory && hitKeyword
  })
})

function markHelpful(faq) {
  if (helpfulMarked.has(faq.id)) return
  faq.helpful++
  helpfulMarked.add(faq.id)
  EbMessage.success('感谢你的反馈')
}

const createVisible = ref(false)
const form = reactive({ category: '数据看板', question: '', answer: '' })

function openCreate() {
  Object.assign(form, { category: categoryOptions.value[0]?.value || '数据看板', question: '', answer: '' })
  createVisible.value = true
}

function saveCreate() {
  if (!form.question.trim() || !form.answer.trim()) {
    EbMessage.warning('请完整填写问题与标准答案')
    return
  }
  const id = `F-${Date.now().toString().slice(-5)}`
  faqs.unshift({
    id,
    question: form.question.trim(),
    answer: form.answer.trim(),
    category: form.category,
    author: '林晓',
    helpful: 0,
    accepted: false,
  })
  keyword.value = ''
  category.value = 'all'
  activeNames.value = [id]
  createVisible.value = false
  EbMessage.success('新问答已发布到问答库')
}
</script>

<style scoped>
.fq-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.fq-toolbar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}
.fq-lead {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.fq-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-4);
}
.fq-collapse {
  border-top: 1px solid var(--eb-border);
}
.fq-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  width: 100%;
  padding-right: var(--eb-space-2);
  text-align: left;
}
.fq-head__q {
  font-weight: 600;
  color: var(--eb-text);
}
.fq-head__meta {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  flex-shrink: 0;
}
.fq-answer {
  padding: 0 0 var(--eb-space-3);
}
.fq-answer__text {
  margin: 0 0 var(--eb-space-3);
  font-size: var(--eb-font-body);
  line-height: 1.8;
  color: var(--eb-text);
}
.fq-answer__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
</style>
