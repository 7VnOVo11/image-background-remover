import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BgRemover - 移除图片背景',
  description: '使用 AI 快速移除图片背景，支持 JPG、PNG、WebP 格式',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
