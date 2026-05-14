import { defineStore } from 'pinia'

export default defineStore('chat', {
  state: () => ({
    // 当前会话列表
    conversations: [],
    // 当前选中的会话 ID
    currentConversationId: null,
    // 当前会话的消息列表
    messages: [],
    // 是否正在加载
    loading: false,
    // 是否正在生成回复
    generating: false,
    // 当前选择的模型
    currentModel: 'gpt-4',
    // API Key
    apiKey: '',
    // API Base URL
    apiBaseUrl: 'https://api.openai.com/v1',
    // 系统提示词
    systemPrompt: '你是一个专业、友好、有帮助的 AI 助手。请用简洁清晰的语言回答用户问题。',
    // 温度参数
    temperature: 0.7,
    // 最大 token 数
    maxTokens: 2048,
    // 流式响应启用
    enableStreaming: true
  }),
  
  getters: {
    // 获取当前会话
    currentConversation: (state) => {
      return state.conversations.find(c => c.id === state.currentConversationId)
    },
    
    // 获取消息数量
    messageCount: (state) => {
      return state.messages.length
    },
    
    // 是否有消息
    hasMessages: (state) => {
      return state.messages.length > 0
    },
    
    // 获取所有模型选项
    availableModels: () => {
      return [
        { id: 'gpt-4', name: 'GPT-4', provider: 'OpenAI', description: '最强大的模型，适合复杂任务' },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI', description: '更快更经济的 GPT-4' },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'OpenAI', description: '快速且经济实惠' },
        { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic', description: '最强 Claude 模型' },
        { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', provider: 'Anthropic', description: '平衡性能与速度' },
        { id: 'claude-3-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic', description: '最快最经济' },
        { id: 'gemini-pro', name: 'Gemini Pro', provider: 'Google', description: 'Google 最强模型' }
      ]
    }
  },
  
  actions: {
    // 创建新会话
    createConversation(title = '新对话') {
      const newConversation = {
        id: Date.now().toString(),
        title,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messageCount: 0,
        model: this.currentModel
      }
      
      this.conversations.unshift(newConversation)
      this.currentConversationId = newConversation.id
      this.messages = []
      
      this.saveToStorage()
      return newConversation
    },
    
    // 切换会话
    switchConversation(conversationId) {
      this.currentConversationId = conversationId
      
      // 从存储中加载消息
      const savedMessages = uni.getStorageSync(`messages_${conversationId}`)
      if (savedMessages) {
        this.messages = JSON.parse(savedMessages)
      } else {
        this.messages = []
      }
      
      const conversation = this.conversations.find(c => c.id === conversationId)
      if (conversation) {
        this.currentModel = conversation.model || 'gpt-4'
      }
    },
    
    // 删除会话
    deleteConversation(conversationId) {
      const index = this.conversations.findIndex(c => c.id === conversationId)
      if (index !== -1) {
        this.conversations.splice(index, 1)
        
        // 清除相关消息
        uni.removeStorageSync(`messages_${conversationId}`)
        
        // 如果删除的是当前会话，切换到第一个或创建新会话
        if (this.currentConversationId === conversationId) {
          if (this.conversations.length > 0) {
            this.switchConversation(this.conversations[0].id)
          } else {
            this.currentConversationId = null
            this.messages = []
          }
        }
        
        this.saveToStorage()
      }
    },
    
    // 添加消息
    addMessage(role, content) {
      const message = {
        id: Date.now().toString(),
        role,
        content,
        createdAt: new Date().toISOString(),
        type: 'text'
      }
      
      this.messages.push(message)
      
      // 更新会话信息
      const conversation = this.conversations.find(c => c.id === this.currentConversationId)
      if (conversation) {
        conversation.updatedAt = new Date().toISOString()
        conversation.messageCount = this.messages.length
        
        // 如果是第一条用户消息，更新标题
        if (role === 'user' && this.messages.filter(m => m.role === 'user').length === 1) {
          conversation.title = content.substring(0, 30) + (content.length > 30 ? '...' : '')
        }
      }
      
      this.saveToStorage()
      return message
    },
    
    // 更新最后一条消息（用于流式响应）
    updateLastMessage(content) {
      if (this.messages.length > 0) {
        const lastMessage = this.messages[this.messages.length - 1]
        lastMessage.content = content
        lastMessage.updatedAt = new Date().toISOString()
        
        this.saveToStorage()
      }
    },
    
    // 保存数据到本地存储
    saveToStorage() {
      try {
        // 保存会话列表
        uni.setStorageSync('conversations', JSON.stringify(this.conversations))
        
        // 保存当前会话 ID
        if (this.currentConversationId) {
          uni.setStorageSync('currentConversationId', this.currentConversationId)
          uni.setStorageSync(`messages_${this.currentConversationId}`, JSON.stringify(this.messages))
        }
        
        // 保存设置
        uni.setStorageSync('settings', JSON.stringify({
          apiKey: this.apiKey,
          apiBaseUrl: this.apiBaseUrl,
          currentModel: this.currentModel,
          systemPrompt: this.systemPrompt,
          temperature: this.temperature,
          maxTokens: this.maxTokens,
          enableStreaming: this.enableStreaming
        }))
      } catch (error) {
        console.error('Save to storage error:', error)
      }
    },
    
    // 从本地存储加载数据
    loadFromStorage() {
      try {
        // 加载会话列表
        const savedConversations = uni.getStorageSync('conversations')
        if (savedConversations) {
          this.conversations = JSON.parse(savedConversations)
        }
        
        // 加载当前会话 ID
        const savedCurrentId = uni.getStorageSync('currentConversationId')
        if (savedCurrentId) {
          this.currentConversationId = savedCurrentId
          
          // 加载当前会话消息
          const savedMessages = uni.getStorageSync(`messages_${savedCurrentId}`)
          if (savedMessages) {
            this.messages = JSON.parse(savedMessages)
          }
        }
        
        // 加载设置
        const savedSettings = uni.getStorageSync('settings')
        if (savedSettings) {
          const settings = JSON.parse(savedSettings)
          this.apiKey = settings.apiKey || ''
          this.apiBaseUrl = settings.apiBaseUrl || 'https://api.openai.com/v1'
          this.currentModel = settings.currentModel || 'gpt-4'
          this.systemPrompt = settings.systemPrompt || this.systemPrompt
          this.temperature = settings.temperature || 0.7
          this.maxTokens = settings.maxTokens || 2048
          this.enableStreaming = settings.enableStreaming !== false
        }
      } catch (error) {
        console.error('Load from storage error:', error)
      }
    },
    
    // 清空当前会话
    clearCurrentMessages() {
      this.messages = []
      if (this.currentConversationId) {
        uni.removeStorageSync(`messages_${this.currentConversationId}`)
        
        const conversation = this.conversations.find(c => c.id === this.currentConversationId)
        if (conversation) {
          conversation.messageCount = 0
          conversation.updatedAt = new Date().toISOString()
        }
        
        this.saveToStorage()
      }
    },
    
    // 导出聊天记录
    exportConversation() {
      if (!this.currentConversationId || this.messages.length === 0) {
        return null
      }
      
      const conversation = this.conversations.find(c => c.id === this.currentConversationId)
      const exportData = {
        conversation,
        messages: this.messages,
        exportedAt: new Date().toISOString()
      }
      
      return JSON.stringify(exportData, null, 2)
    }
  }
})
