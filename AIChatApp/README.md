# AI Chat Pro - 专业 AI 对话应用

一个基于 UniApp 开发的高质量移动端 AI 对话应用，支持多模型、流式响应、代码高亮等功能。

## 🚀 核心特性

### 1. 多模型支持
- **OpenAI**: GPT-4, GPT-4 Turbo, GPT-3.5 Turbo
- **Anthropic**: Claude 3 Opus, Sonnet, Haiku
- **Google**: Gemini Pro

### 2. 流式响应
- 实时显示 AI 回复内容
- 打字机效果，提升用户体验
- 支持随时停止生成

### 3. Markdown 渲染
- 代码块语法高亮
- 表格、列表、引用支持
- 行内样式（粗体、斜体、链接等）

### 4. 会话管理
- 多会话切换
- 历史记录搜索
- 本地持久化存储

### 5. 高度可配置
- 自定义 API Key 和 Base URL
- Temperature 参数调节
- 最大 Token 数设置
- 预设系统提示词

## 📁 项目结构

```
AIChatApp/
├── pages/                  # 页面目录
│   ├── index/             # 主对话页面
│   ├── history/           # 历史记录页面
│   └── settings/          # 设置页面
├── components/            # 组件目录
│   ├── ChatItem/         # 聊天项组件
│   ├── MessageInput/     # 消息输入组件
│   ├── ModelSelector/    # 模型选择器组件
│   └── CodeBlock/        # 代码块组件
├── store/                # 状态管理
│   └── index.js         # Pinia Store
├── utils/               # 工具函数
│   ├── api.js          # API 请求封装
│   └── markdown.js     # Markdown 解析
├── styles/             # 样式文件
│   ├── variables.scss  # SCSS 变量
│   └── common.scss     # 通用样式
├── static/            # 静态资源
│   └── images/       # 图片资源
├── App.vue           # 应用入口
├── main.js           # 主入口
├── pages.json        # 页面配置
├── manifest.json     # 应用配置
└── package.json      # 项目配置
```

## 🛠️ 技术栈

- **框架**: UniApp (Vue 3)
- **状态管理**: Pinia
- **样式**: SCSS
- **API**: OpenAI Compatible API

## 📦 安装与运行

### 1. 使用 HBuilderX 打开项目

```bash
# 下载并安装 HBuilderX
# https://www.dcloud.io/hbuilderx.html

# 将项目文件夹拖入 HBuilderX
```

### 2. 配置运行环境

- 微信小程序：需要配置 AppID 和域名白名单
- H5：直接运行即可
- App：需要配置证书

### 3. 运行项目

在 HBuilderX 中：
- 运行到浏览器 (H5)
- 运行到微信开发者工具
- 运行到真机

## ⚙️ 使用说明

### 1. 配置 API Key

1. 进入「设置」页面
2. 输入您的 API Key
3. 可选：配置自定义 Base URL
4. 点击「测试连接」验证配置

### 2. 开始对话

1. 在首页输入框中输入问题
2. 点击发送按钮
3. 等待 AI 回复（流式显示）
4. 可以复制、重新生成消息

### 3. 管理会话

- 点击导航栏「+」创建新会话
- 点击「历史」查看所有会话
- 支持搜索、删除、导出会话

## 🎨 UI 设计亮点

### 1. 现代化界面
- 简洁清爽的视觉风格
- 流畅的动画过渡
- 适配各种屏幕尺寸

### 2. 用户体验优化
- 空状态引导
- 快捷建议输入
- 加载状态提示
- 错误友好提示

### 3. 交互细节
- 消息气泡区分
- 代码块一键复制
- 模型快速切换
- 安全区域适配

## 🔐 隐私与安全

- API Key 仅存储在本地
- 不上传任何用户数据
- 支持自定义 API 代理
- 可一键清除所有数据

## 📱 平台支持

- ✅ 微信小程序
- ✅ H5 (Web)
- ✅ Android App
- ✅ iOS App
- ✅ 支付宝小程序
- ✅ 百度小程序

## 🚧 后续优化方向

1. **多模态支持**: 图片识别、语音输入
2. **插件系统**: 自定义功能扩展
3. **云端同步**: 跨设备数据同步
4. **主题切换**: 深色模式支持
5. **离线模式**: 本地模型推理
6. **导出分享**: PDF、图片导出

## 📄 License

MIT License

---

**AI Chat Pro** - 让 AI 对话更简单、更高效！
