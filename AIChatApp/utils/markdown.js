/**
 * Markdown 渲染工具
 * 支持代码高亮、表格、列表等常见 Markdown 语法
 */

// 简单的 Markdown 解析器
export function parseMarkdown(text) {
  if (!text) return []
  
  const blocks = []
  const lines = text.split('\n')
  let currentBlock = null
  let codeLines = []
  let inCodeBlock = false
  let codeLanguage = ''
  let tableRows = []
  let inTable = false
  let listItems = []
  let inList = false
  let listType = 'bullet'

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    // 代码块开始
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        // 代码块结束
        blocks.push({
          type: 'code',
          language: codeLanguage,
          content: codeLines.join('\n')
        })
        codeLines = []
        inCodeBlock = false
        codeLanguage = ''
      } else {
        // 代码块开始
        if (currentBlock && currentBlock.type === 'paragraph') {
          blocks.push(currentBlock)
          currentBlock = null
        }
        codeLanguage = line.slice(3).trim()
        inCodeBlock = true
      }
      continue
    }
    
    // 在代码块内
    if (inCodeBlock) {
      codeLines.push(line)
      continue
    }
    
    // 表格检测
    if (line.includes('|') && line.trim().startsWith('|')) {
      if (!inTable) {
        inTable = true
        tableRows = []
      }
      
      // 跳过分隔行
      if (!line.match(/^\|[\s-:|]+\|$/)) {
        const cells = line.split('|').filter((_, index, arr) => index !== 0 && index !== arr.length - 1)
        tableRows.push(cells.map(cell => cell.trim()))
      }
      
      // 检查是否是最后一行
      if (i === lines.length - 1 || !lines[i + 1].includes('|')) {
        if (tableRows.length > 0) {
          blocks.push({
            type: 'table',
            headers: tableRows[0],
            rows: tableRows.slice(1)
          })
        }
        inTable = false
        tableRows = []
      }
      continue
    } else if (inTable) {
      // 表格结束
      if (tableRows.length > 0) {
        blocks.push({
          type: 'table',
          headers: tableRows[0],
          rows: tableRows.slice(1)
        })
      }
      inTable = false
      tableRows = []
    }
    
    // 标题
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch) {
      if (currentBlock) {
        blocks.push(currentBlock)
        currentBlock = null
      }
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        content: headingMatch[2]
      })
      continue
    }
    
    // 有序列表
    const orderedListMatch = line.match(/^(\d+)\.\s+(.+)$/)
    if (orderedListMatch) {
      if (!inList || listType !== 'ordered') {
        if (currentBlock) {
          blocks.push(currentBlock)
          currentBlock = null
        }
        if (inList) {
          blocks.push({
            type: 'list',
            listType,
            items: listItems
          })
          listItems = []
        }
        inList = true
        listType = 'ordered'
      }
      listItems.push({ content: orderedListMatch[2], order: parseInt(orderedListMatch[1]) })
      continue
    }
    
    // 无序列表
    const unorderedListMatch = line.match(/^[-*+]\s+(.+)$/)
    if (unorderedListMatch) {
      if (!inList || listType !== 'bullet') {
        if (currentBlock) {
          blocks.push(currentBlock)
          currentBlock = null
        }
        if (inList) {
          blocks.push({
            type: 'list',
            listType,
            items: listItems
          })
          listItems = []
        }
        inList = true
        listType = 'bullet'
      }
      listItems.push({ content: unorderedListMatch[1] })
      continue
    }
    
    // 引用
    if (line.startsWith('> ')) {
      if (currentBlock && currentBlock.type === 'quote') {
        currentBlock.content += '\n' + line.slice(2)
      } else {
        if (currentBlock) {
          blocks.push(currentBlock)
        }
        currentBlock = {
          type: 'quote',
          content: line.slice(2)
        }
      }
      continue
    }
    
    // 空行
    if (line.trim() === '') {
      if (inList) {
        blocks.push({
          type: 'list',
          listType,
          items: listItems
        })
        listItems = []
        inList = false
      }
      if (currentBlock) {
        blocks.push(currentBlock)
        currentBlock = null
      }
      continue
    }
    
    // 普通段落
    if (currentBlock && currentBlock.type === 'paragraph') {
      currentBlock.content += '\n' + line
    } else {
      if (currentBlock) {
        blocks.push(currentBlock)
      }
      currentBlock = {
        type: 'paragraph',
        content: line
      }
    }
  }
  
  // 处理剩余内容
  if (inCodeBlock && codeLines.length > 0) {
    blocks.push({
      type: 'code',
      language: codeLanguage,
      content: codeLines.join('\n')
    })
  }
  
  if (inList && listItems.length > 0) {
    blocks.push({
      type: 'list',
      listType,
      items: listItems
    })
  }
  
  if (currentBlock) {
    blocks.push(currentBlock)
  }
  
  return blocks
}

// 行内样式处理（粗体、斜体、链接、行内代码等）
export function processInlineText(text) {
  if (!text) return text
  
  let result = text
  
  // 行内代码 `code`
  result = result.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
  
  // 粗体 **text** 或 __text__
  result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  result = result.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  
  // 斜体 *text* 或 _text_
  result = result.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  result = result.replace(/_([^_]+)_/g, '<em>$1</em>')
  
  // 链接 [text](url)
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="link">$1</a>')
  
  // 删除线 ~~text~~
  result = result.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  
  return result
}

// 代码高亮（简单实现，实际项目可使用 prismjs 或 highlight.js）
export function highlightCode(code, language = '') {
  if (!code) return code
  
  // 这里可以集成实际的语法高亮库
  // 目前返回原始代码，在实际项目中可以替换为：
  // import Prism from 'prismjs'
  // return Prism.highlight(code, Prism.languages[language], language)
  
  return code
}

// 提取代码中的语言类型
export function extractLanguage(infoString) {
  if (!infoString) return 'text'
  
  const match = infoString.match(/^(\w+)/)
  return match ? match[1] : 'text'
}

// 格式化显示时间
export function formatTime(timestamp) {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  
  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`
  } else if (diff < 7 * day) {
    return `${Math.floor(diff / day)}天前`
  } else {
    return date.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }
}
