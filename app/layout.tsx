import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "数学自习室 · 人工智能数学基础",
  description: "复习教材中的数学知识，随堂练习并同步学习记录。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
