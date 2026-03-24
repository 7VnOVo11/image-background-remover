import { NextRequest, NextResponse } from 'next/server';

const REMOVE_BG_API_KEY = process.env.REMOVE_BG_API_KEY || '';
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ERROR_MESSAGES: Record<string, string> = {
  FILE_TOO_LARGE: '图片太大了，请压缩后重试',
  INVALID_FORMAT: '只支持 JPG/PNG/WebP 格式',
  IMAGE_ERROR: '图片无法读取，请换一张试试',
  API_ERROR: '服务暂时不可用，请稍后重试',
  RATE_LIMIT: '今日额度已用完，明天再来吧',
};

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'IMAGE_ERROR' },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: 'FILE_TOO_LARGE' },
        { status: 400 }
      );
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: 'INVALID_FORMAT' },
        { status: 400 }
      );
    }

    // If no API key configured, return mock response for demo
    if (!REMOVE_BG_API_KEY) {
      // Just return the original image as demo
      const base64 = await fileToBase64(file);
      return NextResponse.json({ success: true, result: base64 });
    }

    // Call Remove.bg API
    const removeBgFormData = new FormData();
    removeBgFormData.append('image_file', file);
    removeBgFormData.append('size', 'auto');

    let response: Response;
    try {
      response = await fetch('https://api.remove.bg/v1.0/removebg', {
        method: 'POST',
        headers: {
          'X-Api-Key': REMOVE_BG_API_KEY,
        },
        body: removeBgFormData,
      });
    } catch (fetchError) {
      console.error('[remove-bg] Fetch error:', fetchError);
      return NextResponse.json(
        { success: false, error: 'API_ERROR' },
        { status: 500 }
      );
    }

    if (!response.ok) {
      console.error('[remove-bg] Remove.bg error:', response.status, await response.text());
      if (response.status === 402) {
        return NextResponse.json(
          { success: false, error: 'RATE_LIMIT' },
          { status: 402 }
        );
      }
      return NextResponse.json(
        { success: false, error: 'API_ERROR' },
        { status: 500 }
      );
    }

    const blob = await response.blob();
    const base64 = await blobToBase64(blob);

    return NextResponse.json({ success: true, result: base64 });
  } catch (err) {
    console.error('[remove-bg] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'API_ERROR' },
      { status: 500 }
    );
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function blobToBase64(blob: Blob): Promise<string> {
  const arrayBuffer = await blob.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64 = buffer.toString('base64');
  const mimeType = blob.type || 'image/png';
  return `data:${mimeType};base64,${base64}`;
}
