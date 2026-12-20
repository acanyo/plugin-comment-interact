<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import {
  VButton,
  VEmpty,
  VModal,
  VSpace,
  VLoading,
  VPagination,
  IconCheckboxCircle,
} from '@halo-dev/components'
import { commentApiClient, type CommentVo } from '@/api/comment'

const props = withDefaults(
  defineProps<{
    type?: 'reference' | 'conversation'
  }>(),
  {
    type: 'reference',
  }
)

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'select', value: string[]): void
}>()

const visible = ref(true)
const commentList = ref<CommentVo[]>([])
const isLoading = ref(false)
const isFetching = ref(false)
const keyword = ref<string>('')

// 分页
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

// 监听页码或每页数量变化，重新加载数据
watch([page, pageSize], () => {
  fetchComments()
})

async function fetchComments() {
  isFetching.value = true
  isLoading.value = commentList.value.length === 0
  try {
    const { data } =
      props.type === 'conversation'
        ? await commentApiClient.listHaloComments(page.value, pageSize.value, keyword.value)
        : await commentApiClient.listComments(page.value, pageSize.value, keyword.value)

    commentList.value = data.items || []
    total.value = data.total || 0
  } catch (error) {
    console.error('Failed to fetch comments:', error)
    commentList.value = []
    total.value = 0
  } finally {
    isFetching.value = false
    isLoading.value = false
  }
}

// 初始加载
fetchComments()

const selectedNames = ref<string[]>([])

function toggleSelect(name: string) {
  if (selectedNames.value.includes(name)) {
    selectedNames.value = selectedNames.value.filter((n) => n !== name)
  } else {
    selectedNames.value = [...selectedNames.value, name]
  }
}

function handleClose() {
  visible.value = false
}

function handleSubmit() {
  if (!selectedNames.value.length) return
  emit('select', selectedNames.value)
  visible.value = false
}

function getAvatarText(name: string): string {
  return name ? name.charAt(0).toUpperCase() : '?'
}
</script>

<template>
  <VModal
    v-model:visible="visible"
    title="选择评论"
    :width="1600"
    layer-closable
    height="calc(100vh - 20px)"
    mount-to-body
    @close="emit('close')"
  >
    <div class="search-header">
      <!-- 搜索框 -->
      <div class="search-group">
        <svg class="search-icon" aria-hidden="true" viewBox="0 0 24 24">
          <g>
            <path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"></path>
          </g>
        </svg>
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索评论内容、创建人或所有者..."
          class="search-input"
          @keydown.enter="fetchComments()"
        />
      </div>

      <!-- 统计信息 -->
      <div class="stats-bar">
        <div class="stats-total">
          共 <span class="stats-total-count">{{ total }}</span> 条评论
          <span v-if="selectedNames.length > 0" class="stats-selected">
            · 已选 {{ selectedNames.length }} 条
          </span>
        </div>
        <div class="stats-pages">
          {{ page }} / {{ totalPages }}
        </div>
      </div>
    </div>

    <div class="comment-list-container">
      <VLoading v-if="isLoading" />
      <template v-else-if="commentList.length > 0">
        <div class="masonry-container">
          <div
            v-for="comment in commentList"
            :key="comment.metadataName"
            :class="[
              'comment-card',
              { 'comment-card--selected': selectedNames.includes(comment.metadataName) },
            ]"
            @click="toggleSelect(comment.metadataName)"
          >
            <!-- 选中标记 -->
            <div
              v-if="selectedNames.includes(comment.metadataName)"
              class="comment-card-check"
            >
              <IconCheckboxCircle class="comment-check-icon" />
            </div>

            <!-- 评论头部 -->
            <div class="comment-card-header">
              <!-- 头像 -->
              <div class="avatar-wrapper">
                <img
                  v-if="comment.userAvatar"
                  :src="comment.userAvatar"
                  :alt="comment.displayName"
                  class="avatar-img"
                />
                <div v-else class="avatar-fallback">
                  {{ getAvatarText(comment.displayName) }}
                </div>
              </div>
              <!-- 用户信息 -->
              <div class="comment-author-meta">
                <span class="comment-author-name">{{ comment.displayName }}</span>
              </div>
            </div>

            <!-- 评论内容 -->
            <div
              class="comment-content"
              v-html="comment.content || comment.raw"
            ></div>
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="total > pageSize" class="pagination-bar">
          <VPagination
            v-model:page="page"
            v-model:size="pageSize"
            :total="total"
            :size-options="[10, 20, 50, 100, 150]"
            show-total
          />
        </div>
      </template>
      <VEmpty v-else message="当前没有评论，你可以尝试刷新" title="没有评论">
        <template #actions>
          <VSpace>
            <VButton :loading="isFetching" @click="fetchComments"> 刷新 </VButton>
          </VSpace>
        </template>
      </VEmpty>
    </div>
    <template #footer>
      <VSpace>
        <VButton color="primary" :disabled="!selectedNames.length" @click="handleSubmit">
          <template #icon>
            <IconCheckboxCircle class="comment-check-icon" />
          </template>
          确认选择
        </VButton>
        <VButton @click="handleClose"> 取消 </VButton>
      </VSpace>
    </template>
  </VModal>
