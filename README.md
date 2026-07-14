# AI Coding Learning Coach / AI Coding 学习训练助手

[English](#english) · [中文](#中文)

An interactive workspace for understanding, recalling, applying, and clearly explaining AI Coding engineering topics.

一个帮助用户学习、记忆、应用并专业表达 AI Coding 工程知识的交互式学习产品。

---

## English

### Overview

AI Coding Learning Coach turns passive reading into a repeatable learning and practice loop. It covers essential AI Coding and Coding Agent engineering capabilities, including repository exploration, business knowledge management, Spec-Driven Development, Harness Engineering, CI/CD feedback loops, evaluation, Codebase RAG, and multi-agent workflows.

The product guides learners through five stages:

1. **Recall** — reconstruct the topic without looking at the material.
2. **Learn** — study structured concepts, implementation details, risks, and solutions.
3. **Practice** — organize an answer using a professional response framework.
4. **Challenge** — answer core questions under realistic constraints.
5. **Review** — compare with reference answers and revisit weak areas.

### Features

- 14 AI Coding topics, 58 knowledge points, and 39 practice questions.
- Structured explanations of common implementation challenges and solutions.
- Guided recall, deliberate practice, and professional explanation training.
- Reference answers for every user-answer activity.
- Browser speech-to-text support for long-form answers.
- Learning progress and mastery tracking stored in browser `localStorage`.
- Responsive three-column learning workspace.
- Simplified Chinese interface optimized for Microsoft YaHei typography.

### Tech Stack

- React 19
- Next.js 16-compatible application structure
- TypeScript
- vinext and Vite
- Cloudflare tooling
- Node.js built-in test runner

### Project Structure

```text
app/
├── globals.css          # Design system and responsive layout
├── knowledge-data.ts    # Topics, knowledge points, questions, and answers
├── layout.tsx           # Root document layout
└── page.tsx             # Interactive learning workflow
tests/
└── rendered-html.test.mjs
```

### Requirements

- Node.js `>=22.13.0`
- npm

### Local Development

```bash
git clone https://github.com/CC-Elena/stydy-master.git
cd stydy-master
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Validation

```bash
npm test
npm run lint
```

`npm test` builds the application and verifies the rendered product content and typography rules.

### Production Build

```bash
npm run build
npm run start
```

### Browser Compatibility

Core learning functions work in modern browsers. Speech-to-text depends on the browser Web Speech API and may require microphone permission; availability varies by browser and operating system.

---

## 中文

### 项目简介

AI Coding 学习训练助手将“阅读一遍知识点”的被动学习方式，转化为可重复的主动回忆、学习、表达训练和复习闭环。内容覆盖 AI Coding 与 Coding Agent 的核心工程能力，包括代码库探索、业务知识治理、Spec-Driven Development、Harness Engineering、CI/CD 反馈闭环、评测体系、Codebase RAG 和多 Agent 协作。

每个专题按照五个阶段完成训练：

1. **回忆**：不查看资料，主动重建知识框架。
2. **学习**：理解技术原理、实施细节、常见难点与解决方案。
3. **表达**：使用专业回答结构组织语言。
4. **挑战**：结合真实应用约束回答核心问题。
5. **复习**：对照参考答案，识别薄弱点并进行针对性复习。

### 主要功能

- 覆盖 14 个 AI Coding 专题、58 个知识点和 39 道练习题。
- 提供常见落地难点、技术方案和工程权衡的结构化讲解。
- 支持主动回忆、刻意练习和专业表达训练。
- 所有需要用户作答的环节均提供参考答案。
- 长文本回答支持浏览器语音转文字。
- 使用浏览器 `localStorage` 保存学习进度和掌握度。
- 响应式三栏学习工作台。
- 中文界面采用微软雅黑字体体系进行阅读优化。

### 技术栈

- React 19
- Next.js 16 兼容的应用结构
- TypeScript
- vinext 与 Vite
- Cloudflare 工具链
- Node.js 内置测试框架

### 项目结构

```text
app/
├── globals.css          # 设计规范与响应式布局
├── knowledge-data.ts    # 专题、知识点、练习题和参考答案
├── layout.tsx           # 根页面结构
└── page.tsx             # 交互式学习流程
tests/
└── rendered-html.test.mjs
```

### 环境要求

- Node.js `>=22.13.0`
- npm

### 本地运行

```bash
git clone https://github.com/CC-Elena/stydy-master.git
cd stydy-master
npm install
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)。

### 检查与测试

```bash
npm test
npm run lint
```

`npm test` 会完成应用构建，并检查产品内容渲染和字体规范。

### 生产环境构建

```bash
npm run build
npm run start
```

### 浏览器兼容性

核心学习功能可在现代浏览器中使用。语音转文字依赖浏览器 Web Speech API，需要授予麦克风权限；具体支持情况取决于浏览器和操作系统。

## License / 许可证

No license has been specified yet. Please contact the repository owner before redistributing or using the project commercially.

当前项目暂未指定开源许可证。重新分发或用于商业用途前，请联系仓库所有者。
