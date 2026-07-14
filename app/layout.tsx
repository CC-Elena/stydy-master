import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "学习肌肉｜AI Coding 学习与表达训练",
  description: "通过结构化学习、主动回忆、限时表达和进阶追问，把理解训练成能够清晰调用的知识。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
