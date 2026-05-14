/**
 * API 请求工具类
 * 支持流式响应、错误处理、请求拦截等
 */

// 流式请求
export async function streamChatRequest(messages, options = {}) {
  const {
    apiKey,
    baseUrl = 'https://api.openai.com/v1',
    model = 'gpt-4',
    temperature = 0.7,
    maxTokens = 2048,
    systemPrompt = '',
    onChunk,
    onComplete,
    onError
  } = options

  if (!apiKey) {
    throw new Error('请先在设置中配置 API Key')
  }

  // 构建请求消息
  const requestMessages = []
  
  // 添加系统提示词
  if (systemPrompt) {
    requestMessages.push({
      role: 'system',
      content: systemPrompt
    })
  }
  
  // 添加历史消息
  requestMessages.push(...messages)

  try {
    // 使用 uni.request 发起请求
    // 注意：微信小程序需要配置域名白名单
    const requestTask = uni.request({
      url: `${baseUrl}/chat/completions`,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      data: JSON.stringify({
        model,
        messages: requestMessages,
        temperature,
        max_tokens: maxTokens,
        stream: true // 启用流式响应
      }),
      responseType: 'text',
      enableHttp2: true,
      timeout: 60000, // 60 秒超时
      success: (res) => {
        console.log('Request success:', res)
      },
      fail: (err) => {
        console.error('Request failed:', err)
        if (onError) {
          onError(err)
        }
      }
    })

    // 监听数据接收
    if (requestTask && requestTask.onChunkReceived) {
      requestTask.onChunkReceived((chunkEvent) => {
        const chunkText = chunkEvent.data
        processStreamChunk(chunkText, onChunk, onComplete)
      })
    } else if (requestTask && requestTask.onProgressUpdate) {
      // 备用方案：监听进度更新
      requestTask.onProgressUpdate((progressEvent) => {
        const responseText = progressEvent.data
        // 解析 SSE 格式的数据
        const lines = responseText.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') {
              if (onComplete) {
                onComplete()
              }
              return
            }
            try {
              const parsed = JSON.parse(data)
              const content = parsed.choices?.[0]?.delta?.content || ''
              if (content && onChunk) {
                onChunk(content)
              }
            } catch (e) {
              console.warn('Failed to parse chunk:', e)
            }
          }
        }
      })
    }

    return requestTask
  } catch (error) {
    console.error('Stream request error:', error)
    if (onError) {
      onError(error)
    }
    throw error
  }
}

// 处理流式数据块
function processStreamChunk(chunkText, onChunk, onComplete) {
  // 解析 SSE (Server-Sent Events) 格式
  const lines = chunkText.split('\n')
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = line.slice(6)
      
      if (data === '[DONE]') {
        if (onComplete) {
          onComplete()
        }
        return
      }
      
      try {
        const parsed = JSON.parse(data)
        const content = parsed.choices?.[0]?.delta?.content || ''
        
        if (content && onChunk) {
          onChunk(content)
        }
      } catch (e) {
        console.warn('Failed to parse SSE data:', e, data)
      }
    }
  }
}

// 非流式请求（备用）
export async function chatRequest(messages, options = {}) {
  const {
    apiKey,
    baseUrl = 'https://api.openai.com/v1',
    model = 'gpt-4',
    temperature = 0.7,
    maxTokens = 2048,
    systemPrompt = ''
  } = options

  if (!apiKey) {
    throw new Error('请先在设置中配置 API Key')
  }

  const requestMessages = []
  
  if (systemPrompt) {
    requestMessages.push({
      role: 'system',
      content: systemPrompt
    })
  }
  
  requestMessages.push(...messages)

  try {
    const res = await uni.request({
      url: `${baseUrl}/chat/completions`,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      data: JSON.stringify({
        model,
        messages: requestMessages,
        temperature,
        max_tokens: maxTokens,
        stream: false
      }),
      timeout: 60000
    })

    if (res.statusCode !== 200) {
      throw new Error(`API 请求失败：${res.statusCode}`)
    }

    const responseData = res.data
    const content = responseData.choices?.[0]?.message?.content || ''
    
    return {
      content,
      usage: responseData.usage,
      model: responseData.model
    }
  } catch (error) {
    console.error('Chat request error:', error)
    throw error
  }
}

// 测试连接
export async function testConnection(apiKey, baseUrl = 'https://api.openai.com/v1') {
  try {
    const res = await uni.request({
      url: `${baseUrl}/models`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${apiKey}`
      },
      timeout: 10000
    })

    if (res.statusCode === 200) {
      return { success: true, message: '连接成功' }
    } else {
      return { success: false, message: `连接失败：${res.statusCode}` }
    }
  } catch (error) {
    return { success: false, message: `连接失败：${error.message}` }
  }
}

// 格式化错误信息
export function formatErrorMessage(error) {
  if (!error) return '未知错误'
  
  if (typeof error === 'string') {
    return error
  }
  
  if (error.errMsg) {
    if (error.errMsg.includes('timeout')) {
      return '请求超时，请检查网络连接'
    }
    if (error.errMsg.includes('fail')) {
      return '网络请求失败，请检查网络连接'
    }
    return error.errMsg
  }
  
  if (error.message) {
    if (error.message.includes('401')) {
      return 'API Key 无效，请检查设置'
    }
    if (error.message.includes('429')) {
      return '请求过于频繁，请稍后再试'
    }
    if (error.message.includes('500')) {
      return '服务器错误，请稍后再试'
    }
    return error.message
  }
  
  return '发生未知错误，请稍后再试'
}

// 计算 token 数（简单估算）
export function estimateTokenCount(text) {
  if (!text) return 0
  
  // 中文按字符数估算，英文按单词数估算
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length
  const englishWords = text.replace(/[\u4e00-\u9fa5]/g, '').split(/\s+/).filter(w => w.length > 0).length
  
  return Math.ceil(chineseChars * 0.6 + englishWords * 1.3)
}
