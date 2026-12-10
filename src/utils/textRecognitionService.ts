/**
 * High-Precision Messy Handwriting Renderer & Unified Server OCR Service
 * SmartBoard 75 Pro
 *
 * Capabilities:
 * 1. renderHighContrastHandwritingPng: Converts raw blackboard chalk strokes into ultra-crisp,
 *    lossless black-on-white PNG with adaptive ink thickness & dilated Vietnamese accent marks.
 * 2. cropCanvasRegion: Crops strictly the bounded rectangle of selected strokes.
 * 3. callServerHandwritingOCR: Deduplicates in-flight OCR requests and caches recognized results,
 *    routing strictly through /api/ai/recognize-handwriting.
 */

import { StrokePoint } from '../types';
import { getGeminiApiKey } from './geminiClient';

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface CroppedRegion {
  dataUrl: string;
  width: number;
  height: number;
  bounds: BoundingBox;
}

export interface HandwritingOcrResponse {
  text: string;
  error?: string;
  status?: number;
}

// Result cache & in-flight deduplication maps (keyed by image fingerprint + quality)
const ocrCache = new Map<string, string>();
const inFlightOcrRequests = new Map<string, Promise<HandwritingOcrResponse>>();

function computeImageCacheKey(imageDataUrl: string, quality: string): string {
  const len = imageDataUrl.length;
  const mid = imageDataUrl.slice(Math.floor(len / 2), Math.floor(len / 2) + 48);
  const tail = imageDataUrl.slice(-80);
  return `${quality}:${len}:${mid}:${tail}`;
}

/**
 * Estimates median vertical stroke height across non-dot strokes to scale ink weight naturally
 * so mouse/stylus thin chalk (2px) becomes legible dark marker ink even on large boards.
 */
function estimateVisualLineHeight(strokeSegments: StrokePoint[][], totalSpanY: number): number {
  const heights: number[] = [];
  for (const seg of strokeSegments) {
    if (!seg || seg.length < 3) continue;
    let sy0 = Infinity;
    let sy1 = -Infinity;
    for (const p of seg) {
      if (p.y < sy0) sy0 = p.y;
      if (p.y > sy1) sy1 = p.y;
    }
    const h = sy1 - sy0;
    if (h >= 12) heights.push(h);
  }
  if (heights.length === 0) return Math.max(40, Math.min(180, totalSpanY));
  heights.sort((a, b) => a - b);
  const p75 = heights[Math.min(heights.length - 1, Math.floor(heights.length * 0.75))];
  return Math.max(36, Math.min(220, p75));
}

/**
 * Renders stroke segments to an ultra-crisp lossless PNG (#000000 ink on #FFFFFF pure white)
 * optimized for Gemini Vision OCR of messy / rushed Vietnamese chalkboard handwriting.
 */
