declare const __SHARED__: boolean
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { type Draft, type Page, readReport } from './pdf.ts'

/** Opens a PDF inside the browser and reads its accounts. Nothing is sent anywhere. */
export async function readPdf(file: File, progress: (page: number, of: number) => void): Promise<Draft> {
  const lib = await import('pdfjs-dist/legacy/build/pdf.min.mjs')
  // The one-file preview has no second file to load a worker from, so there the reading runs on the page itself.
  if (__SHARED__) (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker ??= await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs')
  else lib.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  const task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), verbosity: 0 })
  try {
    let doc: PDFDocumentProxy
    try { doc = await task.promise } catch (e) { throw new Error((e as Error).name === 'PasswordException' ? `${file.name} is locked with a password. Save an unlocked copy and try again.` : `${file.name} could not be opened as a PDF.`) }
    const pages: Page[] = []; let letters = 0
    for (let n = 1; n <= doc.numPages; n++) {
      const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), t = await p.getTextContent(), bits: Page['bits'] = []
      for (const i of t.items) if ('str' in i && i.str.trim() && Math.abs(i.transform[1]) < 0.01) { const [x, y] = v.convertToViewportPoint(i.transform[4], i.transform[5]); bits.push({ s: i.str, x, r: x + i.width, y }); letters += i.str.length }
      pages.push({ n, w: v.width, h: v.height, bits }); p.cleanup(); progress(n, doc.numPages)
      if (n % 5 === 0) await new Promise((r) => setTimeout(r))
    }
    if (letters < doc.numPages * 40) throw new Error(`${file.name} is a scan, a set of pictures with no text to read. Use the template and type the figures in.`)
    const draft = readReport(pages); if (!draft) throw new Error(`No profit and loss statement was found in ${file.name}. The pages with the accounts may be scanned pictures, or laid out in an unusual way. Use the template and type the figures in.`)
    return draft
  } finally { void task.destroy() }
}
