import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const sourcePath = resolve(root, "content/AI_Coding核心知识与面试标准答案.md");
const outputPath = resolve(root, "app/knowledge-data.ts");
const source = readFileSync(sourcePath, "utf8").replace(/\r\n/g, "\n");

const chapterPattern = /^# (第([一二三四五六七八九十]+)章：([^\n]+))$/gm;
const matches = [...source.matchAll(chapterPattern)];

function cleanInline(value) {
  return value
    .replace(/^>\s?/gm, "")
    .replace(/\*\*/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function shortSummary(body) {
  const core = body.match(/核心结论：([^\n*]+)/);
  if (core) return cleanInline(core[1]);
  return cleanInline(body)
    .replace(/^[-#`].*$/gm, "")
    .replace(/\n+/g, " ")
    .slice(0, 110)
    .trim();
}

function parseSections(body) {
  const pattern = /^## (?!🔥)([^\n]+)$/gm;
  const found = [...body.matchAll(pattern)];
  return found.map((match, index) => {
    const start = match.index + match[0].length;
    const end = found[index + 1]?.index ?? body.length;
    return {
      title: cleanInline(match[1]),
      body: body.slice(start, end).replace(/^## 🔥[\s\S]*$/m, "").trim(),
    };
  }).filter((section) => section.body.length > 20);
}

function parseQuestions(body) {
  const pattern = /^### 🔥 Q\d+：([^\n]+)$/gm;
  const found = [...body.matchAll(pattern)];
  return found.map((match, index) => {
    const start = match.index + match[0].length;
    const end = found[index + 1]?.index ?? body.length;
    const block = body.slice(start, end);
    const answerMarker = block.indexOf("**⭐ 标准答案：**");
    const answer = answerMarker >= 0 ? block.slice(answerMarker + "**⭐ 标准答案：**".length) : block;
    return {
      question: cleanInline(match[1]),
      answer: cleanInline(answer).replace(/^#.*$/gm, "").trim(),
    };
  }).filter((item) => item.answer.length > 20);
}

const titles = [
  "系统全局认知", "动态上下文构建", "仓库可探索性", "业务知识治理",
  "Spec 驱动开发", "Harness 与测试", "Git 与 CI/CD", "多 Agent 编排",
  "Codebase RAG", "评测与可观测性", "权限与生产治理", "Unity / Cocos 构建",
  "综合系统设计", "专业表达方法",
];

const keywordMap = [
  ["概率性", "候选实现", "Harness", "CI/CD", "治理"],
  ["动态", "搜索", "调用关系", "测试", "候选改动"],
  ["模块边界", "分层指令", "可执行", "文档", "可探索性"],
  ["权威", "元数据", "冲突", "适用范围", "人工确认"],
  ["业务目标", "不变量", "验收标准", "输入输出", "风险分级"],
  ["独立验收", "契约测试", "修改范围", "防篡改", "证据"],
  ["失败分类", "指纹", "有限重试", "Worktree", "人工接管"],
  ["上下文隔离", "并行探索", "责任分离", "写入冲突", "根 Agent"],
  ["混合检索", "原生基线", "召回率", "重排", "失败数据"],
  ["首次通过率", "人工介入率", "回归", "成本", "失败归因"],
  ["最小权限", "沙箱", "审批", "Prompt Injection", "审计"],
  ["批处理构建", "资源引用", "PlayMode", "分层验证", "构建产物"],
  ["Spec", "上下文", "Harness", "CI", "评测闭环"],
  ["先给结论", "职责边界", "风险", "证据", "不知道"],
];

const topics = matches.slice(0, 14).map((match, index) => {
  const start = match.index + match[0].length;
  const end = matches[index + 1]?.index ?? source.length;
  const body = source.slice(start, end).trim();
  const sections = parseSections(body);
  let questions = parseQuestions(body);

  if (index === 12 && questions.length === 0) {
    const prompt = sections.find((section) => section.title.includes("题目"));
    const answer = sections.find((section) => section.title.includes("标准回答"));
    questions = [{
      question: cleanInline(prompt?.body ?? "请设计一套端到端 AI Coding Pipeline。"),
      answer: cleanInline(answer?.body ?? sections.map((section) => section.body).join("\n")),
    }];
  }

  if (index === 13 && questions.length === 0) {
    questions = [{
      question: "什么样的技术回答才算专业、清晰并且能够承受追问？",
      answer: cleanInline(sections.map((section) => `${section.title}\n${section.body}`).join("\n\n")),
    }];
  }

  return {
    id: `topic-${index + 1}`,
    order: String(index + 1).padStart(2, "0"),
    title: titles[index] ?? cleanInline(match[3]),
    sourceTitle: cleanInline(match[3]),
    summary: shortSummary(body),
    keywords: keywordMap[index] ?? [],
    sections,
    questions,
  };
});

const header = `// Generated from content/AI_Coding核心知识与面试标准答案.md\n// Run: node scripts/build-knowledge.mjs\n\n`;
writeFileSync(outputPath, `${header}export const knowledgeTopics = ${JSON.stringify(topics, null, 2)} as const;\n`);
console.log(`Generated ${topics.length} topics, ${topics.reduce((sum, topic) => sum + topic.sections.length, 0)} sections, ${topics.reduce((sum, topic) => sum + topic.questions.length, 0)} interview questions.`);
