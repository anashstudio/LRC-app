import { createWorker } from 'tesseract.js';

export interface ParsedOcrBookResult {
  title: string;
  author: string;
  publisher: string;
  category: string;
  isbn: string;
  publishYear: string;
  rawText: string;
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

async function preprocessForOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const targetMax = 1600;
      let { width, height } = img;
      const scale = Math.min(targetMax / Math.max(width, height), 2);
      if (scale !== 1 && width > 0 && height > 0) {
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Grayscale + gentle contrast boost for cleaner text separation
      const contrast = 1.25;
      const factor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));
      for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const enhanced = Math.min(255, Math.max(0, factor * (gray - 128) + 128));
        data[i] = enhanced;
        data[i + 1] = enhanced;
        data[i + 2] = enhanced;
      }
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = dataUrl;
  });
}

function suggestCategory(fullText: string): string {
  const t = fullText.toLowerCase();
  if (/(برنامه‌?نویسی|کامپیوتر|نرم‌?افزار|هوش مصنوعی|شبکه|داده|python|react|javascript|typescript|c#|sql|web|code)/.test(t)) {
    return 'فناوری اطلاعات';
  }
  if (/(مدیریت|رهبری|سازمان|استراتژی|بازاریابی|کسب و کار|management|business)/.test(t)) {
    return 'مدیریت';
  }
  if (/(اقتصاد|مالی|حسابداری|بانک|سرمایه|finance|economics|accounting)/.test(t)) {
    return 'مالی و اقتصاد';
  }
  if (/(روانشناسی|روان‌?شناسی|شخصیت|رفتار|psychology)/.test(t)) {
    return 'روانشناسی';
  }
  if (/(رمان|داستان|شعر|ادبیات|قصه|novel|poetry|literature)/.test(t)) {
    return 'ادبیات';
  }
  if (/(ریاضی|فیزیک|شیمی|زیست|علوم پایه|math|physics|chemistry)/.test(t)) {
    return 'علوم پایه';
  }
  if (/(مهندسی|معماری|مکانیک|برق|عمران|صنایع|engineering)/.test(t)) {
    return 'مهندسی';
  }
  if (/(تاریخ|فلسفه|جامعه|سیاست|history|philosophy)/.test(t)) {
    return 'تاریخ و علوم انسانی';
  }
  return 'عمومی';
}

export function parseBookMetadataFromOcrText(rawText: string): ParsedOcrBookResult {
  const cleanedLines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/[|_=~`^*]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 2 && /[\u0600-\u06FFa-zA-Z0-9]/.test(line));

  const normalizedFull = toLatinDigits(cleanedLines.join('\n'));

  // 1. Extract ISBN
  let isbn = '';
  const isbnMatch =
    normalizedFull.match(/(?:ISBN|شابک)\s*[:-]?\s*([0-9Xx\-\s]{10,20})/i) ||
    normalizedFull.match(/\b(97[89][-\s]?(?:\d[-\s]?){9}\d)\b/);
  if (isbnMatch?.[1]) {
    const compact = isbnMatch[1].replace(/\s+/g, '').replace(/[^0-9Xx-]/g, '');
    if (compact.replace(/-/g, '').length >= 10) {
      isbn = compact;
    }
  }

  // 2. Extract Publish Year
  let publishYear = '';
  const yearContextMatch = normalizedFull.match(/(?:چاپ|سال|نشر|edition|published)\s*[:-]?\s*(1[34]\d{2}|19\d{2}|20[0-3]\d)/i);
  if (yearContextMatch?.[1]) {
    publishYear = yearContextMatch[1];
  } else {
    const standaloneYear = normalizedFull.match(/\b(13[5-9]\d|140\d|19[89]\d|20[0-2]\d)\b/);
    if (standaloneYear?.[1]) {
      publishYear = standaloneYear[1];
    }
  }

  // 3. Extract Author & Publisher
  let author = '';
  let publisher = '';
  const usedLineIndices = new Set<number>();

  cleanedLines.forEach((line, idx) => {
    const authorPrefix = line.match(
      /^(?:نویسنده|تألیف|تالیف|مؤلف|مولف|اثر|نوشته|ترجمه|مترجم|گردآورنده|author|written by|by)\s*[:-]?\s*(.+)$/i
    );
    if (authorPrefix?.[1] && !author) {
      author = authorPrefix[1].trim();
      usedLineIndices.add(idx);
      return;
    }

    const pubMatch = line.match(
      /(?:انتشارات|نشر|مؤسسه فرهنگی|موسسه انتشاراتی|چاپ و نشر|publisher|press)\s*[:-]?\s*(.+)$/i
    );
    if (pubMatch && !publisher) {
      publisher = line
        .replace(/^(?:ناشر|publisher)\s*[:-]?\s*/i, '')
        .trim();
      usedLineIndices.add(idx);
      return;
    }

    const latinLine = toLatinDigits(line);
    if (/^(?:ISBN|شابک|قیمت|تومان|ریال|نوبت چاپ|تیراژ)/i.test(latinLine)) {
      usedLineIndices.add(idx);
    }
  });

  // 4. Determine Title from remaining meaningful lines
  const candidateTitleLines = cleanedLines.filter((line, idx) => {
    if (usedLineIndices.has(idx)) return false;
    const latin = toLatinDigits(line);
    if (/^\d[\d\s-]*$/.test(latin)) return false;
    if (isbn && latin.replace(/\s+/g, '').includes(isbn.replace(/-/g, ''))) return false;
    return line.length >= 3;
  });

  let title = '';
  if (candidateTitleLines.length > 0) {
    // Prefer the longest / clearest top lines (book covers put big title text near the top)
    const topSlice = candidateTitleLines.slice(0, 4);
    const bestFirst = topSlice.reduce((best, cur) => (cur.length > best.length ? cur : best), topSlice[0]);
    title = bestFirst;
  }

  const category = suggestCategory(cleanedLines.join(' '));

  return {
    title,
    author,
    publisher,
    category,
    isbn,
    publishYear,
    rawText: cleanedLines.join('\n'),
  };
}

export async function runLocalBookOcr(
  imageDataUrl: string,
  onProgress?: (statusText: string) => void
): Promise<ParsedOcrBookResult> {
  onProgress?.('در حال آماده‌سازی تصویر برای خواندن متن...');
  const processedUrl = await preprocessForOcr(imageDataUrl);

  const worker = await createWorker(['fas', 'eng'], 1, {
    logger: (msg) => {
      if (msg.status === 'loading language traineddata') {
        const pct = Math.round((msg.progress || 0) * 100);
        onProgress?.(`در حال بارگذاری بسته زبان فارسی و انگلیسی (${pct.toLocaleString('fa-IR')}٪)...`);
      } else if (msg.status === 'recognizing text') {
        const pct = Math.round((msg.progress || 0) * 100);
        onProgress?.(`در حال خواندن متن تصویر (${pct.toLocaleString('fa-IR')}٪)...`);
      }
    },
  });

  try {
    const result = await worker.recognize(processedUrl);
    const text = result.data?.text || '';
    return parseBookMetadataFromOcrText(text);
  } finally {
    await worker.terminate();
  }
}