</template>

<style scoped>
@layer halo-plugins.comment-interact {
  .search-header {
    margin-bottom: 1.5rem;
  }

  /* 搜索框样式 */
  .search-group {
    display: flex;
    line-height: 28px;
    align-items: center;
    position: relative;
    width: 100%;
    margin-bottom: 0.75rem;
  }

  .search-input {
    width: 100%;
    height: var(--ui-control-height-xl, 2.5rem);
    line-height: 1.5;
    padding: 0 1rem 0 2.5rem;
    border: 1px solid var(--ui-color-input);
    border-radius: var(--ui-radius-md);
    background: var(--ui-color-surface);
    box-shadow: var(--ui-shadow-2xs);
    color: var(--ui-color-foreground);
    transition: border-color 0.2s, box-shadow 0.2s;
    font-family: inherit;
  }

  .search-input::placeholder {
    color: var(--ui-color-foreground-subtle);
  }

  .search-input:focus {
    outline: none;
    border-color: var(--ui-color-ring);
    box-shadow: 0 0 0 var(--ui-focus-ring-width, 2px) var(--ui-color-primary-soft);
  }

  .search-icon {
    position: absolute;
    left: 1rem;
    fill: var(--ui-color-foreground-muted);
    width: 1rem;
    height: 1rem;
    pointer-events: none;
  }

  .stats-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.75rem;
    padding: 0 0.25rem;
  }

  .stats-total {
    color: var(--ui-color-foreground-muted);
  }

  .stats-total-count {
    font-weight: 500;
    color: var(--ui-color-foreground);
  }

  .stats-selected {
    margin-left: 0.375rem;
    color: var(--ui-color-primary);
  }

  .stats-pages {
    color: var(--ui-color-foreground-subtle);
  }

  /* 评论列表容器 */
  .comment-list-container {
    min-height: 400px;
    max-height: calc(100vh - 320px);
    overflow-y: auto;
    padding: 4px;
  }

  /* 瀑布流布局 */
  .masonry-container {
    column-count: 4;
    column-gap: 12px;
  }

  @media (max-width: 1280px) {
    .masonry-container {
      column-count: 3;
    }
  }

  @media (max-width: 1024px) {
    .masonry-container {
      column-count: 2;
    }
  }

  @media (max-width: 640px) {
    .masonry-container {
      column-count: 1;
    }
  }

  .comment-card {
    position: relative;
    overflow: hidden;
    break-inside: avoid;
    margin-bottom: 12px;
    cursor: pointer;
    border-radius: var(--ui-radius-lg);
    border: 2px solid var(--ui-color-border);
    background: var(--ui-color-surface);
    padding: 0.75rem;
    box-shadow: var(--ui-shadow-xs);
    transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
  }

  .comment-card:hover {
    border-color: var(--ui-color-border-strong);
    box-shadow: var(--ui-shadow-md);
    transform: translateY(-1px);
  }

  .comment-card--selected {
    border-color: var(--ui-color-primary);
    box-shadow: 0 0 0 2px var(--ui-color-primary-soft);
  }

  .comment-card--selected:hover {
    border-color: var(--ui-color-primary);
  }

  .comment-card-check {
    position: absolute;
    right: 0.5rem;
    top: 0.5rem;
    color: var(--ui-color-primary);
  }

  .comment-check-icon {
    width: 1rem;
    height: 1rem;
  }

  .comment-card-header {
    margin-bottom: 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .avatar-wrapper {
    flex-shrink: 0;
  }

  .avatar-img {
    height: 2rem;
    width: 2rem;
    border-radius: 9999px;
    object-fit: cover;
    border: 2px solid var(--ui-color-border);
  }

  .avatar-fallback {
    display: flex;
    height: 2rem;
    width: 2rem;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    background: var(--ui-color-surface-muted);
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--ui-color-foreground-secondary);
  }

  .comment-author-meta {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }

  .comment-author-name {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--ui-color-foreground);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .comment-content {
    word-break: break-word;
    font-size: 0.875rem;
    color: var(--ui-color-foreground-secondary);
  }

  /* 选择模式下禁用内容中的链接点击，避免误跳转 */
  .comment-content :deep(a) {
    pointer-events: none;
    color: inherit;
    text-decoration: none;
    cursor: default;
  }

  .pagination-bar {
    margin-top: 1rem;
    display: flex;
    justify-content: center;
  }
}
</style>
