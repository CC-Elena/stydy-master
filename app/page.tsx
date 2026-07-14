"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { knowledgeTopics } from "./knowledge-data";

type Stage = "learn" | "recall" | "speak" | "challenge" | "review";
type ProgressItem = { mastery: number; stage: number; attempts: number; nextReview?: string };
type ProgressMap = Record<string, ProgressItem>;

const stages: { id: Stage; label: string; science: string }[] = [
  { id: "learn", label: "建立模型", science: "组块化" },
  { id: "recall", label: "主动回忆", science: "提取练习" },
  { id: "speak", label: "限时表达", science: "生成效应" },
  { id: "challenge", label: "核心问答", science: "变式练习" },
  { id: "review", label: "达标复测", science: "间隔复习" },
];

const initialScores = [82, 72, 63, 58, 66, 54, 47, 42, 38, 35, 31, 25, 44, 56];

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function plainText(value: string) {
  return value
    .replace(/```[a-z]*\n?/g, "")
    .replace(/```/g, "")
    .replace(/^#{1,4}\s+/gm, "")
    .replace(/^[-*>]\s?/gm, "")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function RichText({ content }: { content: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = content.split("\n");
  let code: string[] = [];
  let inCode = false;
  let list: string[] = [];

  const flushList = (key: string) => {
    if (!list.length) return;
    blocks.push(<ul key={key}>{list.map((item, index) => <li key={index}>{plainText(item)}</li>)}</ul>);
    list = [];
  };

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (line.startsWith("```")) {
      if (inCode) {
        blocks.push(<pre key={`code-${index}`}>{code.join("\n")}</pre>);
        code = [];
      }
      inCode = !inCode;
      return;
    }
    if (inCode) {
      code.push(raw);
      return;
    }
    if (line.startsWith("- ")) {
      list.push(line.slice(2));
      return;
    }
    flushList(`list-${index}`);
    if (!line) return;
    if (line.startsWith("### ")) blocks.push(<h4 key={index}>{plainText(line)}</h4>);
    else if (line.startsWith("> ")) blocks.push(<blockquote key={index}>{plainText(line)}</blockquote>);
    else blocks.push(<p key={index}>{plainText(line)}</p>);
  });
  flushList("list-last");
  return <div className="rich-text">{blocks}</div>;
}

function scoreResponse(answer: string, keywords: readonly string[]) {
  const found = keywords.filter((word) => answer.toLowerCase().includes(word.toLowerCase()));
  const keywordScore = Math.round((found.length / Math.max(1, keywords.length)) * 100);
  const structure = /第一|第二|第三|首先|其次|最后|分为|一是|二是/.test(answer) ? 88 : answer.length > 140 ? 65 : 38;
  const boundary = /边界|不能|不应该|独立|权限|人工|风险|限制/.test(answer) ? 86 : 42;
  const evidence = /指标|通过率|召回率|介入率|回归|测试|证据|评测/.test(answer) ? 84 : 40;
  const clarity = Math.min(94, 36 + Math.round(answer.length / 4.5));
  return {
    total: Math.round(keywordScore * 0.28 + structure * 0.24 + boundary * 0.2 + evidence * 0.18 + clarity * 0.1),
    found,
    dimensions: [["关键概念", keywordScore], ["回答结构", structure], ["边界风险", boundary], ["证据指标", evidence], ["表达完整", clarity]] as [string, number][],
  };
}

function referenceForStage(
  stage: Stage,
  topic: (typeof knowledgeTopics)[number],
  questionIndex: number,
) {
  if (stage === "recall") return `${topic.summary}\n\n建议至少回忆出：${topic.keywords.join("、")}。`;
  const question = topic.questions[questionIndex] ?? topic.questions[0];
  return question?.answer || topic.sections.map((section) => plainText(section.body)).join("\n\n");
}

export default function Home() {
  const [topicId, setTopicId] = useState("topic-1");
  const [stage, setStage] = useState<Stage>("learn");
  const [sectionIndex, setSectionIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [revealedEarly, setRevealedEarly] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [seconds, setSeconds] = useState(90);
  const [running, setRunning] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [progress, setProgress] = useState<ProgressMap>(() => Object.fromEntries(
    knowledgeTopics.map((topic, index) => [topic.id, { mastery: initialScores[index] ?? 20, stage: 0, attempts: 0 }]),
  ));
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const topic = knowledgeTopics.find((item) => item.id === topicId) ?? knowledgeTopics[0];
  const stageIndex = stages.findIndex((item) => item.id === stage);
  const currentQuestion = topic.questions[questionIndex] ?? topic.questions[0];
  const reference = referenceForStage(stage, topic, questionIndex);
  const result = useMemo(() => scoreResponse(answer, topic.keywords), [answer, topic.keywords]);
  const answeredQuestions = Math.min(topic.questions.length, progress[topic.id]?.attempts ?? 0);

  useEffect(() => {
    const saved = window.localStorage.getItem("learning-muscle-progress-v2")
      ?? window.localStorage.getItem("interview-muscle-progress-v2");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        queueMicrotask(() => setProgress((current) => ({ ...current, ...parsed })));
      } catch { /* keep defaults */ }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("learning-muscle-progress-v2", JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    if (!running || seconds <= 0) return;
    const timer = window.setTimeout(() => {
      if (seconds <= 1) {
        setSeconds(0);
        setRunning(false);
      } else {
        setSeconds(seconds - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [running, seconds]);

  function resetExercise() {
    setAnswer("");
    setConfidence(null);
    setReferenceOpen(false);
    setRevealedEarly(false);
    setSubmitted(false);
    setSeconds(90);
    setRunning(false);
    setSpeechMessage("");
    if (listening) recognitionRef.current?.stop();
  }

  function chooseTopic(id: string) {
    setTopicId(id);
    setStage("learn");
    setSectionIndex(0);
    setQuestionIndex(0);
    resetExercise();
  }

  function chooseStage(next: Stage) {
    setStage(next);
    resetExercise();
  }

  function revealReference() {
    if (answer.trim().length < 20) setRevealedEarly(true);
    setReferenceOpen((value) => !value);
  }

  function startSpeech() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Constructor) {
      setSpeechMessage("当前浏览器不支持语音识别，请使用最新版 Chrome 或 Edge。你仍可键盘输入。");
      return;
    }
    const recognition = new Constructor();
    recognition.lang = "zh-CN";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) transcript += event.results[index][0].transcript;
      }
      if (transcript) setAnswer((current) => `${current}${current ? "\n" : ""}${transcript}`);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setSpeechMessage("没有识别到语音，请确认麦克风权限后重试。");
    };
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    setSpeechMessage("正在听你回答，点击“结束语音”停止转写。");
  }

  function submitAnswer() {
    setSubmitted(true);
    const intervals = result.total >= 85 ? 7 : result.total >= 70 ? 3 : 1;
    const nextReview = new Date(Date.now() + intervals * 86400000).toISOString();
    setProgress((current) => ({
      ...current,
      [topic.id]: {
        mastery: Math.max(current[topic.id]?.mastery ?? 0, result.total),
        stage: Math.max(current[topic.id]?.stage ?? 0, stageIndex),
        attempts: (current[topic.id]?.attempts ?? 0) + 1,
        nextReview,
      },
    }));
  }

  function advance() {
    if (stage === "challenge" && questionIndex < topic.questions.length - 1) {
      setQuestionIndex((value) => value + 1);
      resetExercise();
      return;
    }
    if (stageIndex < stages.length - 1) chooseStage(stages[stageIndex + 1].id);
  }

  const overall = Math.round(Object.values(progress).reduce((sum, item) => sum + item.mastery, 0) / knowledgeTopics.length);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">L</span><div><strong>学习肌肉</strong><span>AI Coding 学习与表达训练</span></div></div>
        <div className="today-goal">
          <span>知识库已覆盖</span><strong>14 个专题 / 58 个知识点 / 39 道高频题</strong>
          <div className="mini-progress"><i style={{ width: `${overall}%` }} /></div><b>{overall}%</b>
        </div>
        <button className="avatar" aria-label="个人训练进度">CC</button>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-heading"><div><span>完整知识地图</span><strong>AI Coding 核心能力</strong></div><em>{overall}%</em></div>
          <div className="review-banner"><b>今日复习</b><strong>3 个薄弱知识点</strong><span>先复习，再学习新内容</span></div>
          <nav className="module-list" aria-label="知识专题">
            {knowledgeTopics.map((item) => {
              const itemProgress = progress[item.id] ?? { mastery: 0, stage: 0, attempts: 0 };
              return (
                <button key={item.id} className={`module-item ${item.id === topic.id ? "active" : ""}`} onClick={() => chooseTopic(item.id)}>
                  <span className="module-index">{item.order}</span>
                  <span className="module-copy"><strong>{item.title}</strong><small>{item.sourceTitle}</small><i><b style={{ width: `${itemProgress.mastery}%` }} /></i></span>
                  <em>{itemProgress.mastery}</em>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="lesson">
          <div className="lesson-header">
            <div><span className="eyebrow">专题 {topic.order} / {topic.sections.length} 个知识点 / {topic.questions.length} 道练习题</span><h1>{topic.title}</h1><p>{topic.summary}</p></div>
            <div className="mastery-ring" style={{ "--score": `${(progress[topic.id]?.mastery ?? 0) * 3.6}deg` } as React.CSSProperties}><span><strong>{progress[topic.id]?.mastery ?? 0}</strong><small>掌握度</small></span></div>
          </div>

          <div className="science-strip"><span>本专题训练路径</span>{stages.map((item, index) => <i key={item.id} className={index <= stageIndex ? "active" : ""}>{item.science}</i>)}</div>

          <div className="phase-rail">
            {stages.map((item, index) => (
              <button key={item.id} className={item.id === stage ? "current" : index < stageIndex ? "done" : ""} onClick={() => chooseStage(item.id)}>
                <i>{index < stageIndex ? "✓" : index + 1}</i><span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="training-card">
            {stage === "learn" ? (
              <>
                <div className="training-meta"><span>先预测，再学习</span><small>避免“看懂了就是学会了”的错觉</small></div>
                <h2>阅读前，你能用自己的语言讲清这个专题吗？</h2>
                <div className="confidence-row">
                  {[0, 1, 2, 3].map((value) => <button key={value} className={confidence === value ? "selected" : ""} onClick={() => setConfidence(value)}><strong>{value}</strong><span>{["完全不会", "有印象", "能讲大概", "可以追问"][value]}</span></button>)}
                </div>
                <div className="section-tabs">
                  {topic.sections.map((section, index) => <button key={section.title} className={sectionIndex === index ? "active" : ""} onClick={() => setSectionIndex(index)}><span>{String(index + 1).padStart(2, "0")}</span>{section.title.replace(/^\d+\.\d+\s*/, "")}</button>)}
                </div>
                <article className="knowledge-card">
                  <span className="knowledge-label">知识点 {sectionIndex + 1} / {topic.sections.length}</span>
                  <h2>{topic.sections[sectionIndex]?.title}</h2>
                  <RichText content={topic.sections[sectionIndex]?.body ?? ""} />
                  <div className="knowledge-takeaway"><b>读完立刻自检</b><p>合上内容后，你能否用“是什么 → 为什么 → 怎么做 → 风险 → 验证”复述？下一步将强制主动回忆。</p></div>
                </article>
              </>
            ) : (
              <ExerciseHeader stage={stage} question={currentQuestion?.question ?? topic.summary} seconds={seconds} running={running} onTimer={() => setRunning((value) => !value)} />
            )}

            {stage !== "learn" && (
              <>
                {stage === "challenge" && topic.questions.length > 1 && (
                  <div className="question-tabs">{topic.questions.map((_, index) => <button key={index} className={questionIndex === index ? "active" : index < answeredQuestions ? "done" : ""} onClick={() => { setQuestionIndex(index); resetExercise(); }}>Q{index + 1}</button>)}</div>
                )}

                <div className="answer-toolbar">
                  <span>先独立作答，再查看参考答案</span>
                  <button className={listening ? "voice-button listening" : "voice-button"} onClick={startSpeech}><i>{listening ? "■" : "●"}</i>{listening ? "结束语音" : "语音转文字"}</button>
                </div>
                {speechMessage && <p className="speech-message">{speechMessage}</p>}
                <textarea value={answer} onChange={(event) => { setAnswer(event.target.value); setSubmitted(false); }} placeholder={stage === "recall" ? "不看资料，写出你记得的核心结论、流程、风险和指标……" : "尝试完整、专业地回答。可以直接说，系统会转成文字……"} />

                <div className="keyword-row">
                  {topic.keywords.map((word) => <span key={word} className={answer.includes(word) ? "hit" : ""}>{answer.includes(word) ? "✓ " : ""}{word}</span>)}
                </div>

                <div className="answer-actions">
                  <button className="reference-button" onClick={revealReference}>{referenceOpen ? "收起参考答案" : "查看参考答案"}</button>
                  <button className="submit-answer" disabled={answer.trim().length < 30} onClick={submitAnswer}>提交回答并评估</button>
                </div>

                {revealedEarly && referenceOpen && <div className="early-warning"><b>学习提醒</b><span>你在独立作答前查看了答案。本次计为学习，不计为掌握；稍后需要再次闭卷复测。</span></div>}
                {referenceOpen && <div className="model-answer"><b>参考答案：学结构，不背逐字稿</b><RichText content={reference} /></div>}

                {submitted && (
                  <div className="score-result">
                    <div><strong>{result.total}</strong><span>{result.total >= 70 && !revealedEarly ? "达到本轮标准" : "建议再次提取"}</span></div>
                    <section>{result.dimensions.map(([name, score]) => <p key={name}><span>{name}</span><i><b style={{ width: `${score}%` }} /></i><em>{score}</em></p>)}</section>
                  </div>
                )}
              </>
            )}

            <div className="training-footer">
              <span>{stage === "learn" ? `已阅读 ${sectionIndex + 1}/${topic.sections.length}` : submitted ? `下次复习：${result.total >= 85 ? "7 天后" : result.total >= 70 ? "3 天后" : "明天"}` : "完成独立回答后再提交"}</span>
              {stage === "learn" ? (
                <button className="primary-button" onClick={() => sectionIndex < topic.sections.length - 1 ? setSectionIndex((value) => value + 1) : chooseStage("recall")}>{sectionIndex < topic.sections.length - 1 ? "下一个知识点" : "开始闭卷回忆"} <b>→</b></button>
              ) : (
                <button className="primary-button" disabled={!submitted} onClick={advance}>{stage === "challenge" && questionIndex < topic.questions.length - 1 ? "下一道练习题" : stage === "review" ? "完成专题" : "进入下一阶段"} <b>→</b></button>
              )}
            </div>
          </div>
        </section>

        <aside className="coach-panel">
          <div className="coach-head"><span>AI 表达教练</span><i>实时</i></div>
          <div className="coach-message"><span className="coach-icon">AI</span><p>你的目标不是记住原文，而是建立<strong>可提取的答案结构</strong>。每次回答都应覆盖：结论、职责边界、方案、风险和验证。</p></div>

          <div className="rubric">
            <h3>当前回答检查</h3>
            {[
              ["回答长度足够", answer.length >= 100],
              ["有清晰的结构词", /第一|首先|其次|最后|分为/.test(answer)],
              ["说明职责或信任边界", /边界|负责|不能|独立|权限/.test(answer)],
              ["提到风险或失败处理", /风险|失败|冲突|重试|人工/.test(answer)],
              ["提供验证证据或指标", /指标|测试|评测|通过率|证据/.test(answer)],
            ].map(([label, passed]) => <p key={String(label)} className={passed ? "passed" : ""}><i>{passed ? "✓" : "·"}</i><span>{label}</span></p>)}
          </div>

          <div className="coverage-card"><h3>本专题内容</h3><p><strong>{topic.sections.length}</strong><span>知识点</span></p><p><strong>{topic.questions.length}</strong><span>核心练习题</span></p><p><strong>{answeredQuestions}</strong><span>已回答</span></p></div>

          <div className="coach-note"><b>推荐表达骨架</b><p>一句话结论 → 三个关键机制 → 最大风险 → 如何验证。遇到不会的问题：承认边界 → 迁移已有理解 → 给出调查验证路径。</p></div>
          <div className="science-note"><b>为什么不能只阅读？</b><p>阅读产生的是“熟悉感”，真正掌握需要能够无提示提取。主动回忆和限时表达会更困难，但正是这种困难让知识在需要时能够被调用。</p></div>
        </aside>
      </div>
    </main>
  );
}

function ExerciseHeader({ stage, question, seconds, running, onTimer }: { stage: Exclude<Stage, "learn">; question: string; seconds: number; running: boolean; onTimer: () => void }) {
  const content = {
    recall: ["闭卷主动回忆", "不看资料，重建这个专题的知识骨架", "先写出结论、流程、风险和指标。答不完整没关系，主动提取本身就是训练。"],
    speak: ["90 秒专业表达", question, "先给一句话结论，再展开关键机制；避免概念堆叠和过长铺垫。"],
    challenge: ["核心练习题", question, "按照真实应用场景作答。提交后与参考答案比较，并继续完成本专题全部问题。"],
    review: ["闭卷达标复测", question, "只有未提前查看答案且得分达到 70，才计为掌握并进入间隔复习。"],
  }[stage] ?? ["训练", question, ""];
  return (
    <>
      <div className="training-meta"><span>{content[0]}</span><small>{stage === "speak" ? "建议开启语音输入" : "先答后看，即时反馈"}</small></div>
      <div className={stage === "speak" ? "question-with-timer" : "question-block"}>
        {stage === "speak" && <button className={running ? "timer running" : "timer"} onClick={onTimer}><strong>{seconds}</strong><small>{running ? "点击暂停" : "点击计时"}</small></button>}
        <div><h2>{content[1]}</h2><p>{content[2]}</p></div>
      </div>
    </>
  );
}
