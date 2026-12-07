import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import { QuizQuestion, SubjectType } from '../types';
import { ommlNodeToLatex, extractTextFromDocBinary } from './docxMathParser';
import { wmfToSvgDataUrl } from './wmfToSvg';
import { extractMathTypeLatex } from './mtefParser';
import { extractCleanPdfText } from './pdfTextExtractor';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${
    pdfjsLib.version || '3.11.174'
  }/pdf.worker.min.js`;
}

export interface SourcePageCanvasData {
  pageIndex: number;
  label: string;
  dataUrl: string;
  width: number;
  height: number;
  extractedText?: string;
}

export interface RecreatedExamQuestion extends QuizQuestion {
  questionNumber?: number;
  sourcePageIndex?: number;
  figureBox?: [number, number, number, number];
}

export interface RecreatedExamResult {
  examTitle: string;
  subject: string;
  questions: RecreatedExamQuestion[];
  sourcePages: SourcePageCanvasData[];
  extractionMethod: 'docx_xml' | 'pdf_vision_hybrid' | 'image_vision' | 'doc_binary';
  stats: {
    totalQuestions: number;
    extractedFiguresCount: number;
    pageCount: number;
  };
}

export interface RecreateProgressInfo {
  percent: number;
  stageLabel: string;
}

function getLocalName(el: Element): string {
  return el.localName || el.tagName.split(':').pop() || '';
}

function getAttrValue(element: Element, ...attrNames: string[]): string {
  for (const name of attrNames) {
    const val = element.getAttribute(name);
    if (val) return val;
  }
  for (let i = 0; i < element.attributes.length; i++) {
    const attr = element.attributes[i];
    const local = attr.localName || attr.name.split(':').pop() || '';
    for (const name of attrNames) {
      const bare = name.split(':').pop() || name;
      if (local.toLowerCase() === bare.toLowerCase()) {
        return attr.value;
      }
    }
  }
  return '';
}

function findChildByLocalNames(element: Element, localNames: string[]): Element | null {
  for (let i = 0; i < element.children.length; i++) {
    const child = element.children[i];
    const name = getLocalName(child);
    if (localNames.includes(name)) return child;
    const found = findChildByLocalNames(child, localNames);
    if (found) return found;
  }
  return null;
}

function findChildrenByLocalNames(element: Element, localNames: string[]): Element[] {
  const result: Element[] = [];
  function recurse(el: Element) {
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i];
      const name = getLocalName(child);
      if (localNames.includes(name)) {
        result.push(child);
      }
      recurse(child);
    }
  }
  recurse(element);
  return result;
}

/**
 * Loads an image dataUrl onto an offscreen canvas, verifies non-trivial pixel size,
 * and returns normalized DataURL + natural dimensions + optional compact JPEG base64 for AI vision.
 */
async function inspectAndNormalizeMediaDataUrl(
  dataUrl: string,
  maxPreviewDim = 768
): Promise<{
  finalDataUrl: string;
  width: number;
  height: number;
  aiBase64?: string;
  aiMimeType?: string;
} | null> {
  if (!dataUrl || typeof document === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const natW = img.naturalWidth || 0;
      const natH = img.naturalHeight || 0;
      // Ignore 1px tracking spacers or empty shapes
      if (natW < 18 || natH < 18) {
        resolve(null);
        return;
      }

      // If SVG from WMF/EMF, rasterize cleanly to crisp PNG so it displays & exports 100% consistently everywhere
      let finalDataUrl = dataUrl;
      try {
        const isSvg = dataUrl.startsWith('data:image/svg+xml');
        if (isSvg) {
          const targetScale = Math.min(2.5, Math.max(1, 720 / Math.max(natW, natH)));
          const outW = Math.max(40, Math.round(natW * targetScale));
          const outH = Math.max(40, Math.round(natH * targetScale));
          const pngCanvas = document.createElement('canvas');
          pngCanvas.width = outW;
          pngCanvas.height = outH;
          const pCtx = pngCanvas.getContext('2d');
          if (pCtx) {
            pCtx.fillStyle = '#ffffff';
            pCtx.fillRect(0, 0, outW, outH);
            pCtx.drawImage(img, 0, 0, outW, outH);
            finalDataUrl = pngCanvas.toDataURL('image/png');
          }
        }

        // Create compact JPEG preview for AI Vision inspection
        const aiScale = Math.min(1, maxPreviewDim / Math.max(natW, natH));
        const aiW = Math.max(32, Math.round(natW * aiScale));
        const aiH = Math.max(32, Math.round(natH * aiScale));
        const aiCanvas = document.createElement('canvas');
        aiCanvas.width = aiW;
        aiCanvas.height = aiH;
        const aCtx = aiCanvas.getContext('2d');
        if (aCtx) {
          aCtx.fillStyle = '#ffffff';
          aCtx.fillRect(0, 0, aiW, aiH);
          aCtx.drawImage(img, 0, 0, aiW, aiH);
          const aiDataUrl = aiCanvas.toDataURL('image/jpeg', 0.84);
          const base64 = aiDataUrl.split(',')[1];
          resolve({
            finalDataUrl,
            width: natW,
            height: natH,
            aiBase64: base64,
            aiMimeType: 'image/jpeg',
          });
          return;
        }
      } catch {
        // fallback below
      }

      resolve({
        finalDataUrl,
        width: natW,
        height: natH,
      });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

interface ExtractedDocxPayload {
  structuredText: string;
  mediaDataUrlMap: Record<string, string>; // media_1 -> data:image/...
  aiMediaList: Array<{ id: string; mimeType: string; base64: string }>;
}

/**
 * Parses a Word (.docx) file:
 * - Converts OMML (<m:oMath>) & MathType OLE (.bin) equations into exact $...$ LaTeX
 * - Extracts genuine illustrative diagrams (raster PNG/JPG/GIF + non-OLE WMF/EMF figures)
 *   into deterministic tokens [[IMAGE_ID: media_X]] positioned inline with their question text.
 */
async function extractDocxForReconstruction(arrayBuffer: ArrayBuffer): Promise<ExtractedDocxPayload> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const relsXmlStr = await zip.file('word/_rels/document.xml.rels')?.async('string');

  const rawMediaMap: Record<string, string> = {};
  const oleMathMap: Record<string, string> = {};

  if (relsXmlStr) {
    const parser = new DOMParser();
    const relsDoc = parser.parseFromString(relsXmlStr, 'application/xml');
    const relationships = relsDoc.querySelectorAll('Relationship');

    for (let i = 0; i < relationships.length; i++) {
      const rel = relationships[i];
      const id = rel.getAttribute('Id');
      const target = rel.getAttribute('Target');
      const type = rel.getAttribute('Type') || '';
      if (!id || !target) continue;

      const mediaPath = target.startsWith('/') ? target.slice(1) : `word/${target.replace(/^word\//, '')}`;
      const fileInZip = zip.file(mediaPath) || zip.file(`word/${target}`) || zip.file(target);
      if (!fileInZip) continue;

      const ext = mediaPath.split('.').pop()?.toLowerCase() || '';
      if (ext === 'wmf' || ext === 'emf') {
        try {
          const bytes = await fileInZip.async('uint8array');
          const svgUrl = wmfToSvgDataUrl(bytes);
          if (svgUrl) rawMediaMap[id] = svgUrl;
        } catch {
          // ignore unparseable wmf
        }
      } else if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
        const base64 = await fileInZip.async('base64');
        const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
        rawMediaMap[id] = `data:${mime};base64,${base64}`;
      } else if (type.includes('oleObject') || target.includes('embeddings/') || ext === 'bin') {
        try {
          const oleBytes = await fileInZip.async('uint8array');
          const latex = extractMathTypeLatex(oleBytes);
          if (latex) oleMathMap[id] = latex;
        } catch {
          // ignore
        }
      }
    }
  }

  const docXmlStr = await zip.file('word/document.xml')?.async('string');
  if (!docXmlStr) {
    throw new Error('Không tìm thấy nội dung word/document.xml trong tệp Word.');
  }

  const parser = new DOMParser();
  const docXml = parser.parseFromString(docXmlStr, 'application/xml');
  const bodyEl =
    docXml.getElementsByTagNameNS('*', 'body')[0] ||
    docXml.getElementsByTagName('w:body')[0] ||
    docXml.getElementsByTagName('body')[0];
  if (!bodyEl) {
    throw new Error('Cấu trúc tệp .docx không hợp lệ (thiếu thẻ body).');
  }

  // Track which rIds are true diagrams (versus MathType equations) in exact reading order
  const rIdToToken: Record<string, string> = {};
  const tokenToRawDataUrl: Record<string, string> = {};
  let mediaCounter = 0;

  const registerFigureRId = (rId: string): string | null => {
    if (!rId || !rawMediaMap[rId]) return null;
    if (rIdToToken[rId]) return rIdToToken[rId];
    mediaCounter += 1;
    const token = `media_${mediaCounter}`;
    rIdToToken[rId] = token;
    tokenToRawDataUrl[token] = rawMediaMap[rId];
    return token;
  };

  const parseNode = (node: Element): string => {
    const tag = getLocalName(node);

    if (tag === 'oMath' || tag === 'oMathPara') {
      const latex = ommlNodeToLatex(node).trim();
      return latex ? ` $${latex}$ ` : '';
    }

    if (tag === 'object' || tag === 'pict' || tag === 'OLEObject') {
      const oleObj = tag === 'OLEObject' ? node : findChildByLocalNames(node, ['OLEObject']);
      const oleId = oleObj ? getAttrValue(oleObj, 'r:id', 'id') : '';
      if (oleId && oleMathMap[oleId]) {
        return ` $${oleMathMap[oleId]}$ `;
      }
      // If it's a MathType OLE equation whose binary failed MTEF decode, check progID
      const progId = oleObj ? getAttrValue(oleObj, 'ProgID') : '';
      const isEquationOle = /Equation/i.test(progId);
      const imgData = findChildByLocalNames(node, ['imagedata']);
      const imgId = imgData ? getAttrValue(imgData, 'r:id', 'id') : '';
      if (!isEquationOle) {
        const token = registerFigureRId(imgId || oleId);
        if (token) return `\n[[IMAGE_ID: ${token}]]\n`;
      }
      return '';
    }

    if (tag === 'drawing') {
      const blip = findChildByLocalNames(node, ['blip']);
      const embedId = blip ? getAttrValue(blip, 'r:embed', 'embed') : '';
      const token = registerFigureRId(embedId);
      if (token) return `\n[[IMAGE_ID: ${token}]]\n`;
      return '';
    }

    if (tag === 'r') {
      let out = '';
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        const cTag = getLocalName(child);
        if (cTag === 'rPr') continue;
        if (cTag === 't') out += child.textContent || '';
        else if (cTag === 'tab') out += '  ';
        else if (cTag === 'br') out += '\n';
        else out += parseNode(child);
      }
      return out;
    }

    if (tag === 'tab') return '  ';
    if (tag === 'br') return '\n';

    let acc = '';
    for (let i = 0; i < node.children.length; i++) {
      acc += parseNode(node.children[i]);
    }
    return acc;
  };

  const lines: string[] = [];
  const bodyChildren = Array.from(bodyEl.children);

  for (const node of bodyChildren) {
    const tag = getLocalName(node);
    if (tag === 'p') {
      let pText = '';
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (getLocalName(child) === 'pPr') continue;
        pText += parseNode(child);
      }
      const cleaned = pText.replace(/[ \t]+\n/g, '\n').trim();
      if (cleaned) lines.push(cleaned);
    } else if (tag === 'tbl') {
      const rows = findChildrenByLocalNames(node, ['tr']);
      for (const row of rows) {
        const cells = findChildrenByLocalNames(row, ['tc']);
        const cellTexts = cells.map((cell) => {
          const paras = findChildrenByLocalNames(cell, ['p']);
          const parts = paras
            .map((cp) => {
              let ct = '';
              for (let i = 0; i < cp.children.length; i++) {
                const ch = cp.children[i];
                if (getLocalName(ch) === 'pPr') continue;
                ct += parseNode(ch);
              }
              return ct.trim();
            })
            .filter(Boolean);
          return parts.join(' ');
        });
        if (cellTexts.some(Boolean)) {
          lines.push(`| ${cellTexts.join(' | ')} |`);
        }
      }
    }
  }

  // Normalize extracted media images, filter out 1px artifacts, rasterize WMF SVGs to crisp PNG
  const mediaDataUrlMap: Record<string, string> = {};
  const aiMediaList: Array<{ id: string; mimeType: string; base64: string }> = [];

  for (const [token, rawUrl] of Object.entries(tokenToRawDataUrl)) {
    const normalized = await inspectAndNormalizeMediaDataUrl(rawUrl, 640);
    if (normalized) {
      mediaDataUrlMap[token] = normalized.finalDataUrl;
      if (normalized.aiBase64 && normalized.aiMimeType && aiMediaList.length < 12) {
        aiMediaList.push({
          id: token,
          mimeType: normalized.aiMimeType,
          base64: normalized.aiBase64,
        });
      }
    }
  }

  // Remove tokens whose images were tiny invalid spacers
  let structuredText = lines.join('\n');
  for (const token of Object.keys(tokenToRawDataUrl)) {
    if (!mediaDataUrlMap[token]) {
      structuredText = structuredText.replace(new RegExp(`\\[\\[IMAGE_ID:\\s*${token}\\]\\]`, 'g'), '');
    }
  }

  return {
    structuredText: structuredText.trim(),
    mediaDataUrlMap,
    aiMediaList,
  };
}

