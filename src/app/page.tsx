'use client';

import { useState, useCallback, useRef } from 'react';
import type { ProcessingState } from '@/types';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const VALID_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ERROR_MESSAGES: Record<string, string> = {
  FILE_TOO_LARGE: '图片太大了，请压缩后重试',
  INVALID_FORMAT: '只支持 JPG/PNG/WebP 格式',
  IMAGE_ERROR: '图片无法读取，请换一张试试',
  API_ERROR: '服务暂时不可用，请稍后重试',
  RATE_LIMIT: '今日额度已用完，明天再来吧',
};

export default function Home() {
  const [state, setState] = useState<ProcessingState>('idle');
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processImage = useCallback(async (file: File) => {
    if (!file) return;

    // Validate
    if (file.size > MAX_FILE_SIZE) {
      setError(ERROR_MESSAGES.FILE_TOO_LARGE);
      setState('error');
      return;
    }
    if (!VALID_TYPES.includes(file.type)) {
      setError(ERROR_MESSAGES.INVALID_FORMAT);
      setState('error');
      return;
    }

    // Show original image
    setOriginalImage(URL.createObjectURL(file));
    setResultImage(null);
    setError(null);
    setState('uploading');

    // Upload and process
    const formData = new FormData();
    formData.append('image', file);

    setState('processing');

    try {
      const response = await fetch('/api/remove-bg', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!data.success) {
        setError(ERROR_MESSAGES[data.error] || ERROR_MESSAGES.API_ERROR);
        setState('error');
        return;
      }

      setResultImage(data.result);
      setState('done');
    } catch (err) {
      console.error('Upload error:', err);
      setError(ERROR_MESSAGES.API_ERROR);
      setState('error');
    }
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processImage(file);
    },
    [processImage]
  );

  // Drag events on the drop zone
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only hide if leaving the drop zone entirely
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        if (VALID_TYPES.includes(file.type)) {
          processImage(file);
        } else {
          setError(ERROR_MESSAGES.INVALID_FORMAT);
          setState('error');
        }
      }
    },
    [processImage]
  );

  const downloadResult = useCallback(() => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = 'background-removed.png';
    link.click();
  }, [resultImage]);

  const reset = useCallback(() => {
    setState('idle');
    setOriginalImage(null);
    setResultImage(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">BgRemover</h1>
          <p className="text-slate-400">移除图片背景 · AI 驱动 · 免费使用</p>
        </div>

        {/* Upload Area - idle or error state */}
        {(state === 'idle' || state === 'error') && (
          <div
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
              transition-all duration-200 select-none
              ${isDragging
                ? 'border-blue-400 bg-blue-500/20 scale-[1.02]'
                : 'border-slate-600 hover:border-slate-500 hover:bg-slate-800/50'
              }
            `}
          >
            {/* Hidden file input */}
            <input
              id="file-upload"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              className="sr-only"
            />

            {/* Visual clickable area */}
            <label
              htmlFor="file-upload"
              className="block cursor-pointer"
            >
              <div className="text-6xl mb-4 select-none">🖼️</div>
              <p className="text-lg text-white mb-2">
                {isDragging ? '松开以上传' : '拖拽图片到此处，或点击选择文件'}
              </p>
              <p className="text-sm text-slate-500">
                支持 JPG、PNG、WebP，最大 10MB
              </p>
            </label>
          </div>
        )}

        {/* Error State */}
        {state === 'error' && error && (
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-center">
            <p className="font-medium">{error}</p>
            <button
              onClick={reset}
              className="mt-2 text-sm text-red-400/80 hover:text-red-300 underline"
            >
              重新上传
            </button>
          </div>
        )}

        {/* Loading State */}
        {(state === 'uploading' || state === 'processing') && (
          <div className="bg-slate-800/50 rounded-2xl p-8 text-center">
            {originalImage && (
              <div className="mb-6">
                <p className="text-slate-400 mb-3 text-sm">原图</p>
                <img
                  src={originalImage}
                  alt="Original"
                  className="max-h-64 mx-auto rounded-lg shadow-lg"
                />
              </div>
            )}
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-300">
                {state === 'uploading' ? '正在上传...' : '正在移除背景...'}
              </p>
            </div>
          </div>
        )}

        {/* Result State */}
        {state === 'done' && resultImage && (
          <div className="space-y-6">
            {/* Comparison */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800/50 rounded-2xl p-4">
                <p className="text-slate-400 mb-3 text-sm text-center">原图</p>
                <img
                  src={originalImage!}
                  alt="Original"
                  className="w-full rounded-lg"
                />
              </div>
              <div className="bg-slate-800/50 rounded-2xl p-4">
                <p className="text-slate-400 mb-3 text-sm text-center">移除背景</p>
                <div className="relative rounded-lg overflow-hidden bg-checkerboard">
                  <img src={resultImage} alt="Result" className="w-full" />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={downloadResult}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-4 px-6 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <span>⬇️</span> 下载 PNG
              </button>
              <button
                onClick={reset}
                className="px-6 py-4 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition-colors"
              >
                处理下一张
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-slate-600 text-sm mt-8">
          基于 Remove.bg API · 最大 10MB · 每日额度有限
        </p>
      </div>

      <style jsx global>{`
        .bg-checkerboard {
          background-image: url("data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='8' height='8' fill='%23ffffff'/%3E%3Crect x='8' y='8' width='8' height='8' fill='%23ffffff'/%3E%3Crect x='8' width='8' height='8' fill='%23e5e7eb'/%3E%3Crect y='8' width='8' height='8' fill='%23e5e7eb'/%3E%3C/svg%3E");
        }
      `}</style>
    </main>
  );
}
