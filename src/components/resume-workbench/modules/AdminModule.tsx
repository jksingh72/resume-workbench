import React, { useState } from 'react'
import {
  Plus,
  Upload,
  Trash2,
  Pencil,
  Database,
  RefreshCw,
  FolderOpen,
  Folder,
  ExternalLink,
  Save,
  Wand2,
  FileText,
  Archive,
  CheckCircle2,
} from 'lucide-react'
import { useResumeWorkbench, type AdminSubTab } from '../ResumeWorkbenchContext'
import { FolderBrowserModal } from '../components/FolderBrowserModal'
import type {
  AiInstruction,
  DbHealthResult,
  InstructionCategory,
  WorkbenchConfig,
} from '../../../../shared/resumeTypes'

const CATEGORIES: InstructionCategory[] = [
  'Master Compilation',
  'Master Enrichment',
  'Fitment Analysis',
  'Resume Generation',
  'Section Refinement',
]

type FolderFieldKey =
  | 'dbFolder'
  | 'baseFolder'
  | 'instructionsFolder'
  | 'sourcesFolder'
  | 'templatesFolder'
  | 'jobsFolder'
  | 'exportFolder'

function previewSafeFileName(name: string): string {
  const base = String(name || '')
    .trim()
    .replace(/\.md$/i, '')
    .replace(/\.{2,}/g, '_')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '')
  return `${base || 'instruction'}.md`
}

function joinSubfolder(base: string, sub: string): string {
  const clean = base.replace(/[\\/]+$/, '')
  const sep = clean.includes('\\') && !clean.includes('/') ? '\\' : '/'
  return `${clean}${sep}${sub}`
}

