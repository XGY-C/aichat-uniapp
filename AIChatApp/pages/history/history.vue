<template>
  <view class="history-page">
    <!-- 自定义导航栏 -->
    <view class="custom-navbar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="navbar-content">
        <text class="navbar-title">历史对话</text>
        <view class="navbar-actions">
          <view class="action-btn" @click="clearAll">
            <text class="iconfont icon-trash"></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 搜索框 -->
    <view class="search-bar">
      <view class="search-input-wrapper">
        <text class="iconfont icon-search"></text>
        <input 
          class="search-input" 
          v-model="searchKeyword"
          placeholder="搜索历史记录"
          confirm-type="search"
        />
        <text v-if="searchKeyword" class="clear-btn" @click="searchKeyword = ''">✕</text>
      </view>
    </view>

    <!-- 会话列表 -->
    <scroll-view class="conversation-list" scroll-y>
      <view v-if="filteredConversations.length === 0" class="empty-state">
        <view class="empty-icon">📜</view>
        <text class="empty-text">暂无历史对话</text>
      </view>

      <view v-else>
        <view 
          v-for="(conversation, index) in filteredConversations" 
          :key="conversation.id"
          class="conversation-item"
          :class="{ active: currentConversationId === conversation.id }"
          @click="selectConversation(conversation.id)"
        >
          <view class="conversation-left">
            <view class="conversation-icon">💬</view>
            <view class="conversation-info">
              <text class="conversation-title">{{ conversation.title }}</text>
              <view class="conversation-meta">
                <text class="conversation-time">{{ formatTime(conversation.updatedAt) }}</text>
                <text class="conversation-count">{{ conversation.messageCount }}条消息</text>
              </view>
            </view>
          </view>
          <view class="conversation-actions">
            <view class="action-btn-small" @click.stop="exportConversation(conversation)">
              <text class="iconfont icon-export"></text>
            </view>
            <view class="action-btn-small" @click.stop="showDeleteConfirm(conversation)">
              <text class="iconfont icon-delete"></text>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 删除确认弹窗 -->
    <view v-if="showDeleteModal" class="modal-overlay" @click="showDeleteModal = false">
      <view class="delete-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">删除对话</text>
          <text class="modal-close" @click="showDeleteModal = false">✕</text>
        </view>
        <view class="modal-content">
          <text>确定要删除 "{{ selectedConversation?.title }}" 吗？此操作不可恢复。</text>
        </view>
        <view class="modal-footer">
          <button class="btn-cancel" @click="showDeleteModal = false">取消</button>
          <button class="btn-delete" @click="confirmDelete">删除</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { mapState, mapActions } from 'pinia'