export function renderHighContrastHandwritingPng(
  strokeSegments: StrokePoint[][],
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  padding = 32
): { dataUrl: string; width: number; height: number } | null {
  const strokeW = Math.max(10, maxX - minX);
  const strokeH = Math.max(10, maxY - minY);
  const pad = Math.max(32, padding);
  const rawW = strokeW + pad * 2;
  const rawH = strokeH + pad * 2;

  // Keep resolution generous (min height 180px for crisp Vietnamese accents, max 1280x760)
  const MAX_W = 1280;
  const MAX_H = 760;
  let scale = Math.min(MAX_W / rawW, MAX_H / rawH, 2.5);
  if (rawH * scale < 180 && rawW * (180 / rawH) <= MAX_W) {
    scale = Math.min(3.0, 180 / rawH);
  }

  const targetW = Math.max(160, Math.round(rawW * scale));
  const targetH = Math.max(110, Math.round(rawH * scale));

  try {
    let offscreen: HTMLCanvasElement;
    if (typeof document !== 'undefined') {
      offscreen = document.createElement('canvas');
      offscreen.width = targetW;
      offscreen.height = targetH;
    } else {
      offscreen = new (globalThis as any).OffscreenCanvas(targetW, targetH);
    }

    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;

    // 1. Pure opaque white background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);

    // 2. Adaptive bold dark ink thickness proportional to visual character height
    const avgCharHeight = estimateVisualLineHeight(strokeSegments, strokeH);
    const adaptiveStrokeWidth = Math.max(
      4.4,
      Math.min(9.5, Math.max(avgCharHeight * 0.056, 4.8 / Math.max(0.65, scale)))
    );

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-minX + pad, -minY + pad);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#000000';
    ctx.lineWidth = adaptiveStrokeWidth;

    for (const segment of strokeSegments) {
      if (!segment || segment.length === 0) continue;

      let sMinX = Infinity, sMaxX = -Infinity, sMinY = Infinity, sMaxY = -Infinity;
      for (const p of segment) {
        if (p.x < sMinX) sMinX = p.x;
        if (p.x > sMaxX) sMaxX = p.x;
        if (p.y < sMinY) sMinY = p.y;
        if (p.y > sMaxY) sMaxY = p.y;
      }
      const spanX = sMaxX - sMinX;
      const spanY = sMaxY - sMinY;
      const isTinyDot = segment.length <= 4 && spanX <= 7 && spanY <= 7;

      if (segment.length === 1 || isTinyDot) {
        // Dilate dots (i, j, dấu nặng, dấu chấm) so Vision AI never drops them
        ctx.beginPath();
        ctx.arc(segment[0].x, segment[0].y, Math.max(4.6, adaptiveStrokeWidth * 0.72), 0, Math.PI * 2);
        ctx.fill();
      } else if (segment.length === 2) {
        // Crisp short accent stroke (dấu sắc, huyền, mũ, gạch đ)
        const r = Math.max(3.0, adaptiveStrokeWidth * 0.45);
        ctx.beginPath();
        ctx.arc(segment[0].x, segment[0].y, r, 0, Math.PI * 2);
        ctx.arc(segment[1].x, segment[1].y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(segment[0].x, segment[0].y);
        ctx.lineTo(segment[1].x, segment[1].y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(segment[0].x, segment[0].y);
        for (let i = 1; i < segment.length - 1; i++) {
          const xc = (segment[i].x + segment[i + 1].x) / 2;
          const yc = (segment[i].y + segment[i + 1].y) / 2;
          ctx.quadraticCurveTo(segment[i].x, segment[i].y, xc, yc);
        }
        const last = segment[segment.length - 1];
        const prev = segment[segment.length - 2];
        ctx.quadraticCurveTo(prev.x, prev.y, last.x, last.y);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Lossless PNG preserves razor-sharp stroke edges & Vietnamese tone marks
    const dataUrl = offscreen.toDataURL('image/png');
    return { dataUrl, width: targetW, height: targetH };
  } catch (err) {
    console.warn('renderHighContrastHandwritingPng error:', err);
    return null;
  }
}

/**
 * Trích xuất ảnh vùng chữ viết tay chuẩn hóa nền trắng / nét đen sắc nét
 */
export function cropCanvasRegion(
  canvas: HTMLCanvasElement | null,
  box: BoundingBox,
  strokes: Array<{ points?: StrokePoint[]; color?: string; size?: number; tool?: string }> = [],
  _boardScrollX = 0,
  _boardScrollY = 0,
  padding = 28
): CroppedRegion | null {
  const strokeSegments: StrokePoint[][] = [];
  const allPoints: StrokePoint[] = [];

  if (Array.isArray(strokes) && strokes.length > 0) {
    strokes.forEach((s) => {
      if (s.points && s.points.length > 0) {
        strokeSegments.push(s.points);
        allPoints.push(...s.points);
      }
    });
  }

  let sMinX = box.minX;
  let sMaxX = box.maxX;
  let sMinY = box.minY;
  let sMaxY = box.maxY;

  if (allPoints.length > 0) {
    let pMinX = Infinity, pMaxX = -Infinity, pMinY = Infinity, pMaxY = -Infinity;
    for (const p of allPoints) {
      if (p.x < pMinX) pMinX = p.x;
      if (p.x > pMaxX) pMaxX = p.x;
      if (p.y < pMinY) pMinY = p.y;
      if (p.y > pMaxY) pMaxY = p.y;
    }
    if (pMinX !== Infinity) {
      sMinX = pMinX;
      sMaxX = pMaxX;
      sMinY = pMinY;
      sMaxY = pMaxY;
    }
  }

  if (strokeSegments.length > 0) {
    const rendered = renderHighContrastHandwritingPng(strokeSegments, sMinX, sMinY, sMaxX, sMaxY, padding);
    if (!rendered) return null;
    return {
      dataUrl: rendered.dataUrl,
      width: rendered.width,
      height: rendered.height,
      bounds: { minX: sMinX, minY: sMinY, maxX: sMaxX, maxY: sMaxY },
    };
  }

  // Fallback: direct crop from canvas if no vector points exist
  if (!canvas) return null;
  try {
    const w = Math.max(40, Math.round(sMaxX - sMinX));
    const h = Math.max(40, Math.round(sMaxY - sMinY));
    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, sMinX, sMinY, w, h, 0, 0, w, h);
    return {
      dataUrl: offscreen.toDataURL('image/png'),
      width: w,
      height: h,
      bounds: { minX: sMinX, minY: sMinY, maxX: sMaxX, maxY: sMaxY },
    };
  } catch (err) {
    console.warn('cropCanvasRegion canvas fallback error:', err);
    return null;
  }
}

/**
 * Unified server-side OCR caller with caching & in-flight deduplication.
 * Prevents duplicate concurrent requests when background preview + explicit click run close together.
 */
export async function callServerHandwritingOCR(
  imageDataUrl: string,
  options: {
    contextHint?: string;
    quality?: 'fast' | 'accurate';
    timeoutMs?: number;
  } = {}
): Promise<HandwritingOcrResponse> {
  if (!imageDataUrl) return { text: '' };

  const quality = options.quality || 'accurate';
  const cacheKey = computeImageCacheKey(imageDataUrl, quality);
  const fastCacheKey = computeImageCacheKey(imageDataUrl, 'fast');
  const accCacheKey = computeImageCacheKey(imageDataUrl, 'accurate');

  if (ocrCache.has(accCacheKey)) {
    return { text: ocrCache.get(accCacheKey)!, status: 200 };
  }
  if (quality === 'fast' && ocrCache.has(fastCacheKey)) {
    return { text: ocrCache.get(fastCacheKey)!, status: 200 };
  }

  // Share any already running request for the exact same cropped image (even if background preview started first)
  if (inFlightOcrRequests.has(cacheKey)) {
    return inFlightOcrRequests.get(cacheKey)!;
  }
  if (quality === 'accurate' && inFlightOcrRequests.has(fastCacheKey)) {
    const fastRes = await inFlightOcrRequests.get(fastCacheKey)!;
    if (fastRes.text) {
      ocrCache.set(accCacheKey, fastRes.text);
      return fastRes;
    }
  }

  const cleanBase64 = imageDataUrl.replace(/^data:image\/\w+;base64,/, '');
  const mimeMatch = imageDataUrl.match(/^data:(image\/\w+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
  const timeoutMs = options.timeoutMs || (quality === 'accurate' ? 22000 : 14000);

  const customKey = getGeminiApiKey();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (customKey) {
    headers['x-gemini-api-key'] = customKey;
  }

  const requestPromise = (async (): Promise<HandwritingOcrResponse> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch('/api/ai/recognize-handwriting', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: cleanBase64,
          mimeType,
          context: options.contextHint || '',
          quality,
        }),
      });
      clearTimeout(timer);

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};

      if (res.ok && data?.text) {
        const cleaned = cleanOcrResult(String(data.text));
        if (cleaned) {
          ocrCache.set(cacheKey, cleaned);
          ocrCache.set(accCacheKey, cleaned);
          return { text: cleaned, status: res.status };
        }
      }

      return {
        text: '',
        status: res.status,
        error: data?.error || (res.ok ? 'Không nhận diện được chữ rõ ràng.' : `Lỗi máy chủ AI (${res.status}).`),
      };
    } catch (err: any) {
      clearTimeout(timer);
      const isAbort = err?.name === 'AbortError';
      return {
        text: '',
        error: isAbort
          ? 'Hết thời gian chờ máy chủ AI. Thầy cô bấm thử lại nhé.'
          : 'Không thể kết nối máy chủ nhận diện chữ viết tay.',
      };
    } finally {
      inFlightOcrRequests.delete(cacheKey);
    }
  })();

  inFlightOcrRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

