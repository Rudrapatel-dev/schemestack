import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface ExtractedDocumentText {
  text: string;
  pageCount: number | null;
}

const MAX_PDF_PAGES = 25;

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(?:p|div|li|tr|h[1-6]|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Extracts text from uploaded .pdf, .txt, .md, .csv, .json, or .html files
 * entirely inside the user's browser — nothing is uploaded to any server.
 */
export async function extractTextFromFile(file: File): Promise<ExtractedDocumentText> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;
    const pagesToRead = Math.min(totalPages, MAX_PDF_PAGES);
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pagesToRead; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings: string[] = [];
      let lastY: number | null = null;

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          strings.push('\n');
        }
        strings.push(item.str);
        if (item.hasEOL) strings.push('\n');
        lastY = y;
      }

      pageTexts.push(strings.join(' ').replace(/[ ]+\n/g, '\n'));
    }

    const combined = pageTexts.join('\n\n').trim();
    if (!combined) {
      throw new Error(
        'This PDF looks like a scanned image with no selectable text. Try pasting the text in the Rule Check tab or uploading a text-based PDF.',
      );
    }

    return { text: combined, pageCount: totalPages };
  }

  const raw = await file.text();
  if (lower.endsWith('.html') || lower.endsWith('.htm') || file.type === 'text/html') {
    return { text: stripHtmlToText(raw), pageCount: null };
  }

  return { text: raw, pageCount: null };
}