export const AdminModule: React.FC<{ activeTab: AdminSubTab }> = ({ activeTab }) => {
  const { data, storageStatus, updateData, saveNow, refreshStatus, navigate, notify } =
    useResumeWorkbench()

  // Instruction modal state
  const [editingInst, setEditingInst] = useState<AiInstruction | null>(null)
  const [editingPrevFileName, setEditingPrevFileName] = useState<string | undefined>(undefined)
  const [filterCat, setFilterCat] = useState<string>('ALL')
  const [isSyncingPrompts, setIsSyncingPrompts] = useState<boolean>(false)

  // Config draft state
  const [cfgDraft, setCfgDraft] = useState<WorkbenchConfig>(() => ({ ...data.config }))
  const [checkingDb, setCheckingDb] = useState<boolean>(false)
  const [compactingDb, setCompactingDb] = useState<boolean>(false)
  const [backingUpDb, setBackingUpDb] = useState<boolean>(false)
  const [dbHealth, setDbHealth] = useState<DbHealthResult | null>(null)

  // Built-in Folder Browser modal state (with explicit hidden-folder visibility)
  const [folderPicker, setFolderPicker] = useState<{
    field: FolderFieldKey
    title: string
    initialPath: string
  } | null>(null)

  React.useEffect(() => {
    setCfgDraft({ ...data.config })
  }, [data.config])

  const instructionsFolder = (data.config.instructionsFolder || '').trim()

  // -------- AI Instructions Handlers (backed by configured prompt folder) --------
  const openInstructionEditor = (inst?: AiInstruction) => {
    setEditingPrevFileName(inst?.fileName)
    setEditingInst(
      inst
        ? { ...inst }
        : {
          id: `inst-${Date.now()}`,
          name: '',
          category: 'Master Enrichment',
          version: 1,
          active: true,
          description: '',
          promptText: '',
          updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        }
    )
  }

  const saveInstructionEditor = async () => {
    if (!editingInst || !editingInst.name.trim() || !editingInst.promptText.trim()) {
      notify('Instruction name and prompt text are required.')
      return
    }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const exists = data.instructions.some((i) => i.id === editingInst.id)
    let savedInst: AiInstruction = {
      ...editingInst,
      name: editingInst.name.trim(),
      version: exists ? editingInst.version + 1 : 1,
      updatedAt: now,
    }

    if (instructionsFolder && window.electron?.resume?.saveInstructionFile) {
      const res = await window.electron.resume.saveInstructionFile({
        folderPath: instructionsFolder,
        instruction: savedInst,
        previousFileName: editingPrevFileName,
      })
      if (!res?.success || !res.instruction) {
        notify(`Failed writing prompt file: ${res?.error || 'Check folder permissions'}`)
        return
      }
      savedInst = res.instruction
    }

    updateData((prev) => ({
      ...prev,
      instructions: exists
        ? prev.instructions.map((i) => (i.id === savedInst.id ? savedInst : i))
        : [...prev.instructions, savedInst],
    }))
    setEditingInst(null)
    setEditingPrevFileName(undefined)
    notify(
      savedInst.fileName
        ? `Saved "${savedInst.name}" → ${savedInst.fileName}`
        : `Saved "${savedInst.name}" (configure Prompt Folder in Configuration to also store as .md on disk).`
    )
  }

  const handleUploadPromptIntoModal = async () => {
    if (!window.electron?.resume?.pickFiles) {
      notify('File upload requires the Electron desktop app.')
      return
    }
    const res = await window.electron.resume.pickFiles({
      multiple: false,
      defaultPath: instructionsFolder || data.config.baseFolder || undefined,
      title: 'Upload AI Instruction / Prompt File (.md, .txt, .docx, .pdf)',
    })
    if (!res?.success || res.canceled || !res.files.length) return
    const file = res.files[0]
    const raw = (file.text || '').replace(/\r\n?/g, '\n')

    // Parse optional YAML frontmatter if present in .md prompt file
    let promptBody = raw.trim()
    let parsedName = ''
    let parsedDesc = ''
    let parsedCat: InstructionCategory | undefined

    const fmMatch = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
    if (fmMatch) {
      promptBody = (fmMatch[2] || '').trim()
      for (const line of fmMatch[1].split('\n')) {
        const idx = line.indexOf(':')
        if (idx <= 0) continue
        const k = line.slice(0, idx).trim()
        const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '')
        if (k === 'name' && v) parsedName = v
        else if (k === 'description' && v) parsedDesc = v
        else if (k === 'category' && CATEGORIES.includes(v as InstructionCategory)) {
          parsedCat = v as InstructionCategory
        }
      }
    }

    const fallbackName = file.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
    setEditingInst((prev) => {
      const base: AiInstruction = prev || {
        id: `inst-${Date.now()}`,
        name: '',
        category: 'Master Enrichment',
        version: 1,
        active: true,
        description: '',
        promptText: '',
        updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      }
      return {
        ...base,
        name: base.name.trim() || parsedName || fallbackName,
        category: parsedCat || base.category,
        description: base.description.trim() || parsedDesc || `Imported from ${file.fileName}`,
        promptText: promptBody,
      }
    })
    notify(`Loaded prompt from "${file.fileName}" (${file.wordCount} words).`)
  }

  const handleDeleteInstruction = async (inst: AiInstruction) => {
    if (instructionsFolder && inst.fileName && window.electron?.resume?.deleteInstructionFile) {
      await window.electron.resume.deleteInstructionFile({
        folderPath: instructionsFolder,
        fileName: inst.fileName,
      })
    }
    updateData((prev) => ({
      ...prev,
      instructions: prev.instructions.filter((x) => x.id !== inst.id),
    }))
    notify(`Deleted instruction "${inst.name}".`)
  }

  const handleReloadInstructionsFromFolder = async () => {
    if (!instructionsFolder || !window.electron?.resume?.loadInstructionsFromFolder) {
      notify('Configure a Prompt Folder in Administration → Configuration first.')
      return
    }
    setIsSyncingPrompts(true)
    try {
      const res = await window.electron.resume.loadInstructionsFromFolder(instructionsFolder)
      if (!res?.success) {
        notify(`Folder read failed: ${res?.error || 'Unknown error'}`)
        return
      }
      if (!res.instructions.length) {
        notify('Folder is empty. Click "Export All to Folder" to write current instructions as .md files.')
        return
      }
      updateData((prev) => ({ ...prev, instructions: res.instructions }))
      notify(`Loaded ${res.instructions.length} instruction file(s) from folder.`)
    } finally {
      setIsSyncingPrompts(false)
    }
  }

  const handleExportAllInstructionsToFolder = async () => {
    if (!instructionsFolder || !window.electron?.resume?.syncInstructionsToFolder) {
      notify('Configure a Prompt Folder in Administration → Configuration first.')
      return
    }
    setIsSyncingPrompts(true)
    try {
      const res = await window.electron.resume.syncInstructionsToFolder({
        folderPath: instructionsFolder,
        instructions: data.instructions,
      })
      if (!res?.success) {
        notify(`Export failed: ${res?.error || 'Unknown error'}`)
        return
      }
      updateData((prev) => ({ ...prev, instructions: res.instructions }))
      notify(`Saved ${res.instructions.length} instruction .md file(s) into ${instructionsFolder}.`)
    } finally {
      setIsSyncingPrompts(false)
    }
  }

  // -------- Configuration Handlers --------
  const openFolderPicker = (field: FolderFieldKey, title: string) => {
    setFolderPicker({
      field,
      title,
      initialPath: cfgDraft[field] || cfgDraft.baseFolder || storageStatus.dbFolder || '',
    })
  }

  const handleFolderPicked = (selected: string) => {
    if (!folderPicker) return
    const { field } = folderPicker
    setCfgDraft((prev) => {
      if (field === 'baseFolder') {
        return {
          ...prev,
          baseFolder: selected,
          instructionsFolder: prev.instructionsFolder || joinSubfolder(selected, 'prompt'),
          sourcesFolder: prev.sourcesFolder || joinSubfolder(selected, 'sourcedocuments'),
          templatesFolder: prev.templatesFolder || joinSubfolder(selected, 'resumetemplates'),
          jobsFolder: prev.jobsFolder || joinSubfolder(selected, 'jobs'),
          exportFolder: prev.exportFolder || joinSubfolder(selected, 'resumes'),
        }
      }
      return { ...prev, [field]: selected }
    })
  }

  const handleApplyDefaultsFromRoot = async () => {
    const root = (cfgDraft.baseFolder || '').trim()
    if (!root) {
      notify('Choose a Root Folder first.')
      return
    }
    const defaults = {
      instructionsFolder: joinSubfolder(root, 'prompt'),
      sourcesFolder: joinSubfolder(root, 'sourcedocuments'),
      templatesFolder: joinSubfolder(root, 'resumetemplates'),
      jobsFolder: joinSubfolder(root, 'jobs'),
      exportFolder: joinSubfolder(root, 'resumes'),
    }
    if (window.electron?.resume?.ensureFolder) {
      for (const p of Object.values(defaults)) {
        await window.electron.resume.ensureFolder(p)
      }
    }
    setCfgDraft((prev) => ({
      ...prev,
      ...defaults,
      dbFolder: prev.dbFolder || joinSubfolder(root, 'database'),
    }))
    notify('Applied default subfolders: prompt, sourcedocuments, resumetemplates, jobs, resumes.')
  }

  const handleOpenFolder = async (folderPath: string) => {
    if (!folderPath.trim()) {
      notify('No folder path set yet.')
      return
    }
    if (!window.electron?.resume?.openFolderInExplorer) return
    const res = await window.electron.resume.openFolderInExplorer(folderPath)
    if (!res?.success) {
      notify(`Could not open folder: ${res?.error || 'Check path'}`)
    }
  }

  const handleSaveConfig = async () => {
    const root = cfgDraft.baseFolder.trim()
    const normalizedCfg: WorkbenchConfig = {
      ...cfgDraft,
      instructionsFolder: cfgDraft.instructionsFolder.trim() || (root ? joinSubfolder(root, 'prompt') : ''),
      sourcesFolder: cfgDraft.sourcesFolder.trim() || (root ? joinSubfolder(root, 'sourcedocuments') : ''),
      templatesFolder: cfgDraft.templatesFolder.trim() || (root ? joinSubfolder(root, 'resumetemplates') : ''),
      jobsFolder: cfgDraft.jobsFolder.trim() || (root ? joinSubfolder(root, 'jobs') : ''),
      exportFolder: cfgDraft.exportFolder.trim() || (root ? joinSubfolder(root, 'resumes') : ''),
    }
    if (window.electron?.resume?.ensureFolder) {
      for (const p of [
        normalizedCfg.instructionsFolder,
        normalizedCfg.sourcesFolder,
        normalizedCfg.templatesFolder,
        normalizedCfg.jobsFolder,
        normalizedCfg.exportFolder,
      ]) {
        if (p) await window.electron.resume.ensureFolder(p)
      }
    }
    const next = {
      ...data,
      config: normalizedCfg,
    }
    await saveNow(next)
    await refreshStatus()
    notify('Saved NeDB & Storage Location configuration.')
  }

  const handleCheckDb = async () => {
    if (!window.electron?.resume?.checkDb) {
      notify('Database health check requires the Electron desktop app.')
      return
    }
    setCheckingDb(true)
    try {
      const res = await window.electron.resume.checkDb(cfgDraft.dbFolder || undefined)
      setDbHealth(res)
      notify(res.message)
    } finally {
      setCheckingDb(false)
    }
  }

  const handleCompactDb = async () => {
    if (!window.electron?.resume?.compactDb) return
    setCompactingDb(true)
    try {
      const res = await window.electron.resume.compactDb()
      notify(res.message)
      await handleCheckDb()
    } finally {
      setCompactingDb(false)
    }
  }

  const handleBackupDb = async () => {
    if (!window.electron?.resume?.backupDb) return
    setBackingUpDb(true)
    try {
      const res = await window.electron.resume.backupDb()
      if (res?.success && res.backupPath) {
        notify(`Backup created at ${res.backupPath}`)
      } else {
        notify(`Backup failed: ${res?.error || 'Unknown error'}`)
      }
    } finally {
      setBackingUpDb(false)
    }
  }

  return (
    <>
      {activeTab === 'instructions' && (
        <section className="rw-section rw-zone-ai">
          <div className="rw-section-head">
            <div className="rw-section-title-row">
              <h2 className="rw-section-title">AI Instructions & Prompts</h2>
              <span className="rw-badge rw-badge-violet">
                {data.instructions.filter((i) => i.active).length} active of {data.instructions.length}
              </span>
            </div>
            <div className="rw-section-actions">
              <select
                className="rw-select"
                style={{ width: 185, height: 31, padding: '0 8px' }}
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button
                type="button"
                className="rw-btn"
                onClick={async () => {
                  openInstructionEditor()
                  await handleUploadPromptIntoModal()
                }}
              >
                <Upload size={13} />
                <span>Upload File</span>
              </button>
              <button type="button" className="rw-btn rw-btn-violet" onClick={() => openInstructionEditor()}>
                <Plus size={13} />
                <span>New Instruction</span>
              </button>
            </div>
          </div>

          <div className="rw-section-body">
            <div className="rw-card">
              <div className="rw-between">
                <div className="rw-row">
                  <Folder size={15} style={{ color: '#6d28d9' }} />
                  <strong>Prompt Folder:</strong>
                  {instructionsFolder ? (
                    <span className="rw-mono rw-muted">{instructionsFolder}</span>
                  ) : (
                    <span className="rw-badge rw-badge-amber">
                      Not configured yet — set Root / Prompt Folder in Configuration
                    </span>
                  )}
                </div>
                <div className="rw-row">
                  {instructionsFolder ? (
                    <>
                      <button
                        type="button"
                        className="rw-btn rw-btn-sm"
                        disabled={isSyncingPrompts}
                        onClick={handleReloadInstructionsFromFolder}
                      >
                        <RefreshCw size={12} />
                        <span>Reload from Folder</span>
                      </button>
                      <button
                        type="button"
                        className="rw-btn rw-btn-sm"
                        disabled={isSyncingPrompts}
                        onClick={handleExportAllInstructionsToFolder}
                      >
                        <Save size={12} />
                        <span>Export All to Folder</span>
                      </button>
                      <button
                        type="button"
                        className="rw-btn rw-btn-sm"
                        onClick={() => handleOpenFolder(instructionsFolder)}
                      >
                        <ExternalLink size={12} />
                        <span>Open Folder</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="rw-btn rw-btn-sm rw-btn-primary"
                      onClick={() => navigate({ module: 'admin', adminTab: 'config' })}
                    >
                      <FolderOpen size={12} />
                      <span>Set Folder in Configuration →</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <table className="rw-table">
              <thead>
                <tr>
                  <th>Instruction Name & Prompt Preview</th>
                  <th>Category</th>
                  <th>Saved File</th>
                  <th>Status</th>
                  <th style={{ width: 150 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.instructions
                  .filter((i) => filterCat === 'ALL' || i.category === filterCat)
                  .map((inst) => (
                    <tr key={inst.id}>
                      <td>
                        <strong>{inst.name}</strong> <span className="rw-badge">v{inst.version}</span>
                        {inst.description && (
                          <div className="rw-muted" style={{ marginTop: 2 }}>{inst.description}</div>
                        )}
                        <div className="rw-mono rw-muted" style={{ marginTop: 4, fontSize: 11.5 }}>
                          {inst.promptText.slice(0, 140)}
                          {inst.promptText.length > 140 ? '…' : ''}
                        </div>
                      </td>
                      <td><span className="rw-badge rw-badge-violet">{inst.category}</span></td>
                      <td>
                        <span className="rw-badge rw-mono" title={inst.filePath || 'Saved in NeDB'}>
                          <FileText size={11} />
                          <span>{inst.fileName || previewSafeFileName(inst.name)}</span>
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`rw-badge ${inst.active ? 'rw-badge-emerald' : 'rw-badge-amber'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={async () => {
                            const toggled = { ...inst, active: !inst.active }
                            if (instructionsFolder && window.electron?.resume?.saveInstructionFile) {
                              await window.electron.resume.saveInstructionFile({
                                folderPath: instructionsFolder,
                                instruction: toggled,
                                previousFileName: inst.fileName,
                              })
                            }
                            updateData((prev) => ({
                              ...prev,
                              instructions: prev.instructions.map((x) => (x.id === inst.id ? toggled : x)),
                            }))
                          }}
                        >
                          {inst.active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td>
                        <div className="rw-row">
                          <button type="button" className="rw-btn rw-btn-sm" onClick={() => openInstructionEditor(inst)}>
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="rw-btn rw-btn-sm rw-btn-danger"
                            onClick={() => handleDeleteInstruction(inst)}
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
        </section>
      )}

      {activeTab === 'config' && (
        <>
          {/* Part 1: NeDB — Standalone Embedded Database (Emerald) */}
          <section className="rw-section rw-zone-output">
            <div className="rw-section-head">
              <div className="rw-section-title-row">
                <Database size={15} />
                <h2 className="rw-section-title">NeDB — Standalone Database</h2>
                <span className={`rw-badge ${storageStatus.connected ? 'rw-badge-emerald' : 'rw-badge-amber'}`}>
                  {storageStatus.connected ? 'Active · File-Based (No Server Needed)' : 'Needs Check'}
                </span>
              </div>
              <div className="rw-section-actions">
                <button type="button" className="rw-btn" onClick={handleCheckDb} disabled={checkingDb}>
                  <CheckCircle2 size={13} />
                  <span>{checkingDb ? 'Checking…' : 'Check Database'}</span>
                </button>
                <button type="button" className="rw-btn" onClick={handleCompactDb} disabled={compactingDb}>
                  <RefreshCw size={12} />
                  <span>{compactingDb ? 'Compacting…' : 'Compact DB'}</span>
                </button>
                <button type="button" className="rw-btn rw-btn-emerald" onClick={handleBackupDb} disabled={backingUpDb}>
                  <Archive size={13} />
                  <span>{backingUpDb ? 'Backing up…' : 'Backup Now'}</span>
                </button>
              </div>
            </div>
            <div className="rw-section-body">
              <div className="rw-card">
                <div className="rw-field">
                  <label>NeDB Database Folder (stores config.db, templates.db, jobs.db, master_experience.db, etc.)</label>
                  <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                    <input
                      className="rw-input rw-mono"
                      value={cfgDraft.dbFolder}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, dbFolder: e.target.value }))}
                      placeholder={storageStatus.dbFolder || 'Default app data / nedb folder'}
                    />
                    <button
                      type="button"
                      className="rw-btn"
                      onClick={() => openFolderPicker('dbFolder', 'Select NeDB Database Folder')}
                      title="Browse folders (including hidden folders)"
                    >
                      <FolderOpen size={13} />
                      <span>Browse…</span>
                    </button>
                    <button
                      type="button"
                      className="rw-btn"
                      disabled={!(cfgDraft.dbFolder || storageStatus.dbFolder)}
                      onClick={() => handleOpenFolder(cfgDraft.dbFolder || storageStatus.dbFolder)}
                      title="Open Database Folder in Explorer"
                    >
                      <ExternalLink size={13} />
                    </button>
                  </div>
                </div>

                {dbHealth && (
                  <div style={{ marginTop: 12 }}>
                    <div className={`rw-badge ${dbHealth.success ? 'rw-badge-emerald' : 'rw-badge-red'}`}>
                      {dbHealth.message}
                    </div>
                    {dbHealth.collections.length > 0 && (
                      <table className="rw-table" style={{ marginTop: 8 }}>
                        <thead>
                          <tr>
                            <th>Collection</th>
                            <th>File</th>
                            <th>Documents</th>
                            <th>Disk Size</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dbHealth.collections.map((c) => (
                            <tr key={c.name}>
                              <td><strong>{c.name}</strong></td>
                              <td className="rw-mono rw-muted">{c.fileName}</td>
                              <td>{c.count}</td>
                              <td className="rw-muted">{(c.sizeBytes / 1024).toFixed(1)} KB</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                <div className="rw-muted" style={{ marginTop: 8 }}>
                  Active database directory: <span className="rw-mono">{storageStatus.dbFolder || cfgDraft.dbFolder || '(default)'}</span>
                </div>
                {(() => {
                  const activeTpl = data.templates.find((t) => t.active)
                  return (
                    <div className="rw-muted" style={{ marginTop: 4 }}>
                      Active Word template (<span className="rw-mono">templates.db</span>):{' '}
                      {activeTpl ? (
                        <>
                          <strong>{activeTpl.logicalName}</strong> — <span className="rw-mono">{activeTpl.fullPath || activeTpl.fileName}</span>
                        </>
                      ) : (
                        'None selected yet (add in Resume Data Setup → Resume Templates)'
                      )}
                    </div>
                  )
                })()}
              </div>
            </div>
          </section>

          {/* Part 2: Storage Locations (Blue) */}
          <section className="rw-section rw-zone-input">
            <div className="rw-section-head">
              <div className="rw-section-title-row">
                <FolderOpen size={15} />
                <h2 className="rw-section-title">Storage Locations</h2>
              </div>
              <div className="rw-section-actions">
                <button type="button" className="rw-btn" onClick={handleApplyDefaultsFromRoot}>
                  <Wand2 size={13} />
                  <span>Apply Defaults from Root</span>
                </button>
                <button type="button" className="rw-btn rw-btn-primary" onClick={handleSaveConfig}>
                  <Save size={13} />
                  <span>Save Configuration</span>
                </button>
              </div>
            </div>
            <div className="rw-section-body">
              <div className="rw-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(
                  [
                    {
                      key: 'baseFolder',
                      label: 'Root Folder',
                      placeholder: 'Select root storage folder (hidden folders supported)...',
                      pickerTitle: 'Select Root Storage Folder',
                    },
                    {
                      key: 'instructionsFolder',
                      label: 'Prompt Folder (Default: root/prompt)',
                      placeholder: cfgDraft.baseFolder
                        ? joinSubfolder(cfgDraft.baseFolder, 'prompt')
                        : '<root>/prompt',
                      pickerTitle: 'Select Prompt Folder',
                    },
                    {
                      key: 'sourcesFolder',
                      label: 'Source Documents Folder (Default: root/sourcedocuments)',
                      placeholder: cfgDraft.baseFolder
                        ? joinSubfolder(cfgDraft.baseFolder, 'sourcedocuments')
                        : '<root>/sourcedocuments',
                      pickerTitle: 'Select Source Documents Folder',
                    },
                    {
                      key: 'templatesFolder',
                      label: 'Resume Templates Folder (Default: root/resumetemplates)',
                      placeholder: cfgDraft.baseFolder
                        ? joinSubfolder(cfgDraft.baseFolder, 'resumetemplates')
                        : '<root>/resumetemplates',
                      pickerTitle: 'Select Resume Templates Folder',
                    },
                    {
                      key: 'jobsFolder',
                      label: 'Jobs Folder (Default: root/jobs — uploaded JD files stored here)',
                      placeholder: cfgDraft.baseFolder
                        ? joinSubfolder(cfgDraft.baseFolder, 'jobs')
                        : '<root>/jobs',
                      pickerTitle: 'Select Jobs Folder',
                    },
                    {
                      key: 'exportFolder',
                      label: 'Resume Output / Exports Folder (Default: root/resumes)',
                      placeholder: cfgDraft.baseFolder
                        ? joinSubfolder(cfgDraft.baseFolder, 'resumes')
                        : '<root>/resumes',
                      pickerTitle: 'Select Resume Output / Exports Folder',
                    },
                  ] as const
                ).map((row) => (
                  <div key={row.key} className="rw-field">
                    <label>{row.label}</label>
                    <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                      <input
                        className="rw-input rw-mono"
                        value={cfgDraft[row.key]}
                        onChange={(e) => setCfgDraft((p) => ({ ...p, [row.key]: e.target.value }))}
                        placeholder={row.placeholder}
                      />
                      <button
                        type="button"
                        className="rw-btn"
                        onClick={() => openFolderPicker(row.key, row.pickerTitle)}
                        title="Browse folders (supports viewing & navigating hidden folders)"
                      >
                        <FolderOpen size={13} />
                        <span>Browse…</span>
                      </button>
                      <button
                        type="button"
                        className="rw-btn"
                        disabled={!cfgDraft[row.key]}
                        onClick={() => handleOpenFolder(cfgDraft[row.key])}
                        title="Open this folder in Explorer"
                      >
                        <ExternalLink size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Folder Browser Modal with explicit Show Hidden Folders toggle */}
      <FolderBrowserModal
        isOpen={Boolean(folderPicker)}
        title={folderPicker?.title || 'Select Folder'}
        initialPath={folderPicker?.initialPath}
        onSelect={handleFolderPicked}
        onClose={() => setFolderPicker(null)}
      />

      {/* Instruction Edit Modal */}
      {editingInst && (
        <div className="rw-modal-overlay" onClick={() => setEditingInst(null)}>
          <div className="rw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>{editingInst.name ? `Edit AI Instruction` : 'New AI Instruction'}</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setEditingInst(null)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-grid-2">
                <div className="rw-field">
                  <label>Instruction Name (used as filename)</label>
                  <input
                    className="rw-input"
                    value={editingInst.name}
                    onChange={(e) => setEditingInst({ ...editingInst, name: e.target.value })}
                    placeholder="e.g., Executive Resume Compilation"
                  />
                </div>
                <div className="rw-field">
                  <label>Category</label>
                  <select
                    className="rw-select"
                    value={editingInst.category}
                    onChange={(e) =>
                      setEditingInst({ ...editingInst, category: e.target.value as InstructionCategory })
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="rw-muted">
                Target file:{' '}
                <span className="rw-mono">
                  {instructionsFolder
                    ? `${instructionsFolder}/${previewSafeFileName(editingInst.name)}`
                    : `${previewSafeFileName(editingInst.name)} (set Prompt Folder in Configuration to persist to disk)`}
                </span>
              </div>
              <div className="rw-field">
                <label>Description</label>
                <input
                  className="rw-input"
                  value={editingInst.description}
                  onChange={(e) => setEditingInst({ ...editingInst, description: e.target.value })}
                />
              </div>
              <div className="rw-field">
                <div className="rw-between" style={{ marginBottom: 4 }}>
                  <label style={{ margin: 0 }}>Prompt Text</label>
                  <button
                    type="button"
                    className="rw-btn rw-btn-sm"
                    onClick={handleUploadPromptIntoModal}
                    title="Import prompt text from a .md, .txt, .docx, or .pdf file"
                  >
                    <Upload size={12} />
                    <span>Upload from File…</span>
                  </button>
                </div>
                <textarea
                  className="rw-textarea rw-mono"
                  style={{ minHeight: 170 }}
                  value={editingInst.promptText}
                  onChange={(e) => setEditingInst({ ...editingInst, promptText: e.target.value })}
                  placeholder="Write the prompt / AI instructions here, or click 'Upload from File…' above..."
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setEditingInst(null)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-violet" onClick={saveInstructionEditor}>
                Save Instruction
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default AdminModule