/**
 * Crops a normalized [ymin, xmin, ymax, xmax] (0..1000 scale) box from a page DataURL
 * onto an offscreen canvas with subtle smart padding so axis/vertex labels are never clipped.
 */
export async function cropFigureFromPageDataUrl(
  pageDataUrl: string,
  box: [number, number, number, number],
  paddingPct = 10 // 1.0% on 0..1000 scale
): Promise<string | null> {
  if (!pageDataUrl || !Array.isArray(box) || box.length !== 4 || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          resolve(null);
          return;
        }

        const ymin = Math.max(0, Math.min(990, Number(box[0]) - paddingPct));
        const xmin = Math.max(0, Math.min(990, Number(box[1]) - paddingPct));
        const ymax = Math.max(ymin + 12, Math.min(1000, Number(box[2]) + paddingPct));
        const xmax = Math.max(xmin + 12, Math.min(1000, Number(box[3]) + paddingPct));

        const sx = Math.round((xmin / 1000) * w);
        const sy = Math.round((ymin / 1000) * h);
        const sw = Math.max(16, Math.round(((xmax - xmin) / 1000) * w));
        const sh = Math.max(16, Math.round(((ymax - ymin) / 1000) * h));

        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sw, sh);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = pageDataUrl;
  });
}

/**
 * Renders PDF pages onto crisp canvases + extracts clean Vietnamese text layer per page.
 */