import { useChatStore } from '@/store/index.js'
import { formatTime } from '@/utils/markdown.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      searchKeyword: '',
      showDeleteModal: false,
      selectedConversation: null
    }
  },
  
  computed: {
    ...mapState(useChatStore, ['conversations', 'currentConversationId']),
    
    filteredConversations() {
      if (!this.searchKeyword.trim()) {
        return this.conversations
      }
      
      const keyword = this.searchKeyword.toLowerCase()
      return this.conversations.filter(c => 
        c.title.toLowerCase().includes(keyword)
      )
    }
  },
  
  onLoad() {
    const systemInfo = uni.getSystemInfoSync()
    this.statusBarHeight = systemInfo.statusBarHeight || 0
  },
  
  methods: {
    ...mapActions(useChatStore, ['switchConversation', 'deleteConversation']),
    
    formatTime(timestamp) {
      return formatTime(timestamp)
    },
    
    // 选择会话
    selectConversation(id) {
      this.switchConversation(id)
      uni.switchTab({
        url: '/pages/index/index'
      })
    },
    
    // 显示删除确认
    showDeleteConfirm(conversation) {
      this.selectedConversation = conversation
      this.showDeleteModal = true
    },
    
    // 确认删除
    confirmDelete() {
      if (this.selectedConversation) {
        this.deleteConversation(this.selectedConversation.id)
        this.showDeleteModal = false
        this.selectedConversation = null
        
        uni.showToast({
          title: '已删除',
          icon: 'success'
        })
      }
    },
    
    // 清空所有
    clearAll() {
      if (this.conversations.length === 0) {
        uni.showToast({
          title: '暂无数据',
          icon: 'none'
        })
        return
      }
      
      uni.showModal({
        title: '清空历史',
        content: `确定要删除全部 ${this.conversations.length} 条对话记录吗？`,
        confirmColor: '#FF3B30',
        success: (res) => {
          if (res.confirm) {
            // 删除所有会话
            this.conversations.forEach(c => {
              uni.removeStorageSync(`messages_${c.id}`)
            })
            
            // 清空状态
            this.$store.state.chat.conversations = []
            this.$store.state.chat.currentConversationId = null
            this.$store.state.chat.messages = []
            
            // 清除存储
            uni.removeStorageSync('conversations')
            uni.removeStorageSync('currentConversationId')
            
            uni.showToast({
              title: '已清空',
              icon: 'success'
            })
          }
        }
      })
    },
    
    // 导出会话
    exportConversation(conversation) {
      // TODO: 实现导出功能
      uni.showToast({
        title: '导出功能开发中',
        icon: 'none'
      })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/styles/variables.scss';
@import '@/styles/common.scss';

.history-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: $bg-color;
}

// 自定义导航栏
.custom-navbar {
  background-color: $bg-white;
  border-bottom: 1rpx solid $border-color;
  box-shadow: $shadow-sm;
  
  .navbar-content {
    @include flex-between;
    padding: 0 $spacing-md;
    height: 88rpx;
  }
  
  .navbar-title {
    font-size: $font-size-lg;
    font-weight: 600;
    color: $text-color;
  }
  
  .navbar-actions {
    .action-btn {
      width: 72rpx;
      height: 72rpx;
      @include flex-center;
      border-radius: $radius-round;
      background-color: $bg-gray;
      
      &:active {
        background-color: $border-light;
      }
      
      .iconfont {
        font-size: $font-size-lg;
        color: $error-color;
      }
    }
  }
}

// 搜索栏
.search-bar {
  padding: $spacing-md;
  background-color: $bg-white;
  
  .search-input-wrapper {
    @include flex-center;
    background-color: $bg-gray;
    border-radius: $radius-lg;
    padding: $spacing-sm $spacing-md;
    
    .icon-search {
      font-size: $font-size-md;
      color: $text-tertiary;
      margin-right: $spacing-sm;
    }
    
    .search-input {
      flex: 1;
      font-size: $font-size-md;
      background-color: transparent;
    }
    
    .clear-btn {
      font-size: $font-size-sm;
      color: $text-tertiary;
      padding: $spacing-xs;
      
      &:active {
        opacity: 0.6;
      }
    }
  }
}

// 会话列表
.conversation-list {
  flex: 1;
  padding: $spacing-md;
}

.empty-state {
  @include flex-column;
  align-items: center;
  justify-content: center;
  padding: 120rpx $spacing-lg;
  
  .empty-icon {
    font-size: 100rpx;
    margin-bottom: $spacing-lg;
  }
  
  .empty-text {
    font-size: $font-size-md;
    color: $text-secondary;
  }
}

.conversation-item {
  @include flex-between;
  background-color: $bg-white;
  border-radius: $radius-lg;
  padding: $spacing-md;
  margin-bottom: $spacing-sm;
  box-shadow: $shadow-sm;
  
  &.active {
    border: 2rpx solid $primary-color;
  }
  
  &:active {
    background-color: $bg-gray;
  }
  
  .conversation-left {
    @include flex-center;
    flex: 1;
  }
  
  .conversation-icon {
    width: 80rpx;
    height: 80rpx;
    border-radius: $radius-lg;
    background-color: $bg-gray;
    @include flex-center;
    font-size: 40rpx;
    margin-right: $spacing-md;
    flex-shrink: 0;
  }
  
  .conversation-info {
    flex: 1;
    min-width: 0;
    
    .conversation-title {
      font-size: $font-size-md;
      font-weight: 500;
      color: $text-color;
      @include text-ellipsis(1);
      display: block;
      margin-bottom: $spacing-xs;
    }
    
    .conversation-meta {
      @include flex-center;
      
      .conversation-time {
        font-size: $font-size-xs;
        color: $text-tertiary;
      }
      
      .conversation-count {
        font-size: $font-size-xs;
        color: $text-tertiary;
        margin-left: $spacing-sm;
        
        &::before {
          content: '·';
          margin-right: $spacing-sm;
        }
      }
    }
  }
  
  .conversation-actions {
    @include flex-center;
    margin-left: $spacing-sm;
    
    .action-btn-small {
      width: 64rpx;
      height: 64rpx;
      @include flex-center;
      margin-left: $spacing-xs;
      border-radius: $radius-round;
      
      &:active {
        background-color: $border-light;
      }
      
      .iconfont {
        font-size: $font-size-md;
        color: $text-secondary;
      }
    }
  }
}

// 删除确认弹窗
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  @include flex-center;
  
  .delete-modal {
    width: 85%;
    background-color: $bg-white;
    border-radius: $radius-xl;
    overflow: hidden;
    
    .modal-header {
      @include flex-between;
      padding: $spacing-md;
      border-bottom: 1rpx solid $border-light;
      
      .modal-title {
        font-size: $font-size-lg;
        font-weight: 600;
        color: $text-color;
      }
      
      .modal-close {
        font-size: $font-size-xl;
        color: $text-secondary;
        padding: $spacing-xs;
        
        &:active {
          opacity: 0.6;
        }
      }
    }
    
    .modal-content {
      padding: $spacing-lg $spacing-md;
      font-size: $font-size-md;
      color: $text-color;
      line-height: 1.6;
    }
    
    .modal-footer {
      @include flex-center;
      padding: $spacing-md;
      border-top: 1rpx solid $border-light;
      
      button {
        flex: 1;
        height: 88rpx;
        @include flex-center;
        font-size: $font-size-md;
        border: none;
        border-radius: $radius-md;
        
        &.btn-cancel {
          background-color: $bg-gray;
          color: $text-color;
          margin-right: $spacing-md;
        }
        
        &.btn-delete {
          background-color: $error-color;
          color: $text-white;
        }
      }
    }
  }
}
</style>
