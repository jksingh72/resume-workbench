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
import {
  copyFileToStorageFolder,
  deleteInstructionFromFolder,
  loadInstructionsFromFolder,
  parseInstructionMarkdown,
  sanitizeInstructionFileName,
  saveInstructionToFolder,
  syncInstructionsToFolder,
} from '../electron/services/resumeInstructionStore.ts'
import {
  buildDefaultStorageSubfolders,
  listSubdirectories,
} from '../electron/services/resumeFolderService.ts'
import { createInitialResumeWorkbenchData } from '../shared/resumeSeed.ts'

describe('Native Resume Workbench Services Test Suite', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-wb-test-'))

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  test('ResumeDbService (NeDB) initializes Hylifen seed, persists flexible NoSQL sections, checks health, compacts, and backs up', async () => {
    const userDataDir = path.join(tmpDir, 'nedb-userdata')
    const svc = new ResumeDbService(path.join(userDataDir, 'resume-workbench-data.json'))

    const initial = await svc.loadAll()
    assert.equal(initial.status.backend, 'nedb')
    assert.equal(initial.status.connected, true)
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
    assert.equal(saved.status.backend, 'nedb')
    assert.equal(saved.status.connected, true)

    // Reload from a brand-new ResumeDbService instance reading the .db files on disk
    const reloaded = await new ResumeDbService(path.join(userDataDir, 'resume-workbench-data.json')).loadAll()
    const customSec = reloaded.data.masterDataset.collections.find((c) => c.key === 'patents')
    assert.ok(customSec, 'Custom NoSQL section must persist in NeDB across restarts')
    assert.equal(customSec.items[0].title, 'Distributed AI Routing Patent')

    // Health check, compact, and backup
    const health = await svc.checkHealth()
    assert.equal(health.success, true)
    assert.equal(health.backend, 'nedb')
    assert.equal(health.collections.length, 6)
    assert.ok(health.totalSizeBytes > 0)

    const compactRes = await svc.compactAll()
    assert.equal(compactRes.success, true)

    const backupRes = await svc.backupNow()
    assert.equal(backupRes.success, true)
    assert.ok(backupRes.backupPath && fs.existsSync(path.join(backupRes.backupPath, 'master_experience.db')))

    await svc.close()
  })

  test('ResumeDbService (NeDB) auto-migrates legacy JSON file and switches to custom dbFolder cleanly', async () => {
    const legacyDir = path.join(tmpDir, 'legacy-migrate')
    fs.mkdirSync(legacyDir, { recursive: true })
    const legacyFile = path.join(legacyDir, 'resume-workbench-data.json')
    const seed = createInitialResumeWorkbenchData()
    seed.masterDataset.label = 'Migrated Legacy Hylifen Dataset'
    fs.writeFileSync(legacyFile, JSON.stringify(seed, null, 2), 'utf-8')

    const svc = new ResumeDbService(legacyFile)
    const loaded = await svc.loadAll()
    assert.equal(loaded.data.masterDataset.label, 'Migrated Legacy Hylifen Dataset')

    // Switch to custom dbFolder via config
    const customDbDir = path.join(tmpDir, 'custom-nedb-location')
    const switched = await svc.saveAll({
      ...loaded.data,
      config: { ...loaded.data.config, dbFolder: customDbDir },
    })
    assert.equal(switched.status.dbFolder, path.resolve(customDbDir))
    assert.ok(fs.existsSync(path.join(customDbDir, 'master_experience.db')))

    // Fresh service instance automatically follows pointer file to customDbDir
    const freshSvc = new ResumeDbService(legacyFile)
    const freshLoaded = await freshSvc.loadAll()
    assert.equal(freshLoaded.status.dbFolder, path.resolve(customDbDir))
    assert.equal(freshLoaded.data.masterDataset.label, 'Migrated Legacy Hylifen Dataset')

    // Save Word template + clean config.db fields and inspect NeDB files on disk
    await freshSvc.saveAll({
      ...freshLoaded.data,
      config: {
        ...freshLoaded.data.config,
        dbFolder: customDbDir,
        baseFolder: '/home/jksingh/resumes',
        instructionsFolder: '/home/jksingh/resumes/prompt',
        sourcesFolder: '/home/jksingh/resumes/sourcedocuments',
        templatesFolder: '/home/jksingh/resumes/resumetemplates',
        jobsFolder: '/home/jksingh/resumes/jobs',
        exportFolder: '/home/jksingh/resumes/resumes',
      },
      templates: [
        {
          id: 'tpl-word-1',
          logicalName: 'Executive Architecture Resume',
          fileName: 'Exec_Arch.docx',
          fullPath: '/home/jksingh/resumes/resumetemplates/Exec_Arch.docx',
          active: true,
          format: 'docx',
          updatedAt: '2026-12-14 14:00',
        },
      ],
    })
    await freshSvc.compactAll()

    const configRaw = fs.readFileSync(path.join(customDbDir, 'config.db'), 'utf-8').trim()
    const configDoc = JSON.parse(configRaw.split('\n').pop()!)
    assert.equal(configDoc.baseFolder, '/home/jksingh/resumes')
    assert.equal(configDoc.instructionsFolder, '/home/jksingh/resumes/prompt')
    assert.equal(configDoc.templatesFolder, '/home/jksingh/resumes/resumetemplates')
    assert.equal(configDoc.jobsFolder, '/home/jksingh/resumes/jobs')
    assert.equal('aiApiKey' in configDoc, false, 'config.db should not store obsolete AI keys')
    assert.ok(fs.existsSync(path.join(customDbDir, 'jobs.db')), 'jobs.db must exist in NeDB folder')

    const tplRaw = fs.readFileSync(path.join(customDbDir, 'templates.db'), 'utf-8').trim()
    const tplDoc = JSON.parse(tplRaw.split('\n').pop()!)
    assert.equal(tplDoc.logicalName, 'Executive Architecture Resume')
    assert.equal(tplDoc.fileName, 'Exec_Arch.docx')
    assert.equal(tplDoc.fullPath, '/home/jksingh/resumes/resumetemplates/Exec_Arch.docx')
    assert.equal(tplDoc.active, true)
    assert.equal(tplDoc.format, 'docx')

    await svc.close()
  })

  test('ResumeInstructionStore saves, reloads, renames, and deletes named .md prompt files safely', () => {
    assert.equal(sanitizeInstructionFileName('Master Compilation v3!'), 'Master_Compilation_v3.md')
    assert.equal(sanitizeInstructionFileName('../evil/../../prompt'), 'evil_prompt.md')

    const promptsDir = path.join(tmpDir, 'prompts-store')
    const saved = saveInstructionToFolder(promptsDir, {
      id: 'inst-1',
      name: 'Executive Summary Prompt',
      category: 'Resume Generation',
      version: 2,
      active: true,
      description: 'Drafts crisp executive summaries',
      promptText: 'Write a 3-sentence executive summary grounded in verified metrics.',
      updatedAt: '2026-12-14 09:50',
    })

    assert.equal(saved.fileName, 'Executive_Summary_Prompt.md')
    assert.ok(fs.existsSync(saved.filePath!))

    // Drop an external plain markdown prompt with no frontmatter
    const externalPath = path.join(promptsDir, 'Custom_External_Prompt.md')
    fs.writeFileSync(externalPath, 'Plain prompt text written in VS Code.', 'utf-8')
    const parsedExternal = parseInstructionMarkdown('Plain prompt text written in VS Code.', externalPath)
    assert.equal(parsedExternal.name, 'Custom External Prompt')
    assert.equal(parsedExternal.promptText, 'Plain prompt text written in VS Code.')

    const loaded = loadInstructionsFromFolder(promptsDir)
    assert.equal(loaded.length, 2)
    const execLoaded = loaded.find((i) => i.id === 'inst-1')
    assert.ok(execLoaded)
    assert.equal(execLoaded.category, 'Resume Generation')
    assert.equal(execLoaded.version, 2)

    // Rename instruction and verify old file is removed
    const renamed = saveInstructionToFolder(
      promptsDir,
      { ...saved, name: 'Executive Summary v2' },
      saved.fileName
    )
    assert.equal(renamed.fileName, 'Executive_Summary_v2.md')
    assert.equal(fs.existsSync(path.join(promptsDir, 'Executive_Summary_Prompt.md')), false)
    assert.equal(fs.existsSync(renamed.filePath!), true)

    // Sync multiple instructions and test delete
    const synced = syncInstructionsToFolder(promptsDir, [renamed])
    assert.equal(synced.length, 1)
    assert.equal(deleteInstructionFromFolder(promptsDir, renamed.fileName!), true)
    assert.equal(fs.existsSync(renamed.filePath!), false)

    // Copy file helper
    const srcFile = path.join(tmpDir, 'template-src.md')
    fs.writeFileSync(srcFile, '# Template', 'utf-8')
    const copied = copyFileToStorageFolder(srcFile, path.join(tmpDir, 'templates-store'))
    assert.equal(copied.fileName, 'template-src.md')
    assert.ok(fs.existsSync(copied.filePath))
  })

  test('ResumeFolderService lists hidden dot-folders when showHidden=true and builds exact default storage subfolders', () => {
    const browseRoot = path.join(tmpDir, 'browse-test')
    fs.mkdirSync(path.join(browseRoot, 'visible-dir'), { recursive: true })
    fs.mkdirSync(path.join(browseRoot, '.hidden-dir', '.nested-hidden'), { recursive: true })
    fs.writeFileSync(path.join(browseRoot, 'ignore-file.txt'), 'not a dir', 'utf-8')

    const withHidden = listSubdirectories(browseRoot, true)
    assert.equal(withHidden.success, true)
    assert.equal(withHidden.directories.length, 2)
    assert.equal(withHidden.directories[0].name, 'visible-dir')
    assert.equal(withHidden.directories[0].isHidden, false)
    assert.equal(withHidden.directories[1].name, '.hidden-dir')
    assert.equal(withHidden.directories[1].isHidden, true)

    // Can navigate inside hidden folder to see nested hidden folders
    const insideHidden = listSubdirectories(path.join(browseRoot, '.hidden-dir'), true)
    assert.equal(insideHidden.success, true)
    assert.equal(insideHidden.directories.length, 1)
    assert.equal(insideHidden.directories[0].name, '.nested-hidden')

    // Filtering out hidden folders works when showHidden=false
    const withoutHidden = listSubdirectories(browseRoot, false)
    assert.equal(withoutHidden.directories.length, 1)
    assert.equal(withoutHidden.directories[0].name, 'visible-dir')

    // Default storage subfolders from root
    const defaults = buildDefaultStorageSubfolders('/home/jksingh/my-resumes/')
    assert.equal(defaults.instructionsFolder, '/home/jksingh/my-resumes/prompt')
    assert.equal(defaults.sourcesFolder, '/home/jksingh/my-resumes/sourcedocuments')
    assert.equal(defaults.templatesFolder, '/home/jksingh/my-resumes/resumetemplates')
    assert.equal(defaults.jobsFolder, '/home/jksingh/my-resumes/jobs')
    assert.equal(defaults.exportFolder, '/home/jksingh/my-resumes/resumes')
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
