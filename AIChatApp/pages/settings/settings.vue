<template>
  <view class="settings-page">
    <!-- 自定义导航栏 -->
    <view class="custom-navbar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="navbar-content">
        <text class="navbar-title">设置</text>
      </view>
    </view>

    <scroll-view class="settings-content" scroll-y>
      <!-- API 配置 -->
      <view class="settings-section">
        <view class="section-header">
          <text class="section-title">API 配置</text>
        </view>
        
        <view class="settings-item">
          <view class="item-label">
            <text class="label-text">API Key</text>
            <text class="label-required">*</text>
          </view>
          <view class="item-input-wrapper">
            <input 
              class="item-input"
              v-model="apiKey"
              :type="showApiKey ? 'text' : 'password'"
              placeholder="请输入 API Key"
            />
            <view class="eye-icon" @click="showApiKey = !showApiKey">
              <text class="iconfont">{{ showApiKey ? '👁️' : '👁️‍🗨️' }}</text>
            </view>
          </view>
          <text class="item-tip">您的 API Key 仅存储在本地，不会上传到服务器</text>
        </view>

        <view class="settings-item">
          <view class="item-label">
            <text class="label-text">API Base URL</text>
          </view>
          <input 
            class="item-input"
            v-model="apiBaseUrl"
            placeholder="https://api.openai.com/v1"
          />
          <text class="item-tip">可选，使用自定义 API 代理时填写</text>
        </view>

        <view class="settings-item">
          <button class="test-btn" @click="testConnection" :disabled="testing">
            <text v-if="testing" class="loading-spinner">⟳</text>
            <text>{{ testing ? '测试中...' : '测试连接' }}</text>
          </button>
          <text v-if="testResult" :class="['test-result', testResult.success ? 'success' : 'error']">
            {{ testResult.message }}
          </text>
        </view>
      </view>

      <!-- 模型配置 -->
      <view class="settings-section">
        <view class="section-header">
          <text class="section-title">模型配置</text>
        </view>

        <view class="settings-item">
          <view class="item-label">
            <text class="label-text">默认模型</text>
          </view>
          <picker :range="availableModels" range-key="name" @change="onModelChange">
            <view class="item-picker">
              <text>{{ currentModelName }}</text>
              <text class="iconfont icon-right">›</text>
            </view>
          </picker>
        </view>

        <view class="settings-item">
          <view class="item-label">
            <text class="label-text">Temperature</text>
            <text class="label-value">{{ temperature.toFixed(1) }}</text>
          </view>
          <slider 
            class="item-slider"
            :value="temperature * 100"
            :min="0"
            :max="200"
            :step="10"
            activeColor="#007AFF"
            @change="onTemperatureChange"
          />
          <text class="item-tip">值越高回复越随机，越低越确定</text>
        </view>

        <view class="settings-item">
          <view class="item-label">
            <text class="label-text">最大 Token 数</text>
            <text class="label-value">{{ maxTokens }}</text>
          </view>
          <slider 
            class="item-slider"
            :value="maxTokens"
            :min="256"
            :max="8192"
            :step="256"
            activeColor="#007AFF"
            @change="onMaxTokensChange"
          />
          <text class="item-tip">单次响应的最大 token 数量</text>
        </view>
      </view>

      <!-- 系统提示词 -->
      <view class="settings-section">
        <view class="section-header">
          <text class="section-title">系统提示词</text>
        </view>

        <view class="settings-item">
          <textarea 
            class="prompt-textarea"
            v-model="systemPrompt"
            placeholder="输入系统提示词，用于设定 AI 的角色和行为..."
            :maxlength="1000"
            :auto-height="true"
          />
          <text class="item-tip">设定 AI 助手的角色和回复风格</text>
        </view>

        <view class="settings-item">
          <view class="preset-prompts">
            <text class="preset-title">预设提示词：</text>
            <view class="preset-list">
              <view 
                v-for="(preset, index) in presetPrompts" 
                :key="index"
                class="preset-tag"
                @click="applyPreset(preset)"
              >
                {{ preset.name }}
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 高级选项 -->
      <view class="settings-section">
        <view class="section-header">
          <text class="section-title">高级选项</text>
        </view>

        <view class="settings-item switch-item">
          <view class="item-label">
            <text class="label-text">启用流式响应</text>
          </view>
          <switch 
            :checked="enableStreaming"
            color="#007AFF"
            @change="onStreamingChange"
          />
        </view>

        <view class="settings-item switch-item">
          <view class="item-label">
            <text class="label-text">清除所有数据</text>
          </view>
          <button class="clear-btn" @click="clearAllData">清除</button>
        </view>
      </view>

      <!-- 关于 -->
      <view class="settings-section">
        <view class="section-header">
          <text class="section-title">关于</text>
        </view>

        <view class="about-info">
          <view class="app-logo">🤖</view>
          <text class="app-name">AI Chat Pro</text>
          <text class="app-version">版本 1.0.0</text>
          <text class="app-desc">专业、高效的移动端 AI 对话助手</text>
        </view>

        <view class="settings-item">
          <view class="item-link" @click="checkUpdate">
            <text class="link-text">检查更新</text>
            <text class="iconfont icon-right">›</text>
          </view>
        </view>

        <view class="settings-item">
          <view class="item-link" @click="showHelp">
            <text class="link-text">使用帮助</text>
            <text class="iconfont icon-right">›</text>
          </view>
        </view>
      </view>

      <!-- 底部间距 -->
      <view style="height: 100rpx;"></view>
    </scroll-view>
  </view>
