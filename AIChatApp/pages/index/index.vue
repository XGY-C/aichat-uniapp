<template>
  <view class="chat-page">
    <!-- 自定义导航栏 -->
    <view class="custom-navbar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="navbar-content">
        <view class="model-selector" @click="showModelPicker = true">
          <text class="model-name">{{ currentModelName }}</text>
          <text class="iconfont icon-down"></text>
        </view>
        <view class="navbar-actions">
          <view class="action-btn" @click="createNewChat">
            <text class="iconfont icon-plus"></text>
          </view>
          <view class="action-btn" @click="goToHistory">
            <text class="iconfont icon-history"></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 聊天内容区域 -->
    <scroll-view 
      class="chat-scroll" 
      scroll-y 
      :scroll-top="scrollTop"
      :scroll-into-view="scrollIntoView"
      scroll-with-animation
      @scroll="onScroll"
    >
      <view class="chat-container">
        <!-- 空状态 -->
        <view v-if="messages.length === 0" class="empty-state">
          <view class="empty-icon">💬</view>
          <text class="empty-title">开始新的对话</text>
          <text class="empty-subtitle">输入问题，AI 将为你解答</text>
          
          <!-- 快捷建议 -->
          <view class="suggestions">
            <view 
              v-for="(item, index) in suggestions" 
              :key="index"
              class="suggestion-item"
              @click="sendSuggestion(item)"
            >
              {{ item }}
            </view>
          </view>
        </view>

        <!-- 消息列表 -->
        <view v-else class="message-list">
          <view 
            v-for="(message, index) in messages" 
            :key="message.id"
            :id="'msg-' + index"
            class="message-item"
            :class="message.role"
          >
            <view class="message-avatar">
              <text v-if="message.role === 'user'">👤</text>
              <text v-else>🤖</text>
            </view>
            <view class="message-content-wrapper">
              <view class="message-info">
                <text class="message-sender">{{ message.role === 'user' ? '你' : 'AI' }}</text>
                <text class="message-time">{{ formatTime(message.createdAt) }}</text>
              </view>
              <view class="message-bubble">
                <!-- 用户消息 -->
                <text v-if="message.role === 'user'" class="user-message">{{ message.content }}</text>
                
                <!-- AI 消息 - Markdown 渲染 -->
                <view v-else class="ai-message">
                  <view v-for="(block, blockIndex) in parseMessageContent(message.content)" :key="blockIndex">
                    <!-- 代码块 -->
                    <view v-if="block.type === 'code'" class="code-block-wrapper">
                      <view class="code-header">
                        <text class="code-language">{{ block.language || 'code' }}</text>
                        <text class="copy-btn" @click="copyCode(block.content)">复制</text>
                      </view>
                      <scroll-view class="code-scroll" scroll-x>
                        <pre class="code-content"><code>{{ block.content }}</code></pre>
                      </scroll-view>
                    </view>
                    
                    <!-- 段落 -->
                    <view v-else-if="block.type === 'paragraph'" class="paragraph" v-html="processInline(block.content)"></view>
                    
                    <!-- 标题 -->
                    <view v-else-if="block.type === 'heading'" :class="['heading', 'h' + block.level]" v-html="processInline(block.content)"></view>
                    
                    <!-- 列表 -->
                    <view v-else-if="block.type === 'list'" class="list-wrapper">
                      <view v-if="block.listType === 'ordered'" class="ordered-list">
                        <view v-for="(item, itemIndex) in block.items" :key="itemIndex" class="list-item">
                          <text class="list-number">{{ item.order }}.</text>
                          <text class="list-content" v-html="processInline(item.content)"></text>
                        </view>
                      </view>
                      <view v-else class="bullet-list">
                        <view v-for="(item, itemIndex) in block.items" :key="itemIndex" class="list-item">
                          <text class="bullet-dot">•</text>
                          <text class="list-content" v-html="processInline(item.content)"></text>
                        </view>
                      </view>
                    </view>
                    
                    <!-- 引用 -->
                    <view v-else-if="block.type === 'quote'" class="quote-block">
                      <text class="quote-content">{{ block.content }}</text>
                    </view>
                    
                    <!-- 表格 -->
                    <view v-else-if="block.type === 'table'" class="table-wrapper">
                      <scroll-view class="table-scroll" scroll-x>
                        <view class="table">
                          <view class="table-row header-row">
                            <view v-for="(header, hIndex) in block.headers" :key="hIndex" class="table-cell header-cell">
                              {{ header }}
                            </view>
                          </view>
                          <view v-for="(row, rIndex) in block.rows" :key="rIndex" class="table-row">
                            <view v-for="(cell, cIndex) in row" :key="cIndex" class="table-cell">
                              {{ cell }}
                            </view>
                          </view>
                        </view>
                      </scroll-view>
                    </view>
                  </view>
                  
                  <!-- 生成中指示器 -->
                  <view v-if="generating && index === messages.length - 1 && message.role === 'assistant'" class="typing-indicator">
                    <text class="dot">●</text>
                    <text class="dot">●</text>
                    <text class="dot">●</text>
                  </view>
                </view>
              </view>
              
              <!-- 消息操作 -->
              <view class="message-actions">
                <view class="action-item" @click="copyMessage(message.content)">
                  <text class="iconfont icon-copy"></text>
                </view>
                <view v-if="message.role === 'assistant'" class="action-item" @click="regenerateMessage">
                  <text class="iconfont icon-refresh"></text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 输入区域 -->
    <view class="input-area" :class="{ 'safe-area-bottom': safeAreaBottom }">
      <view class="input-container">
        <textarea 
          class="message-input"
          v-model="inputText"
          placeholder="输入消息..."
          :maxlength="4000"
          :auto-height="true"
          :max-height="200"
          @confirm="sendMessage"
        />
        <view class="input-actions">
          <view class="action-btn-small" @click="chooseImage">
            <text class="iconfont icon-image"></text>
          </view>
          <view 
            class="send-btn"
            :class="{ disabled: !inputText.trim() || generating }"
            @click="sendMessage"
          >
            <text class="iconfont icon-send"></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 停止生成按钮 -->
    <view v-if="generating" class="stop-generating" @click="stopGenerating">
      <text class="iconfont icon-stop"></text>
      <text>停止生成</text>
    </view>

    <!-- 模型选择器 -->
    <view v-if="showModelPicker" class="modal-overlay" @click="showModelPicker = false">
      <view class="model-picker" @click.stop>
        <view class="picker-header">
          <text class="picker-title">选择模型</text>
          <text class="picker-close" @click="showModelPicker = false">✕</text>
        </view>
        <scroll-view class="picker-content" scroll-y>
          <view 
            v-for="model in availableModels" 
            :key="model.id"
            class="model-option"
            :class="{ active: currentModel === model.id }"
            @click="selectModel(model)"
          >
            <view class="model-info">
              <text class="model-name">{{ model.name }}</text>
              <text class="model-provider">{{ model.provider }}</text>
            </view>
            <text class="model-desc">{{ model.description }}</text>
            <view v-if="currentModel === model.id" class="check-mark">✓</view>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { mapState, mapActions, mapGetters } from 'pinia'