async function renderPdfToSourcePages(
  arrayBuffer: ArrayBuffer,
  onProgress?: (p: RecreateProgressInfo) => void
): Promise<SourcePageCanvasData[]> {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const maxPages = Math.min(totalPages, 16);
  const renderScale = maxPages <= 6 ? 2.0 : 1.6;
  const sourcePages: SourcePageCanvasData[] = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    onProgress?.({
      percent: Math.round((pageNum / maxPages) * 30),
      stageLabel: `Đang kết xuất trang PDF ${pageNum}/${maxPages} (độ nét cao để bóc tách hình ảnh)...`,
    });

    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: renderScale });

    // Cap extreme dimensions while preserving crisp diagram detail
    const maxDim = 2200;
    const adjustScale = Math.min(1, maxDim / Math.max(viewport.width, viewport.height));
    const targetViewport =
      adjustScale < 1 ? page.getViewport({ scale: renderScale * adjustScale }) : viewport;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(targetViewport.width);
    canvas.height = Math.round(targetViewport.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: targetViewport }).promise;
    }

    let extractedText = '';
    try {
      const textContent = await page.getTextContent();
      extractedText = extractCleanPdfText(textContent);
    } catch {
      // scanned PDF without text layer
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.90);
    sourcePages.push({
      pageIndex: pageNum - 1,
      label: `Trang ${pageNum}`,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      extractedText,
    });
  }

  return sourcePages;
}

