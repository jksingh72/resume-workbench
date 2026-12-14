import React, { useState } from 'react'
import {
  Upload,
  Plus,
  Trash2,
  Eye,
  Sparkles,
  Send,
  Download,
  Check,
  CheckCircle2,
  Pencil,
  Code2,
  ListTree,
  ExternalLink,
} from 'lucide-react'
import { useResumeWorkbench } from '../ResumeWorkbenchContext'
import type {
  MasterExperienceDataset,
  MasterSection,
  ResumeTemplate,
  SourceDocument,
} from '../../../../shared/resumeTypes'

export const DataSetupModule: React.FC = () => {
  const { data, storageStatus, updateData, notify } = useResumeWorkbench()

  const [sourcesOpen, setSourcesOpen] = useState<boolean>(true)
  const [compileOpen, setCompileOpen] = useState<boolean>(true)
  const [templatesOpen, setTemplatesOpen] = useState<boolean>(true)
  const [masterView, setMasterView] = useState<'structured' | 'json'>('structured')

  // Resume Template modal state (Word documents stored in templates.db)
  const [editingTpl, setEditingTpl] = useState<ResumeTemplate | null>(null)

  // Compile & Enrich controls
  const [parseMode, setParseMode] = useState<'enrich' | 'compile'>('enrich')
  const parseInstructions = data.instructions.filter(
    (i) => i.active && (i.category === 'Master Compilation' || i.category === 'Master Enrichment')
  )
  const [selectedInstId, setSelectedInstId] = useState<string>(parseInstructions[0]?.id || '')
  const [isRunningAi, setIsRunningAi] = useState<boolean>(false)
  const [showImportDrawer, setShowImportDrawer] = useState<boolean>(false)
  const [aiJsonDraft, setAiJsonDraft] = useState<string>('')

  // Modals
  const [inspectDoc, setInspectDoc] = useState<SourceDocument | null>(null)
  const [pasteDocOpen, setPasteDocOpen] = useState<boolean>(false)
  const [pasteTitle, setPasteTitle] = useState<string>('')
  const [pasteText, setPasteText] = useState<string>('')
  const [newSecOpen, setNewSecOpen] = useState<boolean>(false)
  const [newSecTitle, setNewSecTitle] = useState<string>('')
  const [newSecKey, setNewSecKey] = useState<string>('')

  // Conflict resolution drafts
  const [conflictNotes, setConflictNotes] = useState<Record<string, string>>({})

  // Direct JSON editor state
  const [jsonEditorText, setJsonEditorText] = useState<string>(() =>
    JSON.stringify(data.masterDataset, null, 2)
  )
  const [jsonEditorError, setJsonEditorError] = useState<string | null>(null)

  React.useEffect(() => {
    setJsonEditorText(JSON.stringify(data.masterDataset, null, 2))
  }, [data.masterDataset])

  const selectedSources = data.sources.filter((s) => s.active && s.selectedForParse)
  const openConflicts = data.masterDataset.conflicts.filter((c) => !c.resolved)
  const isFocusedOnMaster = !sourcesOpen && !compileOpen

  const toggleFocusMaster = () => {
    if (isFocusedOnMaster) {
      setSourcesOpen(true)
      setCompileOpen(true)
    } else {
      setSourcesOpen(false)
      setCompileOpen(false)
    }
  }

  // -------- Upload / Paste Source Documents --------
  const handleUploadFiles = async () => {
    if (!window.electron?.resume?.pickFiles) {
      setPasteDocOpen(true)
      return
    }
    const res = await window.electron.resume.pickFiles({
      multiple: true,
      title: 'Upload Source Resumes & Write-ups',
    })
    if (!res?.success || res.canceled || !res.files.length) return

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const added: SourceDocument[] = []
    for (let idx = 0; idx < res.files.length; idx++) {
      const f = res.files[idx]
      let storedPath = f.filePath
      if (data.config.sourcesFolder && window.electron?.resume?.copyFileToFolder) {
        const copyRes = await window.electron.resume.copyFileToFolder({
          sourcePath: f.filePath,
          targetFolder: data.config.sourcesFolder,
        })
        if (copyRes?.success && copyRes.filePath) storedPath = copyRes.filePath
      }
      added.push({
        id: `SRC-${String(data.sources.length + idx + 1).padStart(2, '0')}`,
        fileName: f.fileName,
        filePath: storedPath,
        docType: f.fileName.toLowerCase().includes('skill')
          ? 'Skills Inventory'
          : f.fileName.toLowerCase().includes('project') || f.fileName.toLowerCase().includes('portfolio')
            ? 'Project Portfolio'
            : 'Resume',
        version: 1,
        active: true,
        selectedForParse: true,
        wordCount: f.wordCount,
        uploadedAt: now,
        extractedText: f.text,
      })
    }

    updateData((prev) => ({ ...prev, sources: [...prev.sources, ...added] }))
    notify(`Uploaded & parsed ${added.length} source document(s).`)
  }

  // -------- Resume Templates Handlers (Word documents backed by templates.db) --------
  const pickWordTemplateFile = async (): Promise<{ fileName: string; fullPath: string; format: 'docx' | 'doc' } | null> => {
    if (!window.electron?.resume?.pickFiles) {
      notify('Word file picker requires the Electron desktop app.')
      return null
    }
    const res = await window.electron.resume.pickFiles({
      multiple: false,
      fileKind: 'word',
      defaultPath: data.config.templatesFolder || data.config.baseFolder || undefined,
      title: 'Select Word Resume Template (.docx / .doc)',
    })
    if (!res?.success || res.canceled || !res.files.length) return null
    const file = res.files[0]
    let fullPath = file.filePath
    let fileName = file.fileName
    if (data.config.templatesFolder && window.electron?.resume?.copyFileToFolder) {
      const copyRes = await window.electron.resume.copyFileToFolder({
        sourcePath: file.filePath,
        targetFolder: data.config.templatesFolder,
      })
      if (copyRes?.success && copyRes.filePath) {
        fullPath = copyRes.filePath
        fileName = copyRes.fileName || fileName
      }
    }
    const format: 'docx' | 'doc' = file.ext === 'doc' ? 'doc' : 'docx'
    return { fileName, fullPath, format }
  }

  const handleUploadTemplate = async () => {
    const picked = await pickWordTemplateFile()
    if (!picked) return
    const defaultLogical = picked.fileName.replace(/\.(docx|doc)$/i, '').replace(/[_-]+/g, ' ').trim()
    setEditingTpl({
      id: `tpl-${Date.now()}`,
      logicalName: defaultLogical || 'Word Resume Template',
      fileName: picked.fileName,
      fullPath: picked.fullPath,
      active: data.templates.length === 0,
      format: picked.format,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    })
  }

  const openTemplateEditor = (tpl?: ResumeTemplate) => {
    const base: ResumeTemplate = tpl || {
      id: `tpl-${Date.now()}`,
      logicalName: '',
      fileName: '',
      fullPath: '',
      active: data.templates.length === 0,
      format: 'docx',
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    }
    setEditingTpl({ ...base })
  }

  const saveTemplateEditor = () => {
    if (!editingTpl || !editingTpl.logicalName.trim()) {
      notify('Logical Name is required.')
      return
    }
    if (!editingTpl.fullPath.trim() && !editingTpl.fileName.trim()) {
      notify('Select a Word document (.docx / .doc) file.')
      return
    }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const fullPath = editingTpl.fullPath.trim()
    const fileName = editingTpl.fileName.trim() || fullPath.split(/[\\/]/).pop() || 'template.docx'
    const format: 'docx' | 'doc' = fileName.toLowerCase().endsWith('.doc') ? 'doc' : 'docx'

    updateData((prev) => {
      const exists = prev.templates.some((t) => t.id === editingTpl.id)
      const makeActive = editingTpl.active || prev.templates.length === 0
      const updated: ResumeTemplate = {
        id: editingTpl.id,
        logicalName: editingTpl.logicalName.trim(),
        fileName,
        fullPath,
        active: makeActive,
        format,
        updatedAt: now,
      }
      const nextList = exists
        ? prev.templates.map((t) => (t.id === updated.id ? updated : makeActive ? { ...t, active: false } : t))
        : [...prev.templates.map((t) => (makeActive ? { ...t, active: false } : t)), updated]
      return { ...prev, templates: nextList }
    })
    setEditingTpl(null)
    notify(`Saved Word template "${editingTpl.logicalName.trim()}" to templates.db.`)
  }

  const setActiveTemplate = (id: string) => {
    updateData((prev) => ({
      ...prev,
      templates: prev.templates.map((t) => ({ ...t, active: t.id === id })),
    }))
    notify('Updated active Word template in templates.db.')
  }

  const deleteTemplate = (id: string) => {
    updateData((prev) => {
      const next = prev.templates.filter((t) => t.id !== id)
      if (next.length && !next.some((t) => t.active)) {
        next[0] = { ...next[0], active: true }
      }
      return { ...prev, templates: next }
    })
    notify('Removed template from templates.db.')
  }

  const handleSavePastedSource = () => {
    if (!pasteTitle.trim() || !pasteText.trim()) {
      notify('Enter both a document title and text.')
      return
    }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const words = pasteText.trim().split(/\s+/).length
    const doc: SourceDocument = {
      id: `SRC-${String(data.sources.length + 1).padStart(2, '0')}`,
      fileName: pasteTitle.trim(),
      docType: 'Write-up',
      version: 1,
      active: true,
      selectedForParse: true,
      wordCount: words,
      uploadedAt: now,
      extractedText: pasteText.trim(),
    }
    updateData((prev) => ({ ...prev, sources: [...prev.sources, doc] }))
    setPasteDocOpen(false)
    setPasteTitle('')
    setPasteText('')
    notify(`Added "${doc.fileName}" (${words} words).`)
  }

  // -------- Hybrid AI Parse & Enrich --------
  const applyParsedMasterJson = (parsed: any, promptName: string) => {
    if (!parsed || typeof parsed !== 'object') {
      notify('Could not parse valid JSON object for Master Dataset.')
      return false
    }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    updateData((prev) => {
      const cur = prev.masterDataset
      const nextCollections: MasterSection[] = Array.isArray(parsed.collections)
        ? parsed.collections.map((c: any, idx: number) => ({
          id: c.id || `col-${Date.now()}-${idx}`,
          key: c.key || String(c.title || `section_${idx}`).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          title: c.title || `Section ${idx + 1}`,
          description: c.description || '',
          items: Array.isArray(c.items)
            ? c.items.map((it: any, i2: number) => ({
              id: it.id || `item-${Date.now()}-${idx}-${i2}`,
              title: it.title || it.role || it.name || 'Untitled Entry',
              subtitle: it.subtitle || it.company || '',
              period: it.period || it.dates || '',
              summary: it.summary || '',
              bullets: Array.isArray(it.bullets) ? it.bullets : [],
              tags: Array.isArray(it.tags) ? it.tags : [],
            }))
            : [],
        }))
        : cur.collections

      const merged: MasterExperienceDataset = {
        ...cur,
        candidate: parsed.candidate ? { ...cur.candidate, ...parsed.candidate } : cur.candidate,
        collections: parseMode === 'compile' ? nextCollections : [...nextCollections],
        conflicts: Array.isArray(parsed.conflicts) ? parsed.conflicts : cur.conflicts,
        lastParsedAt: now,
        lastPromptUsed: promptName,
      }
      return { ...prev, masterDataset: merged }
    })
    notify('Applied parsed JSON into Master Experience Dataset.')
    return true
  }

  const runParsePrompt = async (modeOverride?: 'api' | 'chatview') => {
    if (!selectedSources.length) {
      notify('Select at least one source document first.')
      return
    }
    const inst =
      data.instructions.find((i) => i.id === selectedInstId) ||
      parseInstructions[0] || {
        name: 'Default Parse Prompt',
        promptText:
          'Extract candidate profile, collections (experience, projects, skills, education), and conflicts as JSON.',
      }

    const docsBlock = selectedSources
      .map((s) => `--- ${s.id}: ${s.fileName} (${s.docType}) ---\n${s.extractedText}`)
      .join('\n\n')

    const userPrompt = [
      `Mode: ${parseMode === 'compile' ? 'Compile Fresh Master Dataset' : 'Enrich Existing Master Dataset'}`,
      parseMode === 'enrich'
        ? `\nExisting Master Dataset JSON:\n${JSON.stringify(data.masterDataset, null, 2)}`
        : '',
      `\nSelected Source Documents (${selectedSources.length}):\n${docsBlock}`,
    ].join('\n')

    if (!window.electron?.resume?.runAi) {
      notify('AI execution requires the Electron desktop app.')
      return
    }

    setIsRunningAi(true)
    try {
      const res = await window.electron.resume.runAi({
        task: parseMode,
        modeOverride,
        systemPrompt: inst.promptText,
        userPrompt,
      })

      if (!res.success) {
        notify(`AI Run failed: ${res.error || 'Unknown error'}`)
        return
      }

      if (res.mode === 'chatview') {
        setShowImportDrawer(true)
        notify('Prompt sent to ChatView! Once it responds, click "Pull Last ChatView Response" below.')
      } else if (res.parsedJson) {
        applyParsedMasterJson(res.parsedJson, inst.name)
      } else {
        setAiJsonDraft(res.rawText || '')
        setShowImportDrawer(true)
        notify('API responded with text; inspect or adjust JSON below to apply.')
      }
    } finally {
      setIsRunningAi(false)
    }
  }

  const handlePullFromChatView = async () => {
    if (!window.electron?.resume?.pullChatViewResponse) return
    const res = await window.electron.resume.pullChatViewResponse()
    if (!res?.success) {
      notify(res?.error || 'Could not pull response from ChatView.')
      return
    }
    setAiJsonDraft(res.parsedJson ? JSON.stringify(res.parsedJson, null, 2) : res.rawText || '')
    notify('Pulled latest ChatView response — review and click Apply.')
  }

  const handleApplyDrawerJson = () => {
    try {
      const cleaned = aiJsonDraft.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
      const parsed = JSON.parse(cleaned)
      const inst = data.instructions.find((i) => i.id === selectedInstId)
      if (applyParsedMasterJson(parsed, inst?.name || 'AI Response Import')) {
        setShowImportDrawer(false)
        setAiJsonDraft('')
      }
    } catch (err: any) {
      notify(`Invalid JSON: ${err?.message || 'Check syntax'}`)
    }
  }

  const handleAddCustomSection = () => {
    if (!newSecTitle.trim()) return
    const key = (newSecKey.trim() || newSecTitle.trim()).toLowerCase().replace(/[^a-z0-9]+/g, '_')
    const sec: MasterSection = {
      id: `col-${Date.now()}`,
      key,
      title: newSecTitle.trim(),
      items: [
        {
          id: `item-${Date.now()}`,
          title: 'New Entry',
          subtitle: '',
          period: '',
          bullets: ['Add verified highlight or metric here.'],
          tags: [],
        },
      ],
    }
    updateData((prev) => ({
      ...prev,
      masterDataset: {
        ...prev.masterDataset,
        collections: [...prev.masterDataset.collections, sec],
      },
    }))
    setNewSecOpen(false)
    setNewSecTitle('')
    setNewSecKey('')
    notify(`Added custom section "${sec.title}".`)
  }

  const handleSaveJsonDocument = () => {
    try {
      const parsed = JSON.parse(jsonEditorText)
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.collections)) {
        setJsonEditorError('Document must be a JSON object with a "collections" array.')
        return
      }
      setJsonEditorError(null)
      updateData((prev) => ({
        ...prev,
        masterDataset: { ...prev.masterDataset, ...parsed },
      }))
      notify('Saved NoSQL Master Dataset JSON document.')
    } catch (err: any) {
      setJsonEditorError(err?.message || 'Invalid JSON syntax')
    }
  }

  return (
    <>
      {/* Pipeline Stepper */}
      <div className="rw-stepper">
        <div className="rw-stepper-steps">
          <a href="#rw-sec-sources" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-blue">1</span>
            <span>Source Documents ({selectedSources.length} selected)</span>
          </a>
          <span className="rw-muted">→</span>
          <a href="#rw-sec-compile" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-violet">2</span>
            <span>Parse & Enrich</span>
          </a>
          <span className="rw-muted">→</span>
          <a href="#rw-sec-master" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-emerald">3</span>
            <span>Master Dataset ({data.masterDataset.collections.length} sections)</span>
          </a>
          <span className="rw-muted">→</span>
          <a href="#rw-sec-templates" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-amber">4</span>
            <span>Resume Templates ({data.templates.length})</span>
          </a>
        </div>
        <button type="button" className="rw-btn rw-btn-focus-toggle" onClick={toggleFocusMaster}>
          {isFocusedOnMaster ? 'Expand Sources & Parse Panels' : 'Focus Master Dataset (Collapse 1 & 2)'}
        </button>
      </div>

      {/* SECTION 1: Source Documents (Blue) */}
      <section id="rw-sec-sources" className="rw-section rw-zone-input">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-blue">1</span>
            <h2 className="rw-section-title">Source Documents</h2>
            <span className="rw-badge rw-badge-blue">
              {selectedSources.length} of {data.sources.filter((s) => s.active).length} active selected
            </span>
          </div>
          <div className="rw-section-actions">
            <button type="button" className="rw-btn rw-btn-action-col" onClick={handleUploadFiles}>
              <Upload size={13} />
              <span>+ Upload</span>
            </button>
            <button
              type="button"
              className="rw-btn rw-btn-toggle"
              onClick={() => setSourcesOpen((v) => !v)}
            >
              {sourcesOpen ? 'Collapse ▴' : 'Expand ▾'}
            </button>
          </div>
        </div>

        {!sourcesOpen ? (
          <div className="rw-section-summary">
            <div>
              <strong>Selected for prompt parsing:</strong>{' '}
              {selectedSources.map((s) => s.fileName).join(', ') || 'None selected'}
            </div>
            <button type="button" className="rw-btn" onClick={() => setSourcesOpen(true)}>
              Show Document Table
            </button>
          </div>
        ) : (
          <div className="rw-section-body">
            <div className="rw-between">
              <span className="rw-muted">
                Upload PDF, DOCX, Markdown, or text resumes & project write-ups. Select which documents feed into AI parsing.
              </span>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setPasteDocOpen(true)}>
                <Plus size={12} />
                <span>Paste Write-up</span>
              </button>
            </div>
            <table className="rw-table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}>Use</th>
                  <th>Document</th>
                  <th>Type</th>
                  <th>Words</th>
                  <th>Uploaded</th>
                  <th style={{ width: 130 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.sources.map((doc) => (
                  <tr key={doc.id} className={doc.selectedForParse ? 'is-selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        checked={doc.selectedForParse}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            sources: prev.sources.map((s) =>
                              s.id === doc.id ? { ...s, selectedForParse: e.target.checked } : s
                            ),
                          }))
                        }
                      />
                    </td>
                    <td>
                      <strong>{doc.fileName}</strong> <span className="rw-badge">v{doc.version}</span>
                    </td>
                    <td><span className="rw-badge rw-badge-blue">{doc.docType}</span></td>
                    <td className="rw-muted">{doc.wordCount}</td>
                    <td className="rw-muted">{doc.uploadedAt}</td>
                    <td>
                      <div className="rw-row">
                        <button type="button" className="rw-btn rw-btn-sm" onClick={() => setInspectDoc({ ...doc })}>
                          <Eye size={12} />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          className="rw-btn rw-btn-sm rw-btn-danger"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              sources: prev.sources.filter((s) => s.id !== doc.id),
                            }))
                          }
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 2: Compile & Enrich with Prompts (Violet) */}
      <section id="rw-sec-compile" className="rw-section rw-zone-ai">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-violet">2</span>
            <h2 className="rw-section-title">Compile & Enrich Dataset with Prompts</h2>
            <span className="rw-badge rw-badge-violet">Flexible NoSQL Extraction</span>
          </div>
          <div className="rw-section-actions">
            <button
              type="button"
              className="rw-btn rw-btn-toggle"
              onClick={() => setCompileOpen((v) => !v)}
            >
              {compileOpen ? 'Collapse ▴' : 'Expand ▾'}
            </button>
          </div>
        </div>

        {!compileOpen ? (
          <div className="rw-section-summary">
            <div>
              <strong>{parseMode === 'enrich' ? 'Enrich Existing Dataset' : 'Compile Fresh Dataset'}</strong> on{' '}
              <strong>{selectedSources.length} source(s)</strong>
            </div>
            <div className="rw-section-actions">
              <button type="button" className="rw-btn rw-btn-action-col" onClick={() => setCompileOpen(true)}>
                Configure
              </button>
              <button
                type="button"
                className="rw-btn rw-btn-primary rw-btn-toggle"
                disabled={isRunningAi}
                onClick={() => runParsePrompt()}
              >
                {isRunningAi ? 'Running…' : 'Run Prompt →'}
              </button>
            </div>
          </div>
        ) : (
          <div className="rw-section-body">
            <div className="rw-card">
              <div className="rw-grid-2">
                <div className="rw-field">
                  <label>Extraction Mode</label>
                  <select
                    className="rw-select"
                    value={parseMode}
                    onChange={(e) => setParseMode(e.target.value as any)}
                  >
                    <option value="enrich">Enrich Existing Master Dataset (merge new facts)</option>
                    <option value="compile">Compile Fresh Master Dataset from selected docs</option>
                  </select>
                </div>
                <div className="rw-field">
                  <label>Prompt Instruction</label>
                  <select
                    className="rw-select"
                    value={selectedInstId}
                    onChange={(e) => setSelectedInstId(e.target.value)}
                  >
                    {parseInstructions.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {inst.name} (v{inst.version})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rw-between" style={{ marginTop: 12 }}>
                <span className="rw-muted">
                  Hybrid mode: use your configured LLM API directly, or send the full prompt to ChatView on the right.
                </span>
                <div className="rw-row">
                  <button
                    type="button"
                    className="rw-btn"
                    onClick={() => setShowImportDrawer((s) => !s)}
                  >
                    <Download size={13} />
                    <span>{showImportDrawer ? 'Hide Import Drawer' : 'Import AI JSON'}</span>
                  </button>
                  <button
                    type="button"
                    className="rw-btn"
                    disabled={isRunningAi}
                    onClick={() => runParsePrompt('chatview')}
                  >
                    <Send size={13} />
                    <span>Send to ChatView</span>
                  </button>
                  <button
                    type="button"
                    className="rw-btn rw-btn-violet"
                    disabled={isRunningAi}
                    onClick={() => runParsePrompt()}
                  >
                    <Sparkles size={13} />
                    <span>{isRunningAi ? 'Running…' : 'Run Prompt →'}</span>
                  </button>
                </div>
              </div>

              {showImportDrawer && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--rw-border)' }}>
                  <div className="rw-between" style={{ marginBottom: 6 }}>
                    <strong>Import AI JSON Response into Master Dataset</strong>
                    <button type="button" className="rw-btn rw-btn-sm" onClick={handlePullFromChatView}>
                      Pull Last ChatView Response
                    </button>
                  </div>
                  <textarea
                    className="rw-textarea rw-mono"
                    style={{ minHeight: 130 }}
                    value={aiJsonDraft}
                    onChange={(e) => setAiJsonDraft(e.target.value)}
                    placeholder='Paste JSON response from ChatView or click "Pull Last ChatView Response"...'
                  />
                  <div className="rw-row" style={{ marginTop: 8, justifyContent: 'flex-end' }}>
                    <button type="button" className="rw-btn rw-btn-sm" onClick={() => setShowImportDrawer(false)}>
                      Cancel
                    </button>
                    <button type="button" className="rw-btn rw-btn-sm rw-btn-emerald" onClick={handleApplyDrawerJson}>
                      Apply JSON to Master Dataset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 3: Master Experience Dataset (Emerald + Amber Conflicts) */}
      <section id="rw-sec-master" className="rw-section rw-zone-output">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-emerald">3</span>
            <h2 className="rw-section-title">Master Experience Dataset</h2>
            <span className="rw-badge rw-badge-blue" title={storageStatus.dbFolder || ''}>
              NeDB · master_experience.db
            </span>
            <span
              className={`rw-badge ${data.masterDataset.readyForResumes ? 'rw-badge-emerald' : 'rw-badge-amber'}`}
            >
              {data.masterDataset.readyForResumes ? 'Ready for Resumes' : 'Needs Review'}
            </span>
          </div>
          <div className="rw-section-actions">
            <div className="rw-tabs">
              <button
                type="button"
                className={`rw-tab-btn ${masterView === 'structured' ? 'is-active' : ''}`}
                onClick={() => setMasterView('structured')}
              >
                <ListTree size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                Structured View
              </button>
              <button
                type="button"
                className={`rw-tab-btn ${masterView === 'json' ? 'is-active' : ''}`}
                onClick={() => setMasterView('json')}
              >
                <Code2 size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                NoSQL JSON
              </button>
            </div>
            <button type="button" className="rw-btn" onClick={() => setNewSecOpen(true)}>
              <Plus size={12} />
              <span>Add Custom Section</span>
            </button>
            <button
              type="button"
              className={`rw-btn ${data.masterDataset.readyForResumes ? 'rw-btn-emerald' : ''}`}
              onClick={() =>
                updateData((prev) => ({
                  ...prev,
                  masterDataset: {
                    ...prev.masterDataset,
                    readyForResumes: !prev.masterDataset.readyForResumes,
                  },
                }))
              }
            >
              <Check size={13} />
              <span>{data.masterDataset.readyForResumes ? 'Ready for Resumes' : 'Mark Ready'}</span>
            </button>
          </div>
        </div>

        <div className="rw-section-body">
          <div className="rw-muted">
            _id: <span className="rw-mono">{data.masterDataset._id}</span> · Last parsed: {data.masterDataset.lastParsedAt} · Prompt: {data.masterDataset.lastPromptUsed} · {data.masterDataset.collections.length} flexible schema section(s)
          </div>

          {/* Inline Fact-Check Findings (Amber) */}
          {openConflicts.length > 0 && (
            <div className="rw-card-amber">
              <div style={{ marginBottom: 8 }}>
                <strong>Inline Fact-Check Findings ({openConflicts.length} open)</strong>{' '}
                <span className="rw-muted">Resolve discrepancies right here without leaving the page</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {openConflicts.map((c) => (
                  <div key={c.id} className="rw-card">
                    <div className="rw-row" style={{ marginBottom: 4 }}>
                      <span className={`rw-badge ${c.severity === 'Blocking' ? 'rw-badge-red' : 'rw-badge-amber'}`}>
                        {c.severity}
                      </span>
                      <strong>{c.title}</strong>
                    </div>
                    <div className="rw-muted" style={{ marginBottom: 6 }}>{c.description}</div>
                    {(c.sourceA || c.sourceB) && (
                      <div className="rw-grid-2" style={{ marginBottom: 8 }}>
                        {c.sourceA && <div className="rw-card rw-muted">{c.sourceA}</div>}
                        {c.sourceB && <div className="rw-card rw-muted">{c.sourceB}</div>}
                      </div>
                    )}
                    <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                      <input
                        className="rw-input"
                        placeholder="Resolution note (e.g., Confirmed Mar 2024 per Project Portfolio)"
                        value={conflictNotes[c.id] || ''}
                        onChange={(e) => setConflictNotes((p) => ({ ...p, [c.id]: e.target.value }))}
                      />
                      <button
                        type="button"
                        className="rw-btn rw-btn-primary"
                        onClick={() => {
                          updateData((prev) => ({
                            ...prev,
                            masterDataset: {
                              ...prev.masterDataset,
                              conflicts: prev.masterDataset.conflicts.map((x) =>
                                x.id === c.id
                                  ? { ...x, resolved: true, resolutionNote: conflictNotes[c.id] || 'Resolved' }
                                  : x
                              ),
                            },
                          }))
                          notify(`Resolved finding "${c.title}".`)
                        }}
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {masterView === 'json' ? (
            <div className="rw-card">
              <div className="rw-between" style={{ marginBottom: 8 }}>
                <strong>Flexible NoSQL Document (Directly Editable JSON)</strong>
                <button type="button" className="rw-btn rw-btn-primary" onClick={handleSaveJsonDocument}>
                  Save JSON Document
                </button>
              </div>
              {jsonEditorError && (
                <div className="rw-badge rw-badge-red" style={{ marginBottom: 8 }}>{jsonEditorError}</div>
              )}
              <textarea
                className="rw-textarea rw-mono"
                style={{ minHeight: 380 }}
                value={jsonEditorText}
                onChange={(e) => setJsonEditorText(e.target.value)}
              />
            </div>
          ) : (
            <>
              {/* Candidate Profile Card */}
              <div className="rw-card">
                <div className="rw-grid-3">
                  <div className="rw-field">
                    <label>Candidate Name</label>
                    <input
                      className="rw-input"
                      value={data.masterDataset.candidate.name}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          masterDataset: {
                            ...prev.masterDataset,
                            candidate: { ...prev.masterDataset.candidate, name: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="rw-field">
                    <label>Email</label>
                    <input
                      className="rw-input"
                      value={data.masterDataset.candidate.email}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          masterDataset: {
                            ...prev.masterDataset,
                            candidate: { ...prev.masterDataset.candidate, email: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="rw-field">
                    <label>Location</label>
                    <input
                      className="rw-input"
                      value={data.masterDataset.candidate.location || ''}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          masterDataset: {
                            ...prev.masterDataset,
                            candidate: { ...prev.masterDataset.candidate, location: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="rw-field" style={{ marginTop: 8 }}>
                  <label>Executive Summary</label>
                  <textarea
                    className="rw-textarea"
                    style={{ minHeight: 62 }}
                    value={data.masterDataset.candidate.summary || ''}
                    onChange={(e) =>
                      updateData((prev) => ({
                        ...prev,
                        masterDataset: {
                          ...prev.masterDataset,
                          candidate: { ...prev.masterDataset.candidate, summary: e.target.value },
                        },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Flexible Schema Collections */}
              {data.masterDataset.collections.map((col) => (
                <div key={col.id} className="rw-card">
                  <div className="rw-between" style={{ marginBottom: 8 }}>
                    <div className="rw-row">
                      <strong>{col.title}</strong>
                      <span className="rw-badge rw-mono">{col.key}</span>
                      <span className="rw-muted">{col.items.length} item(s)</span>
                    </div>
                    <div className="rw-row">
                      <button
                        type="button"
                        className="rw-btn rw-btn-sm"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            masterDataset: {
                              ...prev.masterDataset,
                              collections: prev.masterDataset.collections.map((c) =>
                                c.id === col.id
                                  ? {
                                    ...c,
                                    items: [
                                      ...c.items,
                                      {
                                        id: `it-${Date.now()}`,
                                        title: 'New Entry',
                                        subtitle: '',
                                        period: '',
                                        bullets: [''],
                                        tags: [],
                                      },
                                    ],
                                  }
                                  : c
                              ),
                            },
                          }))
                        }
                      >
                        <Plus size={12} />
                        <span>Add Entry</span>
                      </button>
                      <button
                        type="button"
                        className="rw-btn rw-btn-sm rw-btn-danger"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            masterDataset: {
                              ...prev.masterDataset,
                              collections: prev.masterDataset.collections.filter((c) => c.id !== col.id),
                            },
                          }))
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {col.items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          padding: 10,
                          border: '1px solid var(--rw-border)',
                          borderRadius: 6,
                          background: 'var(--rw-bg)',
                        }}
                      >
                        <div className="rw-grid-3">
                          <input
                            className="rw-input"
                            placeholder="Title / Role"
                            value={item.title}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                masterDataset: {
                                  ...prev.masterDataset,
                                  collections: prev.masterDataset.collections.map((c) =>
                                    c.id === col.id
                                      ? {
                                        ...c,
                                        items: c.items.map((it) =>
                                          it.id === item.id ? { ...it, title: e.target.value } : it
                                        ),
                                      }
                                      : c
                                  ),
                                },
                              }))
                            }
                          />
                          <input
                            className="rw-input"
                            placeholder="Organization / Subtitle"
                            value={item.subtitle || ''}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                masterDataset: {
                                  ...prev.masterDataset,
                                  collections: prev.masterDataset.collections.map((c) =>
                                    c.id === col.id
                                      ? {
                                        ...c,
                                        items: c.items.map((it) =>
                                          it.id === item.id ? { ...it, subtitle: e.target.value } : it
                                        ),
                                      }
                                      : c
                                  ),
                                },
                              }))
                            }
                          />
                          <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                            <input
                              className="rw-input"
                              placeholder="Period (e.g., 2022–Present)"
                              value={item.period || ''}
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  masterDataset: {
                                    ...prev.masterDataset,
                                    collections: prev.masterDataset.collections.map((c) =>
                                      c.id === col.id
                                        ? {
                                          ...c,
                                          items: c.items.map((it) =>
                                            it.id === item.id ? { ...it, period: e.target.value } : it
                                          ),
                                        }
                                        : c
                                    ),
                                  },
                                }))
                              }
                            />
                            <button
                              type="button"
                              className="rw-btn rw-btn-sm rw-btn-danger"
                              onClick={() =>
                                updateData((prev) => ({
                                  ...prev,
                                  masterDataset: {
                                    ...prev.masterDataset,
                                    collections: prev.masterDataset.collections.map((c) =>
                                      c.id === col.id
                                        ? { ...c, items: c.items.filter((it) => it.id !== item.id) }
                                        : c
                                    ),
                                  },
                                }))
                              }
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                        <textarea
                          className="rw-textarea"
                          style={{ marginTop: 6, minHeight: 62 }}
                          placeholder="Bullets (one per line)"
                          value={(item.bullets || []).join('\n')}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              masterDataset: {
                                ...prev.masterDataset,
                                collections: prev.masterDataset.collections.map((c) =>
                                  c.id === col.id
                                    ? {
                                      ...c,
                                      items: c.items.map((it) =>
                                        it.id === item.id
                                          ? { ...it, bullets: e.target.value.split('\n') }
                                          : it
                                      ),
                                    }
                                    : c
                                ),
                              },
                            }))
                          }
                        />
                        {item.tags && item.tags.length > 0 && (
                          <div className="rw-row" style={{ marginTop: 6 }}>
                            {item.tags.map((tg, i) => (
                              <span key={i} className="rw-badge rw-badge-emerald">{tg}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </section>

      {/* SECTION 4: Resume Templates (Word Documents backed by templates.db) */}
      <section id="rw-sec-templates" className="rw-section rw-zone-track">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-amber">4</span>
            <h2 className="rw-section-title">Resume Templates (Word .docx)</h2>
            <span className="rw-badge rw-badge-blue">NeDB · templates.db</span>
            {data.templates.find((t) => t.active) && (
              <span className="rw-badge rw-badge-emerald">
                Active: {data.templates.find((t) => t.active)?.logicalName}
              </span>
            )}
          </div>
          <div className="rw-section-actions">
            {data.config.templatesFolder && (
              <button
                type="button"
                className="rw-btn"
                onClick={() => window.electron?.resume?.openFolderInExplorer?.(data.config.templatesFolder)}
                title={data.config.templatesFolder}
              >
                <ExternalLink size={13} />
                <span>Open Folder</span>
              </button>
            )}
            <button type="button" className="rw-btn rw-btn-primary" onClick={handleUploadTemplate}>
              <Upload size={13} />
              <span>Add Word Template</span>
            </button>
            <button
              type="button"
              className="rw-btn rw-btn-toggle"
              onClick={() => setTemplatesOpen((v) => !v)}
            >
              {templatesOpen ? 'Collapse ▴' : 'Expand ▾'}
            </button>
          </div>
        </div>

        {!templatesOpen ? (
          <div className="rw-section-summary">
            <div>
              <strong>Active Word Template:</strong>{' '}
              {data.templates.find((t) => t.active)?.logicalName || 'None set'} ({data.templates.length} total)
            </div>
            <button type="button" className="rw-btn" onClick={() => setTemplatesOpen(true)}>
              Show Templates
            </button>
          </div>
        ) : (
          <div className="rw-section-body">
            {data.config.templatesFolder && (
              <div className="rw-muted">
                Templates storage folder: <span className="rw-mono">{data.config.templatesFolder}</span>
              </div>
            )}
            {data.templates.length === 0 ? (
              <div className="rw-card rw-muted">
                No Word resume templates registered in <span className="rw-mono">templates.db</span> yet. Click{' '}
                <strong>Add Word Template</strong> to pick a <span className="rw-mono">.docx</span> file and assign it a Logical Name.
              </div>
            ) : (
              <table className="rw-table">
                <thead>
                  <tr>
                    <th>Logical Name</th>
                    <th>File Name</th>
                    <th>Full Path</th>
                    <th>Updated</th>
                    <th style={{ width: 195 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.templates.map((tpl) => (
                    <tr key={tpl.id} className={tpl.active ? 'is-selected' : ''}>
                      <td>
                        <strong>{tpl.logicalName}</strong>{' '}
                        {tpl.active && <span className="rw-badge rw-badge-emerald">Active</span>}
                      </td>
                      <td className="rw-mono">{tpl.fileName}</td>
                      <td className="rw-mono rw-muted" style={{ wordBreak: 'break-all', fontSize: 11.5 }}>
                        {tpl.fullPath || '—'}
                      </td>
                      <td className="rw-muted">{tpl.updatedAt}</td>
                      <td>
                        <div className="rw-row">
                          {!tpl.active && (
                            <button type="button" className="rw-btn rw-btn-sm" onClick={() => setActiveTemplate(tpl.id)}>
                              <CheckCircle2 size={12} />
                              <span>Set Active</span>
                            </button>
                          )}
                          <button type="button" className="rw-btn rw-btn-sm" onClick={() => openTemplateEditor(tpl)}>
                            <Pencil size={12} />
                          </button>
                          <button type="button" className="rw-btn rw-btn-sm rw-btn-danger" onClick={() => deleteTemplate(tpl.id)}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>

      {/* Word Template Edit / Add Modal */}
      {editingTpl && (
        <div className="rw-modal-overlay" onClick={() => setEditingTpl(null)}>
          <div className="rw-modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>{editingTpl.logicalName ? `Word Template: ${editingTpl.logicalName}` : 'Add Word Resume Template'}</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setEditingTpl(null)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-field">
                <label>Logical Name</label>
                <input
                  className="rw-input"
                  value={editingTpl.logicalName}
                  onChange={(e) => setEditingTpl({ ...editingTpl, logicalName: e.target.value })}
                  placeholder="e.g., Executive Architecture Resume"
                />
              </div>
              <div className="rw-field">
                <label>Word File Name (.docx / .doc)</label>
                <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                  <input
                    className="rw-input rw-mono"
                    value={editingTpl.fileName}
                    onChange={(e) => setEditingTpl({ ...editingTpl, fileName: e.target.value })}
                    placeholder="Resume_Template.docx"
                  />
                  <button
                    type="button"
                    className="rw-btn"
                    onClick={async () => {
                      const picked = await pickWordTemplateFile()
                      if (!picked) return
                      setEditingTpl((prev) =>
                        prev
                          ? {
                              ...prev,
                              fileName: picked.fileName,
                              fullPath: picked.fullPath,
                              format: picked.format,
                              logicalName:
                                prev.logicalName ||
                                picked.fileName.replace(/\.(docx|doc)$/i, '').replace(/[_-]+/g, ' ').trim(),
                            }
                          : prev
                      )
                    }}
                  >
                    <Upload size={13} />
                    <span>Browse Word File…</span>
                  </button>
                </div>
              </div>
              <div className="rw-field">
                <label>Full Path (stored in templates.db)</label>
                <input
                  className="rw-input rw-mono"
                  value={editingTpl.fullPath}
                  onChange={(e) => setEditingTpl({ ...editingTpl, fullPath: e.target.value })}
                  placeholder="/path/to/resumetemplates/Resume_Template.docx"
                />
              </div>
              <label className="rw-row" style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={editingTpl.active}
                  onChange={(e) => setEditingTpl({ ...editingTpl, active: e.target.checked })}
                />
                <span>Set as Active Resume Template</span>
              </label>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setEditingTpl(null)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-primary" onClick={saveTemplateEditor}>
                Save to templates.db
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Source Document Preview / Edit Modal */}
      {inspectDoc && (
        <div className="rw-modal-overlay" onClick={() => setInspectDoc(null)}>
          <div className="rw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>Source Document: {inspectDoc.fileName}</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setInspectDoc(null)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-field">
                <label>Extracted Text (Editable)</label>
                <textarea
                  className="rw-textarea"
                  style={{ minHeight: 280 }}
                  value={inspectDoc.extractedText}
                  onChange={(e) => setInspectDoc({ ...inspectDoc, extractedText: e.target.value })}
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setInspectDoc(null)}>Cancel</button>
              <button
                type="button"
                className="rw-btn rw-btn-primary"
                onClick={() => {
                  const words = inspectDoc.extractedText.trim()
                    ? inspectDoc.extractedText.trim().split(/\s+/).length
                    : 0
                  updateData((prev) => ({
                    ...prev,
                    sources: prev.sources.map((s) =>
                      s.id === inspectDoc.id ? { ...inspectDoc, wordCount: words } : s
                    ),
                  }))
                  setInspectDoc(null)
                  notify('Saved updated source document text.')
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paste Write-up Modal */}
      {pasteDocOpen && (
        <div className="rw-modal-overlay" onClick={() => setPasteDocOpen(false)}>
          <div className="rw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>Add Source Write-up (Paste Text)</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setPasteDocOpen(false)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-field">
                <label>Document Name</label>
                <input
                  className="rw-input"
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="e.g., 2026 Architecture Highlights.md"
                />
              </div>
              <div className="rw-field">
                <label>Content</label>
                <textarea
                  className="rw-textarea"
                  style={{ minHeight: 200 }}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste resume, project write-up, or accomplishments..."
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setPasteDocOpen(false)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-primary" onClick={handleSavePastedSource}>
                Add Source Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Section Modal */}
      {newSecOpen && (
        <div className="rw-modal-overlay" onClick={() => setNewSecOpen(false)}>
          <div className="rw-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>Add Flexible NoSQL Section</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setNewSecOpen(false)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-field">
                <label>Section Title</label>
                <input
                  className="rw-input"
                  value={newSecTitle}
                  onChange={(e) => setNewSecTitle(e.target.value)}
                  placeholder="e.g., Patents & Publications"
                />
              </div>
              <div className="rw-field">
                <label>NoSQL Field Key (optional)</label>
                <input
                  className="rw-input rw-mono"
                  value={newSecKey}
                  onChange={(e) => setNewSecKey(e.target.value)}
                  placeholder="patents_publications"
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setNewSecOpen(false)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-emerald" onClick={handleAddCustomSection}>
                Add Section
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default DataSetupModule