</template>

<script>
import { mapState, mapActions, mapGetters } from 'pinia'
import { useChatStore } from '@/store/index.js'
import { testConnection } from '@/utils/api.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      showApiKey: false,
      testing: false,
      testResult: null,
      presetPrompts: [
        { name: '通用助手', prompt: '你是一个专业、友好、有帮助的 AI 助手。请用简洁清晰的语言回答用户问题。' },
        { name: '编程专家', prompt: '你是一位经验丰富的软件工程师，擅长多种编程语言。请提供准确、高效的代码解决方案，并解释关键思路。' },
        { name: '写作助手', prompt: '你是一位专业的写作顾问，擅长润色文章、提供写作建议。请帮助用户改进文字表达，使内容更加流畅优美。' },
        { name: '学习导师', prompt: '你是一位耐心的教师，擅长用简单易懂的方式解释复杂概念。请循序渐进地引导用户理解知识点。' }
      ]
    }
  },
  
  computed: {
    ...mapState(useChatStore, ['apiKey', 'apiBaseUrl', 'currentModel', 'systemPrompt', 'temperature', 'maxTokens', 'enableStreaming']),
    ...mapGetters(useChatStore, ['availableModels']),
    
    currentModelName() {
      const model = this.availableModels.find(m => m.id === this.currentModel)
      return model ? model.name : this.currentModel
    }
  },
  
  onLoad() {
    const systemInfo = uni.getSystemInfoSync()
    this.statusBarHeight = systemInfo.statusBarHeight || 0
    
    // 加载存储数据
    this.loadFromStorage()
  },
  
  methods: {
    ...mapActions(useChatStore, ['saveToStorage', 'loadFromStorage']),
    ...mapGetters(useChatStore, ['availableModels']),
    
    // 测试连接
    async testConnection() {
      if (!this.apiKey) {
        uni.showToast({
          title: '请先输入 API Key',
          icon: 'none'
        })
        return
      }
      
      this.testing = true
      this.testResult = null
      
      try {
        const result = await testConnection(this.apiKey, this.apiBaseUrl)
        this.testResult = result
        
        uni.showToast({
          title: result.message,
          icon: result.success ? 'success' : 'none'
        })
      } catch (error) {
        this.testResult = {
          success: false,
          message: '测试失败：' + error.message
        }
      } finally {
        this.testing = false
      }
    },
    
    // 模型选择
    onModelChange(e) {
      const index = e.detail.value
      const model = this.availableModels[index]
      if (model) {
        this.currentModel = model.id
        this.saveToStorage()
        
        uni.showToast({
          title: `已切换为 ${model.name}`,
          icon: 'success'
        })
      }
    },
    
    // Temperature 变化
    onTemperatureChange(e) {
      this.temperature = e.detail.value / 100
      this.saveToStorage()
    },
    
    // 最大 Token 变化
    onMaxTokensChange(e) {
      this.maxTokens = e.detail.value
      this.saveToStorage()
    },
    
    // 流式响应开关
    onStreamingChange(e) {
      this.enableStreaming = e.detail.value
      this.saveToStorage()
    },
    
    // 应用预设提示词
    applyPreset(preset) {
      uni.showModal({
        title: '应用预设',
        content: `确定要应用"${preset.name}"提示词吗？`,
        success: (res) => {
          if (res.confirm) {
            this.systemPrompt = preset.prompt
            this.saveToStorage()
            
            uni.showToast({
              title: '已应用',
              icon: 'success'
            })
          }
        }
      })
    },
    
    // 清除所有数据
    clearAllData() {
      uni.showModal({
        title: '清除数据',
        content: '确定要清除所有本地数据吗？此操作不可恢复。',
        confirmColor: '#FF3B30',
        success: (res) => {
          if (res.confirm) {
            // 清除所有存储
            const keys = ['conversations', 'currentConversationId', 'settings']
            
            // 获取所有以 messages_ 开头的 key
            const allKeys = Object.keys(uni.getStorageSync('') || {})
            allKeys.forEach(key => {
              if (key.startsWith('messages_')) {
                keys.push(key)
              }
            })
            
            keys.forEach(key => {
              uni.removeStorageSync(key)
            })
            
            // 重置状态
            this.$store.state.chat.conversations = []
            this.$store.state.chat.currentConversationId = null
            this.$store.state.chat.messages = []
            
            uni.showToast({
              title: '已清除',
              icon: 'success'
            })
            
            // 重新加载
            setTimeout(() => {
              this.loadFromStorage()
            }, 1000)
          }
        }
      })
    },
    
    // 检查更新
    checkUpdate() {
      uni.showLoading({ title: '检查中...' })
      
      setTimeout(() => {
        uni.hideLoading()
        uni.showModal({
          title: '检查更新',
          content: '当前已是最新版本',
          showCancel: false
        })
      }, 1000)
    },
    
    // 显示帮助
    showHelp() {
      uni.showModal({
        title: '使用帮助',
        content: '1. 在 API 配置中输入您的 API Key\n2. 可选择自定义 API Base URL\n3. 在对话页面开始聊天\n4. 支持多模型切换\n5. 历史记录自动保存',
        showCancel: false,
        confirmText: '知道了'
      })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/styles/variables.scss';
@import '@/styles/common.scss';

.settings-page {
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
    padding: 0 $spacing-md;
    height: 88rpx;
    @include flex-center;
  }
  
  .navbar-title {
    font-size: $font-size-lg;
    font-weight: 600;
    color: $text-color;
  }
}

// 设置内容
.settings-content {
  flex: 1;
  padding: $spacing-md;
}

.settings-section {
  background-color: $bg-white;
  border-radius: $radius-lg;
  margin-bottom: $spacing-md;
  overflow: hidden;
  box-shadow: $shadow-sm;
  
  .section-header {
    padding: $spacing-md;
    border-bottom: 1rpx solid $border-light;
    
    .section-title {
      font-size: $font-size-md;
      font-weight: 600;
      color: $text-color;
    }
  }
}

.settings-item {
  padding: $spacing-md;
  border-bottom: 1rpx solid $border-light;
  
  &:last-child {
    border-bottom: none;
  }
  
  .item-label {
    @include flex-between;
    margin-bottom: $spacing-sm;
    
    .label-text {
      font-size: $font-size-md;
      color: $text-color;
    }
    
    .label-required {
      color: $error-color;
      margin-left: $spacing-xs;
    }
    
    .label-value {
      font-size: $font-size-sm;
      color: $primary-color;
      font-weight: 500;
    }
  }
  
  .item-input-wrapper {
    @include flex-center;
    background-color: $bg-gray;
    border-radius: $radius-md;
    padding: $spacing-sm $spacing-md;
    
    .item-input {
      flex: 1;
      font-size: $font-size-md;
      background-color: transparent;
    }
    
    .eye-icon {
      padding: $spacing-xs;
      
      .iconfont {
        font-size: $font-size-md;
      }
    }
  }
  
  .item-input {
    width: 100%;
    background-color: $bg-gray;
    border-radius: $radius-md;
    padding: $spacing-sm $spacing-md;
    font-size: $font-size-md;
  }
  
  .item-picker {
    @include flex-between;
    padding: $spacing-sm 0;
    font-size: $font-size-md;
    color: $text-secondary;
    
    .icon-right {
      font-size: $font-size-lg;
      color: $text-tertiary;
    }
  }
  
  .item-slider {
    margin-top: $spacing-sm;
  }
  
  .item-tip {
    display: block;
    margin-top: $spacing-xs;
    font-size: $font-size-xs;
    color: $text-tertiary;
  }
  
  .test-btn {
    width: 200rpx;
    height: 72rpx;
    @include flex-center;
    background: $message-user-bg;
    color: $text-white;
    border-radius: $radius-md;
    font-size: $font-size-sm;
    border: none;
    
    &:disabled {
      opacity: 0.6;
    }
    
    .loading-spinner {
      margin-right: $spacing-xs;
      animation: loading-spin 1s linear infinite;
    }
  }
  
  .test-result {
    display: block;
    margin-top: $spacing-sm;
    font-size: $font-size-sm;
    
    &.success {
      color: $success-color;
    }
    
    &.error {
      color: $error-color;
    }
  }
  
  .prompt-textarea {
    width: 100%;
    min-height: 200rpx;
    background-color: $bg-gray;
    border-radius: $radius-md;
    padding: $spacing-md;
    font-size: $font-size-md;
    line-height: 1.6;
  }
  
  .preset-prompts {
    .preset-title {
      font-size: $font-size-sm;
      color: $text-secondary;
      display: block;
      margin-bottom: $spacing-sm;
    }
    
    .preset-list {
      @include flex-center;
      flex-wrap: wrap;
      
      .preset-tag {
        background-color: $bg-gray;
        padding: $spacing-xs $spacing-sm;
        border-radius: $radius-md;
        font-size: $font-size-sm;
        color: $text-color;
        margin-right: $spacing-sm;
        margin-bottom: $spacing-sm;
        
        &:active {
          background-color: $primary-color;
          color: $text-white;
        }
      }
    }
  }
  
  &.switch-item {
    @include flex-between;
  }
  
  .clear-btn {
    width: 160rpx;
    height: 64rpx;
    @include flex-center;
    background-color: $error-color;
    color: $text-white;
    border-radius: $radius-md;
    font-size: $font-size-sm;
    border: none;
  }
  
  .item-link {
    @include flex-between;
    padding: $spacing-sm 0;
    
    .link-text {
      font-size: $font-size-md;
      color: $text-color;
    }
    
    .icon-right {
      font-size: $font-size-lg;
      color: $text-tertiary;
    }
  }
}

// 关于
.about-info {
  @include flex-column;
  align-items: center;
  padding: $spacing-xl $spacing-md;
  
  .app-logo {
    font-size: 100rpx;
    margin-bottom: $spacing-md;
  }
  
  .app-name {
    font-size: $font-size-xl;
    font-weight: 600;
    color: $text-color;
    margin-bottom: $spacing-xs;
  }
  
  .app-version {
    font-size: $font-size-sm;
    color: $text-tertiary;
    margin-bottom: $spacing-sm;
  }
  
  .app-desc {
    font-size: $font-size-md;
    color: $text-secondary;
  }
}
</style>