import { useChatStore } from '@/store/index.js'
import { streamChatRequest, formatErrorMessage } from '@/utils/api.js'
import { parseMarkdown, processInlineText, formatTime } from '@/utils/markdown.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      safeAreaBottom: false,
      inputText: '',
      scrollTop: 0,
      scrollIntoView: '',
      showModelPicker: false,
      generating: false,
      requestTask: null,
      suggestions: [
        '如何用 Python 实现快速排序？',
        '解释一下量子力学的基本原理',
        '帮我写一封求职邮件',
        '推荐几本值得读的书'
      ]
    }
  },
  
  computed: {
    ...mapState(useChatStore, ['messages', 'currentConversationId', 'currentModel', 'apiKey', 'apiBaseUrl', 'systemPrompt', 'temperature', 'maxTokens', 'conversations']),
    ...mapGetters(useChatStore, ['availableModels', 'currentConversation']),
    
    currentModelName() {
      const model = this.availableModels.find(m => m.id === this.currentModel)
      return model ? model.name : this.currentModel
    }
  },
  
  onLoad() {
    // 获取状态栏高度
    const systemInfo = uni.getSystemInfoSync()
    this.statusBarHeight = systemInfo.statusBarHeight || 0
    this.safeAreaBottom = systemInfo.safeArea?.bottom > 0
    
    // 加载存储数据
    this.loadFromStorage()
    
    // 如果没有当前会话，创建一个
    if (!this.currentConversationId) {
      this.createConversation()
    }
  },
  
  methods: {
    ...mapActions(useChatStore, ['addMessage', 'updateLastMessage', 'createConversation', 'switchConversation', 'loadFromStorage']),
    
    // 发送消息
    async sendMessage() {
      const content = this.inputText.trim()
      if (!content || this.generating) return
      
      // 检查 API Key
      if (!this.apiKey) {
        uni.showModal({
          title: '提示',
          content: '请先在设置中配置 API Key',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) {
              uni.switchTab({ url: '/pages/settings/settings' })
            }
          }
        })
        return
      }
      
      // 添加用户消息
      this.addMessage('user', content)
      this.inputText = ''
      
      // 滚动到底部
      this.scrollToBottom()
      
      // 开始生成回复
      await this.generateResponse()
    },
    
    // 生成 AI 回复
    async generateResponse() {
      this.generating = true
      
      // 添加空的 AI 消息占位
      this.addMessage('assistant', '')
      
      let fullContent = ''
      
      try {
        // 准备消息历史（限制最近 20 条）
        const recentMessages = this.messages.slice(-20).map(m => ({
          role: m.role,
          content: m.content
        }))
        
        // 移除最后一条空消息
        recentMessages.pop()
        
        // 发起流式请求
        await streamChatRequest(recentMessages, {
          apiKey: this.apiKey,
          baseUrl: this.apiBaseUrl,
          model: this.currentModel,
          temperature: this.temperature,
          maxTokens: this.maxTokens,
          systemPrompt: this.systemPrompt,
          onChunk: (chunk) => {
            fullContent += chunk
            this.updateLastMessage(fullContent)
            this.scrollToBottom()
          },
          onComplete: () => {
            this.generating = false
            this.requestTask = null
          },
          onError: (error) => {
            console.error('Generation error:', error)
            this.generating = false
            this.requestTask = null
            
            if (fullContent) {
              this.updateLastMessage(fullContent + '\n\n[响应中断：' + formatErrorMessage(error) + ']')
            } else {
              this.updateLastMessage('[生成失败] ' + formatErrorMessage(error))
            }
          }
        })
      } catch (error) {
        console.error('Generate response error:', error)
        this.generating = false
        
        if (!fullContent) {
          this.updateLastMessage('[请求失败] ' + formatErrorMessage(error))
        }
      }
    },
    
    // 停止生成
    stopGenerating() {
      if (this.requestTask) {
        this.requestTask.abort()
        this.requestTask = null
      }
      this.generating = false
    },
    
    // 滚动到底部
    scrollToBottom() {
      this.$nextTick(() => {
        const query = uni.createSelectorQuery().in(this)
        query.select('.chat-scroll').boundingClientRect()
        query.select('.chat-container').boundingClientRect()
        query.exec((res) => {
          if (res[0] && res[1]) {
            const scrollView = res[0]
            const container = res[1]
            this.scrollTop = container.height - scrollView.height
          }
        })
      })
    },
    
    // 解析消息内容
    parseMessageContent(content) {
      return parseMarkdown(content)
    },
    
    // 处理行内样式
    processInline(text) {
      return processInlineText(text)
    },
    
    // 格式化时间
    formatTime(timestamp) {
      return formatTime(timestamp)
    },
    
    // 复制消息
    copyMessage(content) {
      uni.setClipboardData({
        data: content,
        success: () => {
          uni.showToast({
            title: '已复制',
            icon: 'success'
          })
        }
      })
    },
    
    // 复制代码
    copyCode(code) {
      uni.setClipboardData({
        data: code,
        success: () => {
          uni.showToast({
            title: '代码已复制',
            icon: 'success'
          })
        }
      })
    },
    
    // 重新生成
    regenerateMessage() {
      if (this.messages.length < 2) return
      
      // 移除最后两条消息（用户和 AI）
      const lastUserMessage = this.messages[this.messages.length - 2]
      if (lastUserMessage.role !== 'user') return
      
      this.messages.pop()
      this.messages.pop()
      
      // 重新发送用户消息
      this.inputText = lastUserMessage.content
      this.sendMessage()
    },
    
    // 发送快捷建议
    sendSuggestion(text) {
      this.inputText = text
      this.sendMessage()
    },
    
    // 创建新聊天
    createNewChat() {
      uni.showModal({
        title: '新建对话',
        content: '确定要开始新的对话吗？',
        success: (res) => {
          if (res.confirm) {
            this.createConversation()
          }
        }
      })
    },
    
    // 跳转到历史记录
    goToHistory() {
      uni.switchTab({
        url: '/pages/history/history'
      })
    },
    
    // 选择模型
    selectModel(model) {
      this.currentModel = model.id
      this.showModelPicker = false
      
      // 更新当前会话的模型
      if (this.currentConversation) {
        this.currentConversation.model = model.id
        this.saveToStorage()
      }
      
      uni.showToast({
        title: `已切换到 ${model.name}`,
        icon: 'success'
      })
    },
    
    // 选择图片
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePath = res.tempFilePaths[0]
          // TODO: 实现图片上传和多模态支持
          uni.showToast({
            title: '图片功能开发中',
            icon: 'none'
          })
        }
      })
    },
    
    // 滚动事件
    onScroll(e) {
      // 可以用于实现"回到顶部"按钮显示逻辑
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/styles/variables.scss';
@import '@/styles/common.scss';

.chat-page {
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
  
  .model-selector {
    @include flex-center;
    padding: $spacing-xs $spacing-sm;
    background-color: $bg-gray;
    border-radius: $radius-md;
    
    .model-name {
      font-size: $font-size-md;
      font-weight: 600;
      color: $text-color;
      margin-right: $spacing-xs;
    }
    
    .icon-down {
      font-size: $font-size-sm;
      color: $text-secondary;
    }
  }
  
  .navbar-actions {
    @include flex-center;
    
    .action-btn {
      width: 72rpx;
      height: 72rpx;
      @include flex-center;
      margin-left: $spacing-sm;
      border-radius: $radius-round;
      background-color: $bg-gray;
      
      &:active {
        background-color: $border-light;
      }
      
      .iconfont {
        font-size: $font-size-lg;
        color: $text-color;
      }
    }
  }
}

// 聊天滚动区域
.chat-scroll {
  flex: 1;
  overflow-y: auto;
}

.chat-container {
  min-height: 100%;
  padding: $spacing-md;
  padding-bottom: calc(#{$spacing-md} + env(safe-area-inset-bottom));
}

// 空状态
.empty-state {
  @include flex-column;
  align-items: center;
  justify-content: center;
  padding: 120rpx $spacing-lg;
  
  .empty-icon {
    font-size: 120rpx;
    margin-bottom: $spacing-lg;
  }
  
  .empty-title {
    font-size: $font-size-xl;
    font-weight: 600;
    color: $text-color;
    margin-bottom: $spacing-sm;
  }
  
  .empty-subtitle {
    font-size: $font-size-md;
    color: $text-secondary;
    margin-bottom: $spacing-lg;
  }
  
  .suggestions {
    width: 100%;
    
    .suggestion-item {
      background-color: $bg-white;
      padding: $spacing-md;
      border-radius: $radius-lg;
      margin-bottom: $spacing-sm;
      font-size: $font-size-md;
      color: $text-color;
      box-shadow: $shadow-sm;
      
      &:active {
        background-color: $bg-gray;
      }
    }
  }
}

// 消息列表
.message-list {
  padding-bottom: $spacing-lg;
}

.message-item {
  display: flex;
  margin-bottom: $spacing-lg;
  
  &.user {
    flex-direction: row-reverse;
    
    .message-content-wrapper {
      align-items: flex-end;
      
      .message-info {
        flex-direction: row-reverse;
        
        .message-sender {
          margin-left: $spacing-xs;
          margin-right: 0;
        }
      }
      
      .message-bubble {
        .user-message {
          background: $message-user-bg;
          color: $message-user-text;
        }
      }
    }
  }
  
  .message-avatar {
    width: 80rpx;
    height: 80rpx;
    border-radius: $radius-round;
    background-color: $bg-gray;
    @include flex-center;
    font-size: 40rpx;
    flex-shrink: 0;
    margin: 0 $spacing-sm;
  }
  
  .message-content-wrapper {
    flex: 1;
    max-width: 75%;
    @include flex-column;
    
    .message-info {
      @include flex-center;
      margin-bottom: $spacing-xs;
      
      .message-sender {
        font-size: $font-size-sm;
        font-weight: 600;
        color: $text-color;
      }
      
      .message-time {
        font-size: $font-size-xs;
        color: $text-tertiary;
        margin-left: $spacing-xs;
      }
    }
    
    .message-bubble {
      padding: $spacing-md;
      border-radius: $radius-lg;
      font-size: $font-size-md;
      line-height: 1.6;
      word-wrap: break-word;
      
      .user-message {
        display: inline-block;
        padding: $spacing-sm $spacing-md;
        border-radius: $radius-lg;
      }
      
      .ai-message {
        color: $text-color;
        
        .code-block-wrapper {
          margin: $spacing-md 0;
          border-radius: $radius-md;
          overflow: hidden;
          background-color: $code-bg;
          border: 1rpx solid $code-border;
          
          .code-header {
            @include flex-between;
            padding: $spacing-xs $spacing-sm;
            background-color: rgba(0, 0, 0, 0.05);
            
            .code-language {
              font-size: $font-size-xs;
              color: $text-secondary;
              font-family: monospace;
            }
            
            .copy-btn {
              font-size: $font-size-xs;
              color: $primary-color;
              
              &:active {
                opacity: 0.6;
              }
            }
          }
          
          .code-scroll {
            max-height: 600rpx;
            
            .code-content {
              padding: $spacing-sm;
              margin: 0;
              font-family: 'SF Mono', Monaco, Consolas, monospace;
              font-size: $font-size-sm;
              line-height: 1.5;
              white-space: pre;
              overflow-x: auto;
            }
          }
        }
        
        .paragraph {
          margin: $spacing-sm 0;
        }
        
        .heading {
          font-weight: 600;
          margin: $spacing-md 0 $spacing-sm;
          
          &.h1 { font-size: $font-size-xxl; }
          &.h2 { font-size: $font-size-xl; }
          &.h3 { font-size: $font-size-lg; }
          &.h4 { font-size: $font-size-md; }
        }
        
        .list-wrapper {
          margin: $spacing-sm 0;
          
          .list-item {
            @include flex-center;
            align-items: flex-start;
            margin: $spacing-xs 0;
            
            .list-number, .bullet-dot {
              margin-right: $spacing-xs;
              color: $text-secondary;
            }
            
            .list-content {
              flex: 1;
            }
          }
        }
        
        .quote-block {
          border-left: 4rpx solid $primary-color;
          padding-left: $spacing-md;
          margin: $spacing-md 0;
          
          .quote-content {
            color: $text-secondary;
            font-style: italic;
          }
        }
        
        .table-wrapper {
          margin: $spacing-md 0;
          
          .table-scroll {
            max-width: 100%;
          }
          
          .table {
            display: table;
            min-width: 100%;
            border-collapse: collapse;
            
            .table-row {
              display: table-row;
              
              &.header-row {
                background-color: $bg-gray;
              }
              
              .table-cell {
                display: table-cell;
                padding: $spacing-sm;
                border: 1rpx solid $border-color;
                font-size: $font-size-sm;
              }
              
              .header-cell {
                font-weight: 600;
                background-color: $bg-gray;
              }
            }
          }
        }
        
        .typing-indicator {
          @include flex-center;
          margin-top: $spacing-sm;
          
          .dot {
            font-size: $font-size-sm;
            color: $text-tertiary;
            margin-right: $spacing-xs;
            animation: pulse 1.4s infinite;
            
            &:nth-child(2) {
              animation-delay: 0.2s;
            }
            
            &:nth-child(3) {
              animation-delay: 0.4s;
              margin-right: 0;
            }
          }
        }
      }
    }
    
    .message-actions {
      @include flex-center;
      margin-top: $spacing-xs;
      opacity: 0;
      transition: opacity $transition-fast;
      
      .action-item {
        width: 56rpx;
        height: 56rpx;
        @include flex-center;
        margin-left: $spacing-xs;
        border-radius: $radius-round;
        background-color: transparent;
        
        &:active {
          background-color: $bg-gray;
        }
        
        .iconfont {
          font-size: $font-size-sm;
          color: $text-tertiary;
        }
      }
    }
    
    &:hover .message-actions {
      opacity: 1;
    }
  }
}

// 输入区域
.input-area {
  background-color: $bg-white;
  border-top: 1rpx solid $border-color;
  padding: $spacing-md;
  
  .input-container {
    @include flex-center;
    align-items: flex-end;
    background-color: $bg-gray;
    border-radius: $radius-xl;
    padding: $spacing-sm;
  }
  
  .message-input {
    flex: 1;
    max-height: 200rpx;
    min-height: 72rpx;
    padding: $spacing-sm $spacing-md;
    font-size: $font-size-md;
    line-height: 1.5;
    background-color: transparent;
  }
  
  .input-actions {
    @include flex-center;
    margin-left: $spacing-sm;
    
    .action-btn-small {
      width: 72rpx;
      height: 72rpx;
      @include flex-center;
      border-radius: $radius-round;
      
      &:active {
        background-color: $border-light;
      }
      
      .iconfont {
        font-size: $font-size-lg;
        color: $text-secondary;
      }
    }
    
    .send-btn {
      width: 80rpx;
      height: 80rpx;
      @include flex-center;
      margin-left: $spacing-xs;
      background: $message-user-bg;
      border-radius: $radius-round;
      
      &.disabled {
        opacity: 0.5;
      }
      
      &:active:not(.disabled) {
        opacity: 0.8;
      }
      
      .iconfont {
        font-size: $font-size-xl;
        color: $text-white;
      }
    }
  }
}

// 停止生成按钮
.stop-generating {
  position: fixed;
  bottom: calc(200rpx + env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  @include flex-center;
  padding: $spacing-sm $spacing-lg;
  background-color: $bg-white;
  border-radius: $radius-xl;
  box-shadow: $shadow-lg;
  z-index: 100;
  
  text {
    font-size: $font-size-sm;
    color: $error-color;
    margin-left: $spacing-xs;
  }
  
  .icon-stop {
    font-size: $font-size-md;
    color: $error-color;
  }
  
  &:active {
    opacity: 0.8;
  }
}

// 模型选择器
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  @include flex-center;
  
  .model-picker {
    width: 90%;
    max-height: 70vh;
    background-color: $bg-white;
    border-radius: $radius-xl;
    overflow: hidden;
    
    .picker-header {
      @include flex-between;
      padding: $spacing-md;
      border-bottom: 1rpx solid $border-color;
      
      .picker-title {
        font-size: $font-size-lg;
        font-weight: 600;
        color: $text-color;
      }
      
      .picker-close {
        font-size: $font-size-xl;
        color: $text-secondary;
        padding: $spacing-xs;
        
        &:active {
          opacity: 0.6;
        }
      }
    }
    
    .picker-content {
      max-height: 60vh;
      
      .model-option {
        padding: $spacing-md;
        border-bottom: 1rpx solid $border-light;
        position: relative;
        
        &.active {
          background-color: rgba($primary-color, 0.05);
        }
        
        &:active {
          background-color: $bg-gray;
        }
        
        .model-info {
          @include flex-between;
          margin-bottom: $spacing-xs;
          
          .model-name {
            font-size: $font-size-md;
            font-weight: 600;
            color: $text-color;
          }
          
          .model-provider {
            font-size: $font-size-xs;
            color: $text-tertiary;
          }
        }
        
        .model-desc {
          font-size: $font-size-sm;
          color: $text-secondary;
        }
        
        .check-mark {
          position: absolute;
          right: $spacing-md;
          top: 50%;
          transform: translateY(-50%);
          width: 40rpx;
          height: 40rpx;
          @include flex-center;
          background-color: $primary-color;
          color: $text-white;
          border-radius: $radius-round;
          font-size: $font-size-sm;
        }
      }
    }
  }
}
</style>
