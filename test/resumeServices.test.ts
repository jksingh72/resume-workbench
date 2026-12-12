import { describe, test, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ResumeDbService } from '../electron/services/resumeDbService.ts'
import {
  buildResumeDocxBuffer,
  buildResumeHtml,
  extractTextFromFile,
  writeExportedResume,
} from '../electron/services/resumeDocService.ts'
import { parseStructuredJsonFromAi, runHybridAi } from '../electron/services/resumeAiService.ts'
import { createInitialResumeWorkbenchData } from '../shared/resumeSeed.ts'

describe('Native Resume Workbench Services Test Suite', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-wb-test-'))

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  test('ResumeDbService initializes Hylifen seed and persists flexible custom sections in local JSON fallback', async () => {
    const dbFile = path.join(tmpDir, 'workbench-data.json')
    const svc = new ResumeDbService(dbFile)

    const initial = await svc.loadAll()
    assert.equal(initial.status.backend, 'local-json')
    assert.equal(initial.data.masterDataset.candidate.name, 'Hylifen')
    assert.ok(initial.data.jobs.length >= 2)

    const updated = {
      ...initial.data,
      masterDataset: {
        ...initial.data.masterDataset,
        collections: [
          ...initial.data.masterDataset.collections,
          {
            id: 'col-patents',
            key: 'patents',
            title: 'Patents & Awards',
            items: [{ id: 'pat-1', title: 'Distributed AI Routing Patent', period: '2025', bullets: ['Granted US Patent'] }],
          },
        ],
      },
    }

    const saved = await svc.saveAll(updated)
    assert.equal(saved.status.backend, 'local-json')

    const reloaded = await new ResumeDbService(dbFile).loadAll()
    const customSec = reloaded.data.masterDataset.collections.find((c) => c.key === 'patents')
    assert.ok(customSec, 'Custom NoSQL section must persist across reload')
    assert.equal(customSec.items[0].title, 'Distributed AI Routing Patent')
    await svc.close()
  })

  test('ResumeDbService testMongoConnection fails fast on empty URI', async () => {
    const svc = new ResumeDbService(path.join(tmpDir, 'empty-uri.json'))
    const res = await svc.testMongoConnection('', 'resume_workbench')
    assert.equal(res.success, false)
    assert.match(res.message, /empty/i)
    await svc.close()
  })

  test('ResumeDocService extracts markdown/text and generates valid DOCX (PK ZIP) and HTML exports', async () => {
    const mdFile = path.join(tmpDir, 'sample-resume.md')
    fs.writeFileSync(mdFile, '# Hylifen\nPrincipal Enterprise Architect\n- Led cloud FinOps saving $1.8M\n', 'utf-8')

    const parsed = await extractTextFromFile(mdFile)
    assert.equal(parsed.fileName, 'sample-resume.md')
    assert.equal(parsed.ext, 'md')
    assert.ok(parsed.wordCount >= 8)
    assert.match(parsed.text, /Hylifen/)

    const exportReq = {
      format: 'docx' as const,
      defaultFileName: 'Hylifen_Meridian_V1.docx',
      candidateName: 'Hylifen',
      candidateContact: 'hylifen@example.com · New York, NY',
      jobTitle: 'Head of Enterprise AI',
      company: 'Meridian Advisory',
      sections: [
        { id: 's1', title: 'Summary', body: 'Enterprise architect specializing in **AI Platforms**.' },
        { id: 's2', title: 'Experience', body: '- Led 14 squads\n- Saved **$1.8M** annually' },
      ],
    }

    const docxBuf = await buildResumeDocxBuffer(exportReq)
    assert.ok(docxBuf.length > 500, 'DOCX buffer should be non-empty')
    // Valid ZIP/OOXML header: "PK\x03\x04"
    assert.equal(docxBuf[0], 0x50)
    assert.equal(docxBuf[1], 0x4b)

    const outDocx = path.join(tmpDir, 'exported.docx')
    await writeExportedResume(exportReq, outDocx)
    assert.ok(fs.existsSync(outDocx))

    const html = buildResumeHtml({ ...exportReq, format: 'html' })
    assert.match(html, /<h1>Hylifen<\/h1>/)
    assert.match(html, /<strong>AI Platforms<\/strong>/)
    assert.match(html, /<li>Led 14 squads<\/li>/)
  })

  test('ResumeAiService parses raw JSON, fenced markdown JSON, and routes Hybrid AI correctly', async () => {
    assert.deepEqual(parseStructuredJsonFromAi('{"score": 92}'), { score: 92 })
    assert.deepEqual(
      parseStructuredJsonFromAi('Here is the analysis:\n```json\n{"score": 88, "recommendation": "Strong Fit"}\n```'),
      { score: 88, recommendation: 'Strong Fit' }
    )
    assert.equal(parseStructuredJsonFromAi('not json at all'), null)

    const seed = createInitialResumeWorkbenchData()
    let sentPrompt = ''

    // Hybrid mode without API key falls back cleanly to ChatView
    const chatRes = await runHybridAi(
      { ...seed.config, aiMode: 'hybrid', aiApiKey: '' },
      { task: 'fitment', systemPrompt: 'Evaluate fit.', userPrompt: 'Candidate vs JD' },
      async (prompt) => {
        sentPrompt = prompt
        return { success: true }
      }
    )
    assert.equal(chatRes.success, true)
    assert.equal(chatRes.mode, 'chatview')
    assert.equal(chatRes.promptSent, true)
    assert.match(sentPrompt, /Evaluate fit\./)

    // Hybrid mode WITH API key routes to Direct LLM API
    const mockFetch: any = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: '```json\n{"score": 95, "recommendation": "Strong Fit"}\n```' } }],
      }),
    })
    const apiRes = await runHybridAi(
      { ...seed.config, aiMode: 'hybrid', aiProvider: 'openai', aiApiKey: 'sk-test-123' },
      { task: 'fitment', systemPrompt: 'Evaluate fit.', userPrompt: 'Candidate vs JD' },
      async () => ({ success: false }),
      mockFetch
    )
    assert.equal(apiRes.success, true)
    assert.equal(apiRes.mode, 'api')
    assert.deepEqual(apiRes.parsedJson, { score: 95, recommendation: 'Strong Fit' })
  })
})