/**
 * Normalizes one or more uploaded image files (PNG/JPG/WebP) into sourcePages.
 */
async function renderImageFilesToSourcePages(files: File[]): Promise<SourcePageCanvasData[]> {
  const sourcePages: SourcePageCanvasData[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`Không đọc được ảnh ${file.name}`));
      reader.readAsDataURL(file);
    });

    const normalized = await new Promise<SourcePageCanvasData>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const natW = img.naturalWidth || 1200;
        const natH = img.naturalHeight || 1600;
        const maxDim = 2200;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const outW = Math.round(natW * scale);
        const outH = Math.round(natH * scale);
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, 0, 0, outW, outH);
        }
        resolve({
          pageIndex: i,
          label: files.length > 1 ? `Ảnh ${i + 1}: ${file.name}` : file.name,
          dataUrl: canvas.toDataURL('image/jpeg', 0.91),
          width: outW,
          height: outH,
        });
      };
      img.onerror = () => reject(new Error(`Không thể giải mã hình ảnh ${file.name}`));
      img.src = dataUrl;
    });

    sourcePages.push(normalized);
  }

  return sourcePages;
}

function mergeAnswerKeysIntoQuestions(
  questions: RecreatedExamQuestion[],
  answerKeys: Array<{ questionNumber?: number | string; answer?: string }>
): RecreatedExamQuestion[] {
  if (!Array.isArray(answerKeys) || answerKeys.length === 0) return questions;

  const keyMap = new Map<number, string>();
  for (const item of answerKeys) {
    const qNum = Number(String(item?.questionNumber ?? '').replace(/\D+/g, ''));
    const ans = String(item?.answer ?? '').trim();
    if (Number.isFinite(qNum) && qNum > 0 && ans) {
      keyMap.set(qNum, ans);
    }
  }
  if (keyMap.size === 0) return questions;

  return questions.map((q, idx) => {
    const qNum = Number(q.questionNumber) || idx + 1;
    const matched = keyMap.get(qNum);
    if (!matched) return q;

    const cleanUpper = matched.toUpperCase();
    if (q.partType === 'part_2_true_false' && Array.isArray(q.subStatements) && q.subStatements.length > 0) {
      // Parse tokens like "Đ-S-Đ-Đ" or "a) Đ, b) S, c) Đ, d) S" or "Đ S Đ S"
      const tokens = cleanUpper.match(/[ĐDS]|TRUE|FALSE|T|F/g);
      if (tokens && tokens.length >= q.subStatements.length) {
        const updatedSubs = q.subStatements.map((sub, sIdx) => {
          const tk = tokens[sIdx] || '';
          const isTrue = tk === 'Đ' || tk === 'D' || tk === 'TRUE' || tk === 'T';
          return { ...sub, correct: isTrue, isCorrect: isTrue };
        });
        return { ...q, subStatements: updatedSubs, correctAnswer: matched };
      }
    }

    if (q.partType === 'part_3_short_answer') {
      return { ...q, shortAnswerKey: matched, correctAnswer: matched };
    }

    const choiceMatch = cleanUpper.match(/^[A-D]$/);
    if (choiceMatch) {
      return { ...q, correctAnswer: choiceMatch[0] };
    }
    return q;
  });
}

