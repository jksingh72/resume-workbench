import React, { useState } from 'react'
import {
  Upload,
  Plus,
  CheckCircle2,
  Trash2,
  Pencil,
  Database,
  RefreshCw,
  FolderOpen,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react'
import { useResumeWorkbench, type AdminSubTab } from '../ResumeWorkbenchContext'
import type {
  AiInstruction,
  InstructionCategory,
  ResumeTemplate,
  WorkbenchConfig,
} from '../../../../shared/resumeTypes'

const CATEGORIES: InstructionCategory[] = [
  'Master Compilation',
  'Master Enrichment',
  'Fitment Analysis',
  'Resume Generation',
  'Section Refinement',
]

export const AdminModule: React.FC<{ activeTab: AdminSubTab }> = ({ activeTab }) => {
  const { data, storageStatus, updateData, saveNow, resetDemoData, refreshStatus, notify } = useResumeWorkbench()

  // Template modal state
  const [editingTpl, setEditingTpl] = useState<ResumeTemplate | null>(null)
  const [tplSectionsDraft, setTplSectionsDraft] = useState<string>('')

  // Instruction modal state
  const [editingInst, setEditingInst] = useState<AiInstruction | null>(null)
  const [filterCat, setFilterCat] = useState<string>('ALL')

  // Config draft state
  const [cfgDraft, setCfgDraft] = useState<WorkbenchConfig>(() => ({ ...data.config }))
  const [showKey, setShowKey] = useState<boolean>(false)
  const [testingDb, setTestingDb] = useState<boolean>(false)
  const [syncingDb, setSyncingDb] = useState<boolean>(false)
  const [dbTestMsg, setDbTestMsg] = useState<{ ok: boolean; text: string } | null>(null)

  React.useEffect(() => {
    setCfgDraft({ ...data.config })
  }, [data.config])

  // -------- Templates Handlers --------
  const handleUploadTemplate = async () => {
    if (!window.electron?.resume?.pickFiles) {
      notify('File upload requires the Electron desktop app.')
      return
    }
    const res = await window.electron.resume.pickFiles({ multiple: false, title: 'Upload Resume Template' })
    if (!res?.success || res.canceled || !res.files.length) return
    const file = res.files[0]
    const format: 'docx' | 'md' | 'html' =
      file.ext === 'html' ? 'html' : file.ext === 'md' || file.ext === 'txt' ? 'md' : 'docx'
    const newTpl: ResumeTemplate = {
      id: `tpl-${Date.now()}`,
      name: file.fileName.replace(/\.[^.]+$/, ''),
      version: 1,
      isDefault: data.templates.length === 0,
      format,
      fileName: file.fileName,
      filePath: file.filePath,
      description: `Imported template (${file.wordCount} words extracted)`,
      sectionsOrder: ['Professional Summary', 'Core Competencies', 'Experience', 'Education'],
      styleNotes: 'Imported from local file.',
      contentPreview: file.text.slice(0, 3000),
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    }
    updateData((prev) => ({ ...prev, templates: [...prev.templates, newTpl] }))
    notify(`Uploaded template "${newTpl.name}".`)
  }

  const openTemplateEditor = (tpl?: ResumeTemplate) => {
    const base: ResumeTemplate = tpl || {
      id: `tpl-${Date.now()}`,
      name: '',
      version: 1,
      isDefault: false,
      format: 'docx',
      description: '',
      sectionsOrder: ['Professional Summary', 'Core Competencies', 'Experience', 'Education'],
      styleNotes: '',
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    }
    setEditingTpl({ ...base })
    setTplSectionsDraft(base.sectionsOrder.join('\n'))
  }

  const saveTemplateEditor = () => {
    if (!editingTpl || !editingTpl.name.trim()) {
      notify('Template name is required.')
      return
    }
    const sectionsOrder = tplSectionsDraft
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    updateData((prev) => {
      const exists = prev.templates.some((t) => t.id === editingTpl.id)
      const updated: ResumeTemplate = {
        ...editingTpl,
        name: editingTpl.name.trim(),
        sectionsOrder: sectionsOrder.length ? sectionsOrder : ['Professional Summary', 'Experience'],
        version: exists ? editingTpl.version + 1 : 1,
        updatedAt: now,
      }
      return {
        ...prev,
        templates: exists
          ? prev.templates.map((t) => (t.id === updated.id ? updated : t))
          : [...prev.templates, updated],
      }
    })
    setEditingTpl(null)
    notify(`Saved template "${editingTpl.name.trim()}".`)
  }

  const setDefaultTemplate = (id: string) => {
    updateData((prev) => ({
      ...prev,
      templates: prev.templates.map((t) => ({ ...t, isDefault: t.id === id })),
    }))
    notify('Updated default resume template.')
  }

  const deleteTemplate = (id: string) => {
    updateData((prev) => {
      const next = prev.templates.filter((t) => t.id !== id)
      if (next.length && !next.some((t) => t.isDefault)) {
        next[0] = { ...next[0], isDefault: true }
      }
      return { ...prev, templates: next }
    })
    notify('Removed template.')
  }

  // -------- Instructions Handlers --------
  const openInstructionEditor = (inst?: AiInstruction) => {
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

  const saveInstructionEditor = () => {
    if (!editingInst || !editingInst.name.trim() || !editingInst.promptText.trim()) {
      notify('Instruction name and prompt text are required.')
      return
    }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    updateData((prev) => {
      const exists = prev.instructions.some((i) => i.id === editingInst.id)
      const updated: AiInstruction = {
        ...editingInst,
        name: editingInst.name.trim(),
        version: exists ? editingInst.version + 1 : 1,
        updatedAt: now,
      }
      return {
        ...prev,
        instructions: exists
          ? prev.instructions.map((i) => (i.id === updated.id ? updated : i))
          : [...prev.instructions, updated],
      }
    })
    setEditingInst(null)
    notify(`Saved AI instruction "${editingInst.name.trim()}".`)
  }

  // -------- Config Handlers --------
  const handleSaveConfig = async () => {
    const next = {
      ...data,
      config: { ...cfgDraft },
      masterDataset: {
        ...data.masterDataset,
        candidate: {
          ...data.masterDataset.candidate,
          name: cfgDraft.candidateName.trim() || data.masterDataset.candidate.name,
        },
      },
    }
    await saveNow(next)
    await refreshStatus()
    notify('Saved configuration and refreshed storage connection.')
  }

  const handleTestMongo = async () => {
    if (!window.electron?.resume?.testMongo) {
      setDbTestMsg({ ok: false, text: 'MongoDB testing requires the Electron desktop app.' })
      return
    }
    setTestingDb(true)
    setDbTestMsg(null)
    try {
      const res = await window.electron.resume.testMongo({
        uri: cfgDraft.mongoUri,
        dbName: cfgDraft.mongoDbName,
      })
      setDbTestMsg({ ok: Boolean(res?.success), text: res?.message || 'Unknown result' })
    } finally {
      setTestingDb(false)
    }
  }

  const handleSyncMongo = async () => {
    if (!window.electron?.resume?.syncMongo) return
    setSyncingDb(true)
    try {
      await handleSaveConfig()
      const res = await window.electron.resume.syncMongo()
      if (res?.success) {
        notify('Synced all local Resume Workbench data to MongoDB.')
      } else {
        notify(`MongoDB sync failed: ${res?.error || 'Check connection URI'}`)
      }
      await refreshStatus()
    } finally {
      setSyncingDb(false)
    }
  }

  const handleBrowseExportFolder = async () => {
    if (!window.electron?.selectFolder) return
    const selected = await window.electron.selectFolder(cfgDraft.exportFolder || undefined)
    if (selected) {
      setCfgDraft((prev) => ({ ...prev, exportFolder: selected }))
    }
  }

  return (
    <>
      {activeTab === 'templates' && (
        <section className="rw-section rw-zone-output">
          <div className="rw-section-head">
            <div className="rw-section-title-row">
              <h2 className="rw-section-title">Resume Templates</h2>
              <span className="rw-badge rw-badge-emerald">{data.templates.length} template(s)</span>
            </div>
            <div className="rw-section-actions">
              <button type="button" className="rw-btn" onClick={handleUploadTemplate}>
                <Upload size={13} />
                <span>Upload File</span>
              </button>
              <button type="button" className="rw-btn rw-btn-primary" onClick={() => openTemplateEditor()}>
                <Plus size={13} />
                <span>New Template</span>
              </button>
            </div>
          </div>
          <div className="rw-section-body">
            <table className="rw-table">
              <thead>
                <tr>
                  <th>Template Name</th>
                  <th>Format</th>
                  <th>Section Order</th>
                  <th>Updated</th>
                  <th style={{ width: 190 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.templates.map((tpl) => (
                  <tr key={tpl.id}>
                    <td>
                      <strong>{tpl.name}</strong>{' '}
                      <span className="rw-badge">v{tpl.version}</span>{' '}
                      {tpl.isDefault && <span className="rw-badge rw-badge-emerald">Default</span>}
                      <div className="rw-muted" style={{ marginTop: 2 }}>{tpl.description}</div>
                    </td>
                    <td><span className="rw-badge rw-badge-blue">{tpl.format.toUpperCase()}</span></td>
                    <td className="rw-muted">{tpl.sectionsOrder.join(' → ')}</td>
                    <td className="rw-muted">{tpl.updatedAt}</td>
                    <td>
                      <div className="rw-row">
                        {!tpl.isDefault && (
                          <button type="button" className="rw-btn rw-btn-sm" onClick={() => setDefaultTemplate(tpl.id)}>
                            <CheckCircle2 size={12} />
                            <span>Default</span>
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
          </div>
        </section>
      )}

      {activeTab === 'instructions' && (
        <section className="rw-section rw-zone-ai">
          <div className="rw-section-head">
            <div className="rw-section-title-row">
              <h2 className="rw-section-title">AI Instructions & Prompt Library</h2>
              <span className="rw-badge rw-badge-violet">
                {data.instructions.filter((i) => i.active).length} active
              </span>
            </div>
            <div className="rw-section-actions">
              <select
                className="rw-select"
                style={{ width: 190, height: 31, padding: '0 8px' }}
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button type="button" className="rw-btn rw-btn-violet" onClick={() => openInstructionEditor()}>
                <Plus size={13} />
                <span>New Instruction</span>
              </button>
            </div>
          </div>
          <div className="rw-section-body">
            <table className="rw-table">
              <thead>
                <tr>
                  <th>Instruction</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th style={{ width: 170 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.instructions
                  .filter((i) => filterCat === 'ALL' || i.category === filterCat)
                  .map((inst) => (
                    <tr key={inst.id}>
                      <td>
                        <strong>{inst.name}</strong> <span className="rw-badge">v{inst.version}</span>
                        <div className="rw-muted" style={{ marginTop: 2 }}>{inst.description}</div>
                        <div className="rw-mono rw-muted" style={{ marginTop: 4, fontSize: 11.5 }}>
                          {inst.promptText.slice(0, 150)}
                          {inst.promptText.length > 150 ? '…' : ''}
                        </div>
                      </td>
                      <td><span className="rw-badge rw-badge-violet">{inst.category}</span></td>
                      <td>
                        <button
                          type="button"
                          className={`rw-badge ${inst.active ? 'rw-badge-emerald' : 'rw-badge-amber'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              instructions: prev.instructions.map((x) =>
                                x.id === inst.id ? { ...x, active: !x.active } : x
                              ),
                            }))
                          }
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
                            onClick={() => {
                              updateData((prev) => ({
                                ...prev,
                                instructions: prev.instructions.filter((x) => x.id !== inst.id),
                              }))
                              notify('Deleted AI instruction.')
                            }}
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
          {/* Storage (MongoDB + Local JSON Fallback) */}
          <section className="rw-section rw-zone-output">
            <div className="rw-section-head">
              <div className="rw-section-title-row">
                <Database size={15} />
                <h2 className="rw-section-title">NoSQL Persistence (MongoDB + Local JSON Fallback)</h2>
                <span
                  className={`rw-badge ${storageStatus.backend === 'mongodb' && storageStatus.connected ? 'rw-badge-emerald' : 'rw-badge-blue'}`}
                >
                  {storageStatus.backend === 'mongodb' && storageStatus.connected
                    ? `Connected · ${storageStatus.dbName}`
                    : 'Local JSON Active'}
                </span>
              </div>
              <div className="rw-section-actions">
                <button type="button" className="rw-btn" onClick={handleTestMongo} disabled={testingDb}>
                  <span>{testingDb ? 'Testing…' : 'Test Connection'}</span>
                </button>
                <button type="button" className="rw-btn rw-btn-emerald" onClick={handleSyncMongo} disabled={syncingDb}>
                  <RefreshCw size={12} />
                  <span>{syncingDb ? 'Syncing…' : 'Sync Local → MongoDB'}</span>
                </button>
              </div>
            </div>
            <div className="rw-section-body">
              <div className="rw-card">
                <div className="rw-grid-2">
                  <div className="rw-field">
                    <label>MongoDB Connection URI (leave blank for Local JSON only)</label>
                    <input
                      className="rw-input rw-mono"
                      value={cfgDraft.mongoUri}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, mongoUri: e.target.value }))}
                      placeholder="mongodb://127.0.0.1:27017 or mongodb+srv://..."
                    />
                  </div>
                  <div className="rw-field">
                    <label>MongoDB Database Name</label>
                    <input
                      className="rw-input rw-mono"
                      value={cfgDraft.mongoDbName}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, mongoDbName: e.target.value }))}
                      placeholder="resume_workbench"
                    />
                  </div>
                </div>
                {dbTestMsg && (
                  <div
                    className={`rw-badge ${dbTestMsg.ok ? 'rw-badge-emerald' : 'rw-badge-red'}`}
                    style={{ marginTop: 10 }}
                  >
                    {dbTestMsg.text}
                  </div>
                )}
                {storageStatus.localPath && (
                  <div className="rw-muted" style={{ marginTop: 8 }}>
                    Offline snapshot file: <span className="rw-mono">{storageStatus.localPath}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Hybrid AI Engine */}
          <section className="rw-section rw-zone-ai">
            <div className="rw-section-head">
              <div className="rw-section-title-row">
                <h2 className="rw-section-title">Hybrid AI Execution Engine</h2>
                <span className="rw-badge rw-badge-violet">
                  {cfgDraft.aiMode === 'chatview'
                    ? 'ChatView Web Pane'
                    : cfgDraft.aiApiKey
                      ? `Direct API (${cfgDraft.aiProvider}) + ChatView`
                      : 'Hybrid (ChatView until API key set)'}
                </span>
              </div>
            </div>
            <div className="rw-section-body">
              <div className="rw-card">
                <div className="rw-grid-3">
                  <div className="rw-field">
                    <label>Execution Mode</label>
                    <select
                      className="rw-select"
                      value={cfgDraft.aiMode}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, aiMode: e.target.value as any }))}
                    >
                      <option value="hybrid">Hybrid (API if key set, else ChatView)</option>
                      <option value="chatview">ChatView Only (No API key needed)</option>
                      <option value="api">Direct LLM API Only</option>
                    </select>
                  </div>
                  <div className="rw-field">
                    <label>Direct API Provider</label>
                    <select
                      className="rw-select"
                      value={cfgDraft.aiProvider}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, aiProvider: e.target.value as any }))}
                    >
                      <option value="openai">OpenAI (or OpenAI-compatible)</option>
                      <option value="anthropic">Anthropic Claude</option>
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </div>
                  <div className="rw-field">
                    <label>Model ID</label>
                    <input
                      className="rw-input rw-mono"
                      value={cfgDraft.aiModel}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, aiModel: e.target.value }))}
                      placeholder="gpt-4o-mini / claude-3-5-sonnet-latest / gemini-2.0-flash"
                    />
                  </div>
                </div>
                <div className="rw-grid-2" style={{ marginTop: 10 }}>
                  <div className="rw-field">
                    <label>API Key (stored locally in config; never logged)</label>
                    <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                      <input
                        className="rw-input rw-mono"
                        type={showKey ? 'text' : 'password'}
                        value={cfgDraft.aiApiKey}
                        onChange={(e) => setCfgDraft((p) => ({ ...p, aiApiKey: e.target.value }))}
                        placeholder="Leave empty to use side-by-side ChatView"
                      />
                      <button type="button" className="rw-btn" onClick={() => setShowKey((s) => !s)}>
                        {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                  </div>
                  <div className="rw-field">
                    <label>Custom Base URL (Optional — e.g. Ollama / LiteLLM)</label>
                    <input
                      className="rw-input rw-mono"
                      value={cfgDraft.aiBaseUrl}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, aiBaseUrl: e.target.value }))}
                      placeholder="Default provider endpoint"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Candidate & Export Folder */}
          <section className="rw-section rw-zone-track">
            <div className="rw-section-head">
              <div className="rw-section-title-row">
                <h2 className="rw-section-title">Candidate Profile & Export Defaults</h2>
              </div>
              <div className="rw-section-actions">
                <button type="button" className="rw-btn rw-btn-danger" onClick={resetDemoData}>
                  <RotateCcw size={12} />
                  <span>Reset Sample Data</span>
                </button>
                <button type="button" className="rw-btn rw-btn-primary" onClick={handleSaveConfig}>
                  <span>Save Configuration</span>
                </button>
              </div>
            </div>
            <div className="rw-section-body">
              <div className="rw-card">
                <div className="rw-grid-2">
                  <div className="rw-field">
                    <label>Candidate Name</label>
                    <input
                      className="rw-input"
                      value={cfgDraft.candidateName}
                      onChange={(e) => setCfgDraft((p) => ({ ...p, candidateName: e.target.value }))}
                      placeholder="Hylifen"
                    />
                  </div>
                  <div className="rw-field">
                    <label>Default Resume Export Folder</label>
                    <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
                      <input
                        className="rw-input rw-mono"
                        value={cfgDraft.exportFolder}
                        onChange={(e) => setCfgDraft((p) => ({ ...p, exportFolder: e.target.value }))}
                        placeholder="Defaults to system Documents folder"
                      />
                      <button type="button" className="rw-btn" onClick={handleBrowseExportFolder}>
                        <FolderOpen size={13} />
                        <span>Browse</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Template Edit Modal */}
      {editingTpl && (
        <div className="rw-modal-overlay" onClick={() => setEditingTpl(null)}>
          <div className="rw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>{editingTpl.name ? `Edit Template: ${editingTpl.name}` : 'New Resume Template'}</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setEditingTpl(null)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-grid-2">
                <div className="rw-field">
                  <label>Template Name</label>
                  <input
                    className="rw-input"
                    value={editingTpl.name}
                    onChange={(e) => setEditingTpl({ ...editingTpl, name: e.target.value })}
                  />
                </div>
                <div className="rw-field">
                  <label>Format</label>
                  <select
                    className="rw-select"
                    value={editingTpl.format}
                    onChange={(e) => setEditingTpl({ ...editingTpl, format: e.target.value as any })}
                  >
                    <option value="docx">Word (.docx)</option>
                    <option value="md">Markdown (.md)</option>
                    <option value="html">HTML (.html)</option>
                  </select>
                </div>
              </div>
              <div className="rw-field">
                <label>Description</label>
                <input
                  className="rw-input"
                  value={editingTpl.description}
                  onChange={(e) => setEditingTpl({ ...editingTpl, description: e.target.value })}
                />
              </div>
              <div className="rw-field">
                <label>Section Order (one section title per line)</label>
                <textarea
                  className="rw-textarea"
                  value={tplSectionsDraft}
                  onChange={(e) => setTplSectionsDraft(e.target.value)}
                />
              </div>
              <div className="rw-field">
                <label>Style & Formatting Notes</label>
                <textarea
                  className="rw-textarea"
                  style={{ minHeight: 64 }}
                  value={editingTpl.styleNotes}
                  onChange={(e) => setEditingTpl({ ...editingTpl, styleNotes: e.target.value })}
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setEditingTpl(null)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-primary" onClick={saveTemplateEditor}>Save Template</button>
            </div>
          </div>
        </div>
      )}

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
                  <label>Instruction Name</label>
                  <input
                    className="rw-input"
                    value={editingInst.name}
                    onChange={(e) => setEditingInst({ ...editingInst, name: e.target.value })}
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
              <div className="rw-field">
                <label>Description</label>
                <input
                  className="rw-input"
                  value={editingInst.description}
                  onChange={(e) => setEditingInst({ ...editingInst, description: e.target.value })}
                />
              </div>
              <div className="rw-field">
                <label>Prompt Text</label>
                <textarea
                  className="rw-textarea rw-mono"
                  style={{ minHeight: 160 }}
                  value={editingInst.promptText}
                  onChange={(e) => setEditingInst({ ...editingInst, promptText: e.target.value })}
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setEditingInst(null)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-violet" onClick={saveInstructionEditor}>Save Instruction</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default AdminModule