/**
 * Nhận diện chữ viết tay / số / công thức nhanh qua server OCR
 */
export async function recognizeHandwritingFast(
  imageDataUrl: string,
  contextHint = 'chữ viết tay bảng xanh, toán học, hình học'
): Promise<string> {
  const res = await callServerHandwritingOCR(imageDataUrl, {
    contextHint,
    quality: 'fast',
    timeoutMs: 15000,
  });
  return res.text;
}

/**
 * Làm sạch văn bản OCR trả về (loại bỏ markdown, dấu ngoặc kép, giữ nguyên các dòng xuống dòng \n)
 */
export function cleanOcrResult(raw: string): string {
  if (!raw) return '';
  let s = raw.replace(/\r\n/g, '\n').trim();

  // 1. Gỡ bỏ khối mã markdown ```...```
  s = s.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/gi, '').trim();

  // 2. Loại bỏ tiền tố giải thích nếu có
  s = s.replace(/^(ảnh|hình|image|picture)\s*\d*\s*[:\-–—]\s*/i, '');
  s = s.replace(/^trong\s+(ảnh|hình|bức ảnh)\s*\d*\s*(là|hiển thị|chứa)?\s*[:\-–—]?\s*/i, '');
  s = s.replace(/^(đây là|nội dung trong ảnh là|văn bản trong ảnh là|chữ trong ảnh là|kết quả nhận diện)\s*[:\-–—]?\s*/i, '');
  if (s.toLowerCase().trim() === 'ảnh 1' || s.toLowerCase().trim() === 'hình 1') {
    s = '1';
  }

  // 3. Nếu AI xuất cú pháp ánh xạ ngắn: `\` -> 'C'
  if (!s.includes('\n') && !s.includes('=>') && !s.includes('\\Rightarrow') && !s.includes('\\Leftrightarrow') && s.length < 40) {
    const arrowMatch = s.match(/(?:->|thành|đọc là)\s*['"`]?([^'"`\n]+)['"`]?/i);
    if (arrowMatch && arrowMatch[1] && arrowMatch[1].trim()) {
      s = arrowMatch[1].trim();
    }
  }

  // 4. Gỡ bỏ dấu nháy đơn, nháy kép bọc ngoài (nhưng KHÔNG xóa ' của đạo hàm y' bên trong)
  s = s.replace(/^[`"“”«»]+/, '').replace(/[`"“”«»]+$/, '');
  return s
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}