/**
 * Unified Entry Point for "Tái Tạo Đề" (Faithful Exam Reconstruction)
 * Supports: Word (.docx / .doc), PDF (.pdf), Images (.png, .jpg, .jpeg, .webp)
 */
export async function recreateExamFromUploadedFiles(params: {
  files: File[];
  defaultSubject?: SubjectType | string;
  apiKey?: string;
  onProgress?: (info: RecreateProgressInfo) => void;
}): Promise<RecreatedExamResult> {
  const { files, defaultSubject = 'Toán học', apiKey, onProgress } = params;
  if (!files || files.length === 0) {
    throw new Error('Vui lòng chọn ít nhất 1 tệp đề thi (Word, PDF hoặc Ảnh).');
  }

  const primaryFile = files[0];
  const lowerName = primaryFile.name.toLowerCase();

  // Case 1: Word .docx
  if (lowerName.endsWith('.docx')) {
    onProgress?.({ percent: 15, stageLabel: 'Đang giải nén Word (.docx), bóc tách công thức & hình minh họa...' });
    const ab = await primaryFile.arrayBuffer();
    const { structuredText, mediaDataUrlMap, aiMediaList } = await extractDocxForReconstruction(ab);

    if (!structuredText.trim()) {
      throw new Error('Không đọc được nội dung văn bản trong tệp Word .docx này.');
    }

    onProgress?.({ percent: 45, stageLabel: 'AI đang tái tạo nguyên văn cấu trúc đề & khớp hình ảnh từ file Word...' });

    const res = await fetch('/api/ai/recreate-exam', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-gemini-api-key': apiKey } : {}),
      },
      body: JSON.stringify({
        mode: 'docx_structured',
        fileName: primaryFile.name,
        subject: defaultSubject,
        structuredText,
        mediaImages: aiMediaList,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Lỗi máy chủ khi tái tạo đề từ file Word.');
    }

    onProgress?.({ percent: 85, stageLabel: 'Đang gắn hình ảnh gốc vào từng câu hỏi...' });

    const rawQuestions: any[] = Array.isArray(data?.questions) ? data.questions : [];
    const answerKeys: any[] = Array.isArray(data?.answerKeys) ? data.answerKeys : [];
    let extractedFiguresCount = 0;

    let questions: RecreatedExamQuestion[] = rawQuestions.map((q, idx) => {
      const cleanQuestionText = String(q.question || '').replace(/\[\[IMAGE_ID:\s*[^\]]+\]\]/g, '').trim();
      const imageId = q.imageId ? String(q.imageId).trim() : '';
      const resolvedUrl = imageId && mediaDataUrlMap[imageId] ? mediaDataUrlMap[imageId] : undefined;
      if (resolvedUrl) extractedFiguresCount += 1;

      const caption = q.figureCaption ? String(q.figureCaption).trim() : undefined;
      return {
        ...q,
        id: q.id || `recreate_docx_${Date.now()}_${idx + 1}`,
        question: cleanQuestionText,
        subject: (data?.subject || defaultSubject) as SubjectType,
        ...(resolvedUrl
          ? {
              imageUrl: resolvedUrl,
              imageCaption: caption,
              diagramType: 'image',
              diagramData: { imageUrl: resolvedUrl, caption: caption || '' },
            }
          : {}),
      };
    });

    questions = mergeAnswerKeysIntoQuestions(questions, answerKeys);

    onProgress?.({ percent: 100, stageLabel: 'Hoàn tất tái tạo đề thi từ Word (.docx)!' });

    return {
      examTitle: data?.examTitle || primaryFile.name.replace(/\.docx$/i, ''),
      subject: data?.subject || String(defaultSubject),
      questions,
      sourcePages: [],
      extractionMethod: 'docx_xml',
      stats: {
        totalQuestions: questions.length,
        extractedFiguresCount,
        pageCount: 1,
      },
    };
  }

  // Case 2: Legacy Word .doc
  if (lowerName.endsWith('.doc')) {
    onProgress?.({ percent: 25, stageLabel: 'Đang đọc tệp Word 97-2003 (.doc)...' });
    const ab = await primaryFile.arrayBuffer();
    const { text } = extractTextFromDocBinary(ab);
    if (!text.trim()) {
      throw new Error('Tệp .doc quá cũ hoặc bị mã hóa. Khuyên dùng Save As sang .docx hoặc .pdf.');
    }

    onProgress?.({ percent: 55, stageLabel: 'AI đang phân tích và tái tạo nội dung đề từ file .doc...' });
    const res = await fetch('/api/ai/recreate-exam', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-gemini-api-key': apiKey } : {}),
      },
      body: JSON.stringify({
        mode: 'docx_structured',
        fileName: primaryFile.name,
        subject: defaultSubject,
        structuredText: text,
        mediaImages: [],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Không thể tái tạo đề từ file .doc');
    }

    const questions: RecreatedExamQuestion[] = mergeAnswerKeysIntoQuestions(
      (data?.questions || []).map((q: any, idx: number) => ({
        ...q,
        id: q.id || `recreate_doc_${Date.now()}_${idx + 1}`,
        subject: (data?.subject || defaultSubject) as SubjectType,
      })),
      data?.answerKeys || []
    );

    onProgress?.({ percent: 100, stageLabel: 'Hoàn tất tái tạo đề!' });
    return {
      examTitle: data?.examTitle || primaryFile.name.replace(/\.doc$/i, ''),
      subject: data?.subject || String(defaultSubject),
      questions,
      sourcePages: [],
      extractionMethod: 'doc_binary',
      stats: {
        totalQuestions: questions.length,
        extractedFiguresCount: 0,
        pageCount: 1,
      },
    };
  }

  // Case 3: PDF or Exam Image(s)
  const isPdf = lowerName.endsWith('.pdf') || primaryFile.type === 'application/pdf';
  let sourcePages: SourcePageCanvasData[] = [];

  if (isPdf) {
    const ab = await primaryFile.arrayBuffer();
    sourcePages = await renderPdfToSourcePages(ab, onProgress);
  } else {
    onProgress?.({ percent: 20, stageLabel: `Đang chuẩn bị ${files.length} ảnh đề thi...` });
    sourcePages = await renderImageFilesToSourcePages(files);
  }

  if (sourcePages.length === 0) {
    throw new Error('Không đọc được trang nào từ tài liệu tải lên.');
  }

  const pageMap = new Map<number, SourcePageCanvasData>();
  sourcePages.forEach((p) => pageMap.set(p.pageIndex, p));

  // Batch pages (2 pages per batch keeps response complete, fast, and avoids token truncation)
  const batchSize = 2;
  const allRawQuestions: any[] = [];
  const allAnswerKeys: any[] = [];
  let detectedExamTitle = '';
  let detectedSubject = String(defaultSubject);

  for (let start = 0; start < sourcePages.length; start += batchSize) {
    const batch = sourcePages.slice(start, start + batchSize);
    const batchProgress = 30 + Math.round(((start + batch.length) / sourcePages.length) * 52);
    onProgress?.({
      percent: batchProgress,
      stageLabel: `AI Vision đang đọc & định vị hình minh họa (${batch.map((b) => b.label).join(', ')})...`,
    });

    const res = await fetch('/api/ai/recreate-exam', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-gemini-api-key': apiKey } : {}),
      },
      body: JSON.stringify({
        mode: 'vision_pages',
        fileName: primaryFile.name,
        subject: defaultSubject,
        pages: batch.map((p) => ({
          pageIndex: p.pageIndex,
          mimeType: 'image/jpeg',
          base64: p.dataUrl.split(',')[1] || '',
          extractedText: p.extractedText || '',
        })),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || `Lỗi khi phân tích ${batch.map((b) => b.label).join(', ')}`);
    }

    if (!detectedExamTitle && data?.examTitle) detectedExamTitle = data.examTitle;
    if (data?.subject) detectedSubject = data.subject;
    if (Array.isArray(data?.questions)) allRawQuestions.push(...data.questions);
    if (Array.isArray(data?.answerKeys)) allAnswerKeys.push(...data.answerKeys);
  }

  onProgress?.({
    percent: 88,
    stageLabel: 'Đang cắt nét cao các hình ảnh minh họa từ trang đề gốc...',
  });

  let extractedFiguresCount = 0;
  const croppedQuestions: RecreatedExamQuestion[] = [];

  for (let i = 0; i < allRawQuestions.length; i++) {
    const q = allRawQuestions[i];
    let croppedUrl: string | null = null;
    const figPageIdx =
      typeof q.figurePageIndex === 'number' && pageMap.has(q.figurePageIndex)
        ? q.figurePageIndex
        : sourcePages[0].pageIndex;

    if (q.hasFigure && Array.isArray(q.figureBox) && q.figureBox.length === 4) {
      const pageObj = pageMap.get(figPageIdx);
      if (pageObj) {
        croppedUrl = await cropFigureFromPageDataUrl(pageObj.dataUrl, q.figureBox as [number, number, number, number]);
      }
    }

    if (croppedUrl) extractedFiguresCount += 1;
    const caption = q.figureCaption ? String(q.figureCaption).trim() : undefined;

    croppedQuestions.push({
      ...q,
      id: q.id || `recreate_vis_${Date.now()}_${i + 1}`,
      subject: (detectedSubject || defaultSubject) as SubjectType,
      sourcePageIndex: figPageIdx,
      ...(croppedUrl
        ? {
            imageUrl: croppedUrl,
            imageCaption: caption,
            diagramType: 'image',
            diagramData: { imageUrl: croppedUrl, caption: caption || '' },
          }
        : {}),
    });
  }

  const finalQuestions = mergeAnswerKeysIntoQuestions(croppedQuestions, allAnswerKeys);

  onProgress?.({
    percent: 100,
    stageLabel: `Hoàn tất! Tái tạo ${finalQuestions.length} câu hỏi & ${extractedFiguresCount} hình minh họa.`,
  });

  return {
    examTitle: detectedExamTitle || primaryFile.name.replace(/\.[^/.]+$/, ''),
    subject: detectedSubject || String(defaultSubject),
    questions: finalQuestions,
    sourcePages,
    extractionMethod: isPdf ? 'pdf_vision_hybrid' : 'image_vision',
    stats: {
      totalQuestions: finalQuestions.length,
      extractedFiguresCount,
      pageCount: sourcePages.length,
    },
  };
}
