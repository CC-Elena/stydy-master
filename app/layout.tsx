import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "面试肌肉｜AI Coding 面试冲刺训练",
  description: "通过结构化学习、主动回忆、限时表达和压力追问，把理解训练成可面试表达。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
