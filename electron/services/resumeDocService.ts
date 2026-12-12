import fs from 'node:fs'
import path from 'node:path'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from 'docx'
import type { ExportResumeRequest, PickedDocumentResult } from '../../shared/resumeTypes'

function countWords(text: string): number {
  const cleaned = text.trim()
  if (!cleaned) return 0
  return cleaned.split(/\s+/).length
}

export async function extractTextFromFile(filePath: string): Promise<PickedDocumentResult> {
  const stats = await fs.promises.stat(filePath)
  const fileName = path.basename(filePath)
  const ext = path.extname(filePath).toLowerCase().replace('.', '')
  let text = ''

  if (ext === 'pdf') {
    const buf = await fs.promises.readFile(filePath)
    const pdfParseMod: any = await import('pdf-parse')
    const PDFParseCtor = pdfParseMod.PDFParse || pdfParseMod.default?.PDFParse
    if (typeof PDFParseCtor === 'function') {
      const parser = new PDFParseCtor({ data: buf })
      const res = await parser.getText()
      text = String(res?.text || '').trim()
      await parser.destroy?.().catch?.(() => {})
    } else if (typeof pdfParseMod.default === 'function') {
      const res = await pdfParseMod.default(buf)
      text = String(res?.text || '').trim()
    } else if (typeof pdfParseMod === 'function') {
      const res = await pdfParseMod(buf)
      text = String(res?.text || '').trim()
    }
  } else if (ext === 'docx') {
    const mammothMod: any = await import('mammoth')
    const mammoth = mammothMod.default || mammothMod
    const res = await mammoth.extractRawText({ path: filePath })
    text = String(res?.value || '').trim()
  } else {
    text = (await fs.promises.readFile(filePath, 'utf-8')).trim()
  }

  return {
    fileName,
    filePath,
    ext,
    sizeBytes: stats.size,
    text,
    wordCount: countWords(text),
  }
}

function parseInlineRuns(line: string): TextRun[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((part) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return new TextRun({
        text: part.slice(2, -2),
        bold: true,
        font: 'Calibri',
        size: 21,
      })
    }
    return new TextRun({
      text: part,
      font: 'Calibri',
      size: 21,
    })
  })
}

export async function buildResumeDocxBuffer(req: ExportResumeRequest): Promise<Buffer> {
  const children: Paragraph[] = []

  // Candidate Header
  children.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: req.candidateName || 'Hylifen',
          bold: true,
          font: 'Calibri',
          size: 36,
          color: '0F172A',
        }),
      ],
    })
  )

  if (req.candidateContact) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 180 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 6 },
        },
        children: [
          new TextRun({
            text: req.candidateContact,
            font: 'Calibri',
            size: 19,
            color: '475569',
          }),
        ],
      })
    )
  }

  for (const sec of req.sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 3 },
        },
        children: [
          new TextRun({
            text: sec.title.toUpperCase(),
            bold: true,
            font: 'Calibri',
            size: 23,
            color: '1E3A8A',
          }),
        ],
      })
    )

    const lines = (sec.body || '').replace(/\r\n?/g, '\n').split('\n')
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line) continue

      if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 50 },
            children: parseInlineRuns(line.slice(2).trim()),
          })
        )
      } else {
        children.push(
          new Paragraph({
            spacing: { after: 70 },
            children: parseInlineRuns(line),
          })
        )
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 864, bottom: 864, left: 864, right: 864 },
          },
        },
        children,
      },
    ],
  })

  return Buffer.from(await Packer.toBuffer(doc))
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderMarkdownishToHtml(body: string): string {
  const lines = (body || '').replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let inList = false

  const formatInline = (text: string) =>
    escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      continue
    }
    if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${formatInline(line.slice(2).trim())}</li>`)
    } else {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      out.push(`<p>${formatInline(line)}</p>`)
    }
  }
  if (inList) out.push('</ul>')
  return out.join('\n')
}

export function buildResumeHtml(req: ExportResumeRequest): string {
  const sectionsHtml = req.sections
    .map(
      (sec) => `
      <section class="res-sec">
        <h2>${escapeHtml(sec.title)}</h2>
        ${renderMarkdownishToHtml(sec.body)}
      </section>`
    )
    .join('\n')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(req.candidateName)} — ${escapeHtml(req.jobTitle)} (${escapeHtml(req.company)})</title>
  <style>
    body { font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
    .page { max-width: 820px; margin: 0 auto; background: #fff; padding: 40px 48px; border: 1px solid #e2e8f0; border-radius: 8px; }
    header { border-bottom: 2px solid #cbd5e1; padding-bottom: 12px; margin-bottom: 18px; }
    h1 { margin: 0 0 6px; font-size: 26px; letter-spacing: -0.02em; }
    .contact { color: #475569; font-size: 13px; }
    .res-sec { margin-bottom: 18px; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #1e3a8a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin: 0 0 8px; }
    p { margin: 0 0 8px; line-height: 1.5; font-size: 13.5px; }
    ul { margin: 4px 0 10px 20px; padding: 0; }
    li { margin-bottom: 4px; line-height: 1.48; font-size: 13.5px; }
    @media print {
      body { background: #fff; padding: 0; }
      .page { border: none; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <article class="page">
    <header>
      <h1>${escapeHtml(req.candidateName || 'Hylifen')}</h1>
      <div class="contact">${escapeHtml(req.candidateContact || '')}</div>
    </header>
    ${sectionsHtml}
  </article>
</body>
</html>`
}

export async function writeExportedResume(req: ExportResumeRequest, targetPath: string): Promise<string> {
  const dir = path.dirname(targetPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  if (req.format === 'docx') {
    const buffer = await buildResumeDocxBuffer(req)
    await fs.promises.writeFile(targetPath, buffer)
  } else {
    const html = buildResumeHtml(req)
    await fs.promises.writeFile(targetPath, html, 'utf-8')
  }
  return targetPath
}
