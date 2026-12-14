import React, { useState } from 'react'
import {
  Upload,
  Plus,
  Sparkles,
  Send,
  Download,
  FileDown,
  GitBranch,
  CheckCircle2,
  Trash2,
  ExternalLink,
} from 'lucide-react'
import { useResumeWorkbench } from '../ResumeWorkbenchContext'
import type {
  FitmentAnalysis,
  JobOpportunity,
  ResumeSectionContent,
  ResumeVersion,
} from '../../../../shared/resumeTypes'

export const CreationModule: React.FC = () => {
  const { data, activeJobId, setActiveJobId, updateData, notify } = useResumeWorkbench()

  const activeJob = data.jobs.find((j) => j.id === activeJobId) || data.jobs[0]

  const [jobsOpen, setJobsOpen] = useState<boolean>(true)
  const [fitmentOpen, setFitmentOpen] = useState<boolean>(true)
  const [buildTab, setBuildTab] = useState<'workbench' | 'versions' | 'export'>('workbench')
  const [trackingOpen, setTrackingOpen] = useState<boolean>(true)

  // Add Job modal
  const [addJobOpen, setAddJobOpen] = useState<boolean>(false)
  const [newCompany, setNewCompany] = useState<string>('')
  const [newRole, setNewRole] = useState<string>('')
  const [newLocation, setNewLocation] = useState<string>('')
  const [newJdText, setNewJdText] = useState<string>('')

  // AI run states
  const [isRunningFitment, setIsRunningFitment] = useState<boolean>(false)
  const [fitmentDrawer, setFitmentDrawer] = useState<boolean>(false)
  const [fitmentJsonDraft, setFitmentJsonDraft] = useState<string>('')

  const [isRunningBuild, setIsRunningBuild] = useState<boolean>(false)
  const [buildDrawer, setBuildDrawer] = useState<boolean>(false)
  const [buildJsonDraft, setBuildJsonDraft] = useState<string>('')

  // Workbench selection
  const [selectedVersionId, setSelectedVersionId] = useState<string>('')
  const [selectedSectionId, setSelectedSectionId] = useState<string>('')
  const [compareLeftId, setCompareLeftId] = useState<string>('')
  const [compareRightId, setCompareRightId] = useState<string>('')

  // Application tracking plain-text input
  const [trackingDraft, setTrackingDraft] = useState<string>('')

  const activeVersion: ResumeVersion | undefined =
    activeJob?.versions.find((v) => v.id === selectedVersionId) ||
    activeJob?.versions.find((v) => v.id === activeJob.finalVersionId) ||
    activeJob?.versions[activeJob.versions.length - 1]

  const activeSection: ResumeSectionContent | undefined =
    activeVersion?.sections.find((s) => s.id === selectedSectionId) || activeVersion?.sections[0]

  const isFocusedBuild = !jobsOpen && !fitmentOpen

  const toggleFocusBuild = () => {
    if (isFocusedBuild) {
      setJobsOpen(true)
      setFitmentOpen(true)
    } else {
      setJobsOpen(false)
      setFitmentOpen(false)
    }
  }

  // -------- Job Upload / Paste --------
  const handleUploadJdFile = async () => {
    if (!window.electron?.resume?.pickFiles) {
      setAddJobOpen(true)
      return
    }
    const res = await window.electron.resume.pickFiles({
      multiple: false,
      defaultPath: data.config.jobsFolder || data.config.baseFolder || undefined,
      title: 'Upload Job Description (.pdf, .docx, .md, .txt)',
    })
    if (!res?.success || res.canceled || !res.files.length) return
    const f = res.files[0]
    let storedPath = f.filePath
    let storedFileName = f.fileName
    if (data.config.jobsFolder && window.electron?.resume?.copyFileToFolder) {
      const copyRes = await window.electron.resume.copyFileToFolder({
        sourcePath: f.filePath,
        targetFolder: data.config.jobsFolder,
      })
      if (copyRes?.success && copyRes.filePath) {
        storedPath = copyRes.filePath
        storedFileName = copyRes.fileName || storedFileName
      }
    }
    const cleanName = storedFileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
    const newJob: JobOpportunity = {
      id: `JOB-${Date.now().toString().slice(-4)}`,
      company: cleanName.split(' ')[0] || 'Target Company',
      title: cleanName || 'Target Role',
      jdFileName: storedFileName,
      jdFilePath: storedPath,
      jdText: f.text,
      addedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      versions: [],
      trackingNotes: [],
    }
    updateData((prev) => ({ ...prev, jobs: [newJob, ...prev.jobs] }))
    setActiveJobId(newJob.id)
    notify(`Imported Job Description "${storedFileName}" into jobs.db.`)
  }

  const handleCreatePastedJob = () => {
    if (!newCompany.trim() || !newRole.trim() || !newJdText.trim()) {
      notify('Company, Role Title, and Job Description text are required.')
      return
    }
    const newJob: JobOpportunity = {
      id: `JOB-${Date.now().toString().slice(-4)}`,
      company: newCompany.trim(),
      title: newRole.trim(),
      location: newLocation.trim(),
      jdText: newJdText.trim(),
      addedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      versions: [],
      trackingNotes: [],
    }
    updateData((prev) => ({ ...prev, jobs: [newJob, ...prev.jobs] }))
    setActiveJobId(newJob.id)
    setAddJobOpen(false)
    setNewCompany('')
    setNewRole('')
    setNewLocation('')
    setNewJdText('')
    notify(`Added job opportunity "${newJob.company} — ${newJob.title}".`)
  }

  // -------- Fitment Analysis --------
  const applyFitmentJson = (parsed: any, promptName: string) => {
    if (!activeJob || !parsed || typeof parsed !== 'object') return false
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const fitment: FitmentAnalysis = {
      score: Math.max(0, Math.min(100, Number(parsed.score) || 75)),
      recommendation:
        parsed.recommendation === 'Strong Fit' ||
          parsed.recommendation === 'Moderate Fit' ||
          parsed.recommendation === 'Stretch'
          ? parsed.recommendation
          : 'Moderate Fit',
      analyzedAt: now,
      promptUsed: promptName,
      summary: String(parsed.summary || 'Fitment analysis completed.'),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps.map(String) : [],
      keywordsMatched: Array.isArray(parsed.keywordsMatched) ? parsed.keywordsMatched.map(String) : [],
      keywordsMissing: Array.isArray(parsed.keywordsMissing) ? parsed.keywordsMissing.map(String) : [],
      proceedConfirmed: Boolean(activeJob.fitment?.proceedConfirmed),
    }
    updateData((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === activeJob.id ? { ...j, fitment } : j)),
    }))
    notify(`Saved Fitment Analysis (${fitment.score}% — ${fitment.recommendation}).`)
    return true
  }

  const runFitment = async (modeOverride?: 'api' | 'chatview') => {
    if (!activeJob || !window.electron?.resume?.runAi) return
    const inst =
      data.instructions.find((i) => i.active && i.category === 'Fitment Analysis') || {
        name: 'Fitment Analyzer',
        promptText:
          'Return JSON: {score, recommendation, summary, strengths[], gaps[], keywordsMatched[], keywordsMissing[]}.',
      }
    const userPrompt = [
      `Target Job: ${activeJob.company} — ${activeJob.title}`,
      `\nJob Description:\n${activeJob.jdText}`,
      `\nMaster Experience Dataset:\n${JSON.stringify(data.masterDataset, null, 2)}`,
    ].join('\n')

    setIsRunningFitment(true)
    try {
      const res = await window.electron.resume.runAi({
        task: 'fitment',
        modeOverride,
        systemPrompt: inst.promptText,
        userPrompt,
      })
      if (!res.success) {
        notify(`Fitment run failed: ${res.error}`)
        return
      }
      if (res.mode === 'chatview') {
        setFitmentDrawer(true)
        notify('Fitment prompt sent to ChatView! Click "Pull Last ChatView Response" once ready.')
      } else if (res.parsedJson) {
        applyFitmentJson(res.parsedJson, inst.name)
      } else {
        setFitmentJsonDraft(res.rawText || '')
        setFitmentDrawer(true)
      }
    } finally {
      setIsRunningFitment(false)
    }
  }

  // -------- Resume Build --------
  const applyGeneratedResumeJson = (parsed: any, promptName: string) => {
    if (!activeJob || !parsed || !Array.isArray(parsed.sections)) {
      notify('Expected JSON with a "sections" array: [{ id, title, body }].')
      return false
    }
    const nextNum = activeJob.versions.length + 1
    const newVer: ResumeVersion = {
      id: `V${nextNum}`,
      label: `V${nextNum} — Tailored Draft`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      promptUsed: promptName,
      notes: String(parsed.notes || 'Generated from Master Experience Dataset'),
      sections: parsed.sections.map((s: any, idx: number) => ({
        id: s.id || `sec-${Date.now()}-${idx}`,
        title: String(s.title || `Section ${idx + 1}`),
        body: String(s.body || ''),
      })),
    }
    updateData((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === activeJob.id
          ? {
            ...j,
            versions: [...j.versions, newVer],
            finalVersionId: j.finalVersionId || newVer.id,
          }
          : j
      ),
    }))
    setSelectedVersionId(newVer.id)
    setSelectedSectionId(newVer.sections[0]?.id || '')
    notify(`Created resume version ${newVer.id}.`)
    return true
  }

  const runGenerateResume = async (modeOverride?: 'api' | 'chatview') => {
    if (!activeJob || !window.electron?.resume?.runAi) return
    const activeTpl = data.templates.find((t) => t.active) || data.templates[0]
    const inst =
      data.instructions.find((i) => i.active && i.category === 'Resume Generation') || {
        name: 'Resume Generator',
        promptText: 'Return JSON: { notes, sections: [{ id, title, body }] }.',
      }

    const userPrompt = [
      `Target Job: ${activeJob.company} — ${activeJob.title}`,
      activeTpl
        ? `Active Word Template: ${activeTpl.logicalName} (${activeTpl.fileName})${activeTpl.sectionsOrder?.length ? ' · Sections: ' + activeTpl.sectionsOrder.join(', ') : ''
        }`
        : '',
      `\nJob Description:\n${activeJob.jdText}`,
      `\nMaster Experience Dataset:\n${JSON.stringify(data.masterDataset, null, 2)}`,
    ].join('\n')

    setIsRunningBuild(true)
    try {
      const res = await window.electron.resume.runAi({
        task: 'generate-resume',
        modeOverride,
        systemPrompt: inst.promptText,
        userPrompt,
      })
      if (!res.success) {
        notify(`Resume generation failed: ${res.error}`)
        return
      }
      if (res.mode === 'chatview') {
        setBuildDrawer(true)
        notify('Resume generation prompt sent to ChatView! Pull or paste JSON below when done.')
      } else if (res.parsedJson) {
        applyGeneratedResumeJson(res.parsedJson, inst.name)
      } else {
        setBuildJsonDraft(res.rawText || '')
        setBuildDrawer(true)
      }
    } finally {
      setIsRunningBuild(false)
    }
  }

  const handleBranchVersion = (sourceVer?: ResumeVersion) => {
    if (!activeJob) return
    const nextNum = activeJob.versions.length + 1
    const baseSections: ResumeSectionContent[] = sourceVer
      ? sourceVer.sections.map((s) => ({ ...s }))
      : [
        {
          id: 's-sum',
          title: 'Professional Summary',
          body: data.masterDataset.candidate.summary || '',
        },
        ...data.masterDataset.collections.map((c, idx) => ({
          id: `s-${idx + 1}`,
          title: c.title,
          body: c.items
            .map(
              (it) =>
                `**${it.title}${it.subtitle ? ' — ' + it.subtitle : ''}${it.period ? ' (' + it.period + ')' : ''}**\n` +
                (it.bullets || []).filter(Boolean).map((b) => `- ${b}`).join('\n')
            )
            .join('\n\n'),
        })),
      ]

    const newVer: ResumeVersion = {
      id: `V${nextNum}`,
      label: sourceVer ? `V${nextNum} — Branched from ${sourceVer.id}` : `V${nextNum} — Draft from Master Dataset`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      parentVersionId: sourceVer?.id,
      sections: baseSections,
    }
    updateData((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === activeJob.id
          ? { ...j, versions: [...j.versions, newVer], finalVersionId: j.finalVersionId || newVer.id }
          : j
      ),
    }))
    setSelectedVersionId(newVer.id)
    setSelectedSectionId(newVer.sections[0]?.id || '')
    notify(`Created ${newVer.label}.`)
  }

  const handleExport = async (format: 'docx' | 'html') => {
    if (!activeJob || !activeVersion || !window.electron?.resume?.exportResume) {
      notify('Select or create a resume version before exporting.')
      return
    }
    const cand = data.masterDataset.candidate
    const contact = [cand.email, cand.phone, cand.location].filter(Boolean).join(' · ')
    const safeCompany = activeJob.company.replace(/[^a-zA-Z0-9]+/g, '_')
    const res = await window.electron.resume.exportResume({
      format,
      defaultFileName: `${cand.name || 'Hylifen'}_${safeCompany}_${activeVersion.id}.${format}`,
      candidateName: cand.name || data.config.candidateName || 'Hylifen',
      candidateContact: contact,
      jobTitle: activeJob.title,
      company: activeJob.company,
      sections: activeVersion.sections,
      exportFolder: data.config.exportFolder || undefined,
    })
    if (res?.success && res.filePath) {
      notify(`Exported ${format.toUpperCase()} to ${res.filePath}`)
    } else if (!res?.canceled) {
      notify(`Export failed: ${res?.error || 'Unknown error'}`)
    }
  }

  // -------- Application Tracking (Plain Free-Text Status Notes) --------
  const handleAddTrackingNote = () => {
    if (!activeJob || !trackingDraft.trim()) return
    const note = {
      id: `tn-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      text: trackingDraft.trim(),
    }
    updateData((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === activeJob.id ? { ...j, trackingNotes: [note, ...j.trackingNotes] } : j
      ),
    }))
    setTrackingDraft('')
    notify('Saved application status note.')
  }

  return (
    <>
      {/* Pipeline Stepper */}
      <div className="rw-stepper">
        <div className="rw-stepper-steps">
          <a href="#rw-sec-jobs" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-blue">1</span>
            <span>Job Opportunities ({data.jobs.length})</span>
          </a>
          <span className="rw-muted">→</span>
          <a href="#rw-sec-fitment" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-violet">2</span>
            <span>Fitment Analysis</span>
          </a>
          <span className="rw-muted">→</span>
          <a href="#rw-sec-build" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-emerald">3</span>
            <span>Resume Build</span>
          </a>
          <span className="rw-muted">→</span>
          <a href="#rw-sec-tracking" className="rw-step-pill" style={{ textDecoration: 'none' }}>
            <span className="rw-step-num is-amber">4</span>
            <span>Tracking</span>
          </a>
        </div>
        <button type="button" className="rw-btn rw-btn-focus-toggle" onClick={toggleFocusBuild}>
          {isFocusedBuild ? 'Expand Jobs & Fitment Panels' : 'Focus Resume Build (Collapse 1 & 2)'}
        </button>
      </div>

      {/* SECTION 1: Job Opportunities (Blue) */}
      <section id="rw-sec-jobs" className="rw-section rw-zone-input">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-blue">1</span>
            <h2 className="rw-section-title">Job Opportunities</h2>
            <span className="rw-badge rw-badge-blue">NeDB · jobs.db</span>
            {activeJob && (
              <span className="rw-badge rw-badge-emerald">
                Active: {activeJob.company} — {activeJob.title}
              </span>
            )}
          </div>
          <div className="rw-section-actions">
            {data.config.jobsFolder && (
              <button
                type="button"
                className="rw-btn"
                onClick={() => window.electron?.resume?.openFolderInExplorer?.(data.config.jobsFolder)}
                title={data.config.jobsFolder}
              >
                <ExternalLink size={13} />
                <span>Open Jobs Folder</span>
              </button>
            )}
            <button type="button" className="rw-btn" onClick={handleUploadJdFile}>
              <Upload size={13} />
              <span>Upload JD</span>
            </button>
            <button type="button" className="rw-btn rw-btn-primary" onClick={() => setAddJobOpen(true)}>
              <Plus size={13} />
              <span>Paste JD</span>
            </button>
            <button type="button" className="rw-btn rw-btn-toggle" onClick={() => setJobsOpen((v) => !v)}>
              {jobsOpen ? 'Collapse ▴' : 'Expand ▾'}
            </button>
          </div>
        </div>

        {!jobsOpen ? (
          <div className="rw-section-summary">
            <div>
              <strong>Selected Opportunity:</strong>{' '}
              {activeJob ? `${activeJob.company} — ${activeJob.title}` : 'None'}
            </div>
            <button type="button" className="rw-btn" onClick={() => setJobsOpen(true)}>
              Show Job List
            </button>
          </div>
        ) : (
          <div className="rw-section-body">
            <table className="rw-table">
              <thead>
                <tr>
                  <th>Company & Role</th>
                  <th>Fitment</th>
                  <th>Versions</th>
                  <th>Tracking Notes</th>
                  <th style={{ width: 120 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.jobs.map((job) => (
                  <tr
                    key={job.id}
                    className={activeJob?.id === job.id ? 'is-selected' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setActiveJobId(job.id)}
                  >
                    <td>
                      <strong>{job.company}</strong> — {job.title}
                      {job.location && <div className="rw-muted">{job.location}</div>}
                    </td>
                    <td>
                      <span className={`rw-badge ${job.fitment ? 'rw-badge-violet' : ''}`}>
                        {job.fitment ? `${job.fitment.score}% · ${job.fitment.recommendation}` : 'Not assessed'}
                      </span>
                    </td>
                    <td className="rw-muted">
                      {job.versions.length}v{job.finalVersionId ? ` (Final: ${job.finalVersionId})` : ''}
                    </td>
                    <td className="rw-muted">{job.trackingNotes.length} note(s)</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="rw-btn rw-btn-sm rw-btn-danger"
                        onClick={() => {
                          updateData((prev) => ({
                            ...prev,
                            jobs: prev.jobs.filter((x) => x.id !== job.id),
                          }))
                          notify(`Deleted job "${job.company}".`)
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {activeJob && (
              <div className="rw-card">
                <div className="rw-between" style={{ marginBottom: 6 }}>
                  <strong>Active Job Description ({activeJob.jdFileName || 'Pasted Text'})</strong>
                  <span className="rw-muted">Added {activeJob.addedAt}</span>
                </div>
                <textarea
                  className="rw-textarea"
                  style={{ minHeight: 82 }}
                  value={activeJob.jdText}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      jobs: prev.jobs.map((j) =>
                        j.id === activeJob.id ? { ...j, jdText: e.target.value } : j
                      ),
                    }))
                  }
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 2: Fitment Analysis (Violet) */}
      <section id="rw-sec-fitment" className="rw-section rw-zone-ai">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-violet">2</span>
            <h2 className="rw-section-title">Fitment Analysis</h2>
            {activeJob?.fitment && (
              <span className="rw-badge rw-badge-violet">
                {activeJob.fitment.score}% · {activeJob.fitment.recommendation}
              </span>
            )}
          </div>
          <div className="rw-section-actions">
            <button type="button" className="rw-btn" disabled={isRunningFitment || !activeJob} onClick={() => runFitment('chatview')}>
              <Send size={13} />
              <span>ChatView</span>
            </button>
            <button type="button" className="rw-btn rw-btn-violet" disabled={isRunningFitment || !activeJob} onClick={() => runFitment()}>
              <Sparkles size={13} />
              <span>{isRunningFitment ? 'Analyzing…' : 'Run Fitment'}</span>
            </button>
            <button type="button" className="rw-btn rw-btn-toggle" onClick={() => setFitmentOpen((v) => !v)}>
              {fitmentOpen ? 'Collapse ▴' : 'Expand ▾'}
            </button>
          </div>
        </div>

        {!fitmentOpen ? (
          <div className="rw-section-summary">
            <div>{activeJob?.fitment?.summary || 'No fitment analysis yet for this job.'}</div>
            <button type="button" className="rw-btn" onClick={() => setFitmentOpen(true)}>
              Show Analysis
            </button>
          </div>
        ) : (
          <div className="rw-section-body">
            {fitmentDrawer && (
              <div className="rw-card">
                <div className="rw-between" style={{ marginBottom: 6 }}>
                  <strong>Import Fitment JSON Response</strong>
                  <button
                    type="button"
                    className="rw-btn rw-btn-sm"
                    onClick={async () => {
                      const res = await window.electron?.resume?.pullChatViewResponse()
                      if (res?.success) {
                        setFitmentJsonDraft(res.parsedJson ? JSON.stringify(res.parsedJson, null, 2) : res.rawText || '')
                      } else {
                        notify(res?.error || 'No recent ChatView reply found.')
                      }
                    }}
                  >
                    Pull Last ChatView Response
                  </button>
                </div>
                <textarea
                  className="rw-textarea rw-mono"
                  value={fitmentJsonDraft}
                  onChange={(e) => setFitmentJsonDraft(e.target.value)}
                  placeholder='Paste fitment JSON or click "Pull Last ChatView Response"...'
                />
                <div className="rw-row" style={{ marginTop: 8, justifyContent: 'flex-end' }}>
                  <button type="button" className="rw-btn rw-btn-sm" onClick={() => setFitmentDrawer(false)}>Cancel</button>
                  <button
                    type="button"
                    className="rw-btn rw-btn-sm rw-btn-violet"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(
                          fitmentJsonDraft.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
                        )
                        if (applyFitmentJson(parsed, 'ChatView Fitment Import')) {
                          setFitmentDrawer(false)
                          setFitmentJsonDraft('')
                        }
                      } catch (err: any) {
                        notify(`Invalid JSON: ${err?.message}`)
                      }
                    }}
                  >
                    Apply Fitment JSON
                  </button>
                </div>
              </div>
            )}

            {activeJob?.fitment ? (
              <div className="rw-card">
                <p style={{ margin: '0 0 10px' }}>{activeJob.fitment.summary}</p>
                <div className="rw-grid-2">
                  <div>
                    <strong>Key Strengths</strong>
                    <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                      {activeJob.fitment.strengths.map((s, i) => (
                        <li key={i} style={{ marginBottom: 4 }}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <strong>Gaps / Watchouts</strong>
                    <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                      {activeJob.fitment.gaps.map((g, i) => (
                        <li key={i} style={{ marginBottom: 4 }}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="rw-between" style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--rw-border)' }}>
                  <div className="rw-row">
                    {activeJob.fitment.keywordsMatched.map((k, i) => (
                      <span key={i} className="rw-badge rw-badge-emerald">✓ {k}</span>
                    ))}
                    {activeJob.fitment.keywordsMissing.map((k, i) => (
                      <span key={i} className="rw-badge rw-badge-amber">! {k}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`rw-btn ${activeJob.fitment.proceedConfirmed ? 'rw-btn-emerald' : 'rw-btn-primary'}`}
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        jobs: prev.jobs.map((j) =>
                          j.id === activeJob.id && j.fitment
                            ? { ...j, fitment: { ...j.fitment, proceedConfirmed: !j.fitment.proceedConfirmed } }
                            : j
                        ),
                      }))
                    }
                  >
                    <CheckCircle2 size={13} />
                    <span>{activeJob.fitment.proceedConfirmed ? 'Proceed Confirmed' : 'Confirm Proceed to Build'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rw-card rw-muted">
                Click <strong>Run Fitment</strong> (Direct API) or <strong>ChatView</strong> to evaluate Hylifen’s Master Experience Dataset against this Job Description.
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 3: Resume Build (Emerald) */}
      <section id="rw-sec-build" className="rw-section rw-zone-output">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-emerald">3</span>
            <h2 className="rw-section-title">Resume Build</h2>
            {activeJob && <span className="rw-badge rw-badge-emerald">{activeJob.versions.length} version(s)</span>}
          </div>
          <div className="rw-section-actions">
            <div className="rw-tabs">
              <button
                type="button"
                className={`rw-tab-btn ${buildTab === 'workbench' ? 'is-active' : ''}`}
                onClick={() => setBuildTab('workbench')}
              >
                Workbench
              </button>
              <button
                type="button"
                className={`rw-tab-btn ${buildTab === 'versions' ? 'is-active' : ''}`}
                onClick={() => setBuildTab('versions')}
              >
                Versions & Compare
              </button>
              <button
                type="button"
                className={`rw-tab-btn ${buildTab === 'export' ? 'is-active' : ''}`}
                onClick={() => setBuildTab('export')}
              >
                Final Preview & Export
              </button>
            </div>
          </div>
        </div>

        <div className="rw-section-body">
          {/* Action bar */}
          <div className="rw-between">
            <div className="rw-row">
              {activeJob && activeJob.versions.length > 0 && (
                <select
                  className="rw-select"
                  style={{ width: 240, height: 31, padding: '0 8px' }}
                  value={activeVersion?.id || ''}
                  onChange={(e) => {
                    setSelectedVersionId(e.target.value)
                    const v = activeJob.versions.find((x) => x.id === e.target.value)
                    setSelectedSectionId(v?.sections[0]?.id || '')
                  }}
                >
                  {activeJob.versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} {activeJob.finalVersionId === v.id ? '★ Final' : ''}
                    </option>
                  ))}
                </select>
              )}
              <button type="button" className="rw-btn" disabled={!activeJob} onClick={() => handleBranchVersion(activeVersion)}>
                <GitBranch size={13} />
                <span>{activeVersion ? `Branch from ${activeVersion.id}` : 'Draft from Master'}</span>
              </button>
            </div>
            <div className="rw-row">
              <button type="button" className="rw-btn" onClick={() => setBuildDrawer((s) => !s)}>
                <Download size={13} />
                <span>Import JSON</span>
              </button>
              <button type="button" className="rw-btn" disabled={isRunningBuild || !activeJob} onClick={() => runGenerateResume('chatview')}>
                <Send size={13} />
                <span>Generate via ChatView</span>
              </button>
              <button type="button" className="rw-btn rw-btn-emerald" disabled={isRunningBuild || !activeJob} onClick={() => runGenerateResume()}>
                <Sparkles size={13} />
                <span>{isRunningBuild ? 'Generating…' : 'Generate Version (AI)'}</span>
              </button>
            </div>
          </div>

          {buildDrawer && (
            <div className="rw-card">
              <div className="rw-between" style={{ marginBottom: 6 }}>
                <strong>Import Generated Resume JSON</strong>
                <button
                  type="button"
                  className="rw-btn rw-btn-sm"
                  onClick={async () => {
                    const res = await window.electron?.resume?.pullChatViewResponse()
                    if (res?.success) {
                      setBuildJsonDraft(res.parsedJson ? JSON.stringify(res.parsedJson, null, 2) : res.rawText || '')
                    } else {
                      notify(res?.error || 'No recent ChatView reply found.')
                    }
                  }}
                >
                  Pull Last ChatView Response
                </button>
              </div>
              <textarea
                className="rw-textarea rw-mono"
                value={buildJsonDraft}
                onChange={(e) => setBuildJsonDraft(e.target.value)}
                placeholder='{"notes": "...", "sections": [{"id":"s1","title":"Summary","body":"..."}]}'
              />
              <div className="rw-row" style={{ marginTop: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="rw-btn rw-btn-sm" onClick={() => setBuildDrawer(false)}>Cancel</button>
                <button
                  type="button"
                  className="rw-btn rw-btn-sm rw-btn-emerald"
                  onClick={() => {
                    try {
                      const parsed = JSON.parse(
                        buildJsonDraft.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
                      )
                      if (applyGeneratedResumeJson(parsed, 'ChatView Resume Import')) {
                        setBuildDrawer(false)
                        setBuildJsonDraft('')
                      }
                    } catch (err: any) {
                      notify(`Invalid JSON: ${err?.message}`)
                    }
                  }}
                >
                  Create Version from JSON
                </button>
              </div>
            </div>
          )}

          {/* Sub-tab 1: 3-Panel Workbench */}
          {buildTab === 'workbench' && (
            activeVersion && activeJob ? (
              <div className="rw-workbench-grid">
                {/* Left: Sections list */}
                <div className="rw-card" style={{ padding: 10 }}>
                  <div className="rw-between" style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: 12 }}>Sections</strong>
                    <button
                      type="button"
                      className="rw-btn rw-btn-sm"
                      onClick={() => {
                        const newSec: ResumeSectionContent = {
                          id: `s-${Date.now()}`,
                          title: 'New Section',
                          body: '- Add tailored highlight here.',
                        }
                        updateData((prev) => ({
                          ...prev,
                          jobs: prev.jobs.map((j) =>
                            j.id === activeJob.id
                              ? {
                                ...j,
                                versions: j.versions.map((v) =>
                                  v.id === activeVersion.id
                                    ? { ...v, sections: [...v.sections, newSec] }
                                    : v
                                ),
                              }
                              : j
                          ),
                        }))
                        setSelectedSectionId(newSec.id)
                      }}
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                  <div className="rw-sidebar-nav">
                    {activeVersion.sections.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        className={`rw-sidebar-link ${activeSection?.id === sec.id ? 'is-active' : ''}`}
                        onClick={() => setSelectedSectionId(sec.id)}
                      >
                        <span>{sec.title}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Middle: Section Editor */}
                <div className="rw-card">
                  {activeSection ? (
                    <>
                      <div className="rw-field" style={{ marginBottom: 8 }}>
                        <label>Section Title</label>
                        <input
                          className="rw-input"
                          value={activeSection.title}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              jobs: prev.jobs.map((j) =>
                                j.id === activeJob.id
                                  ? {
                                    ...j,
                                    versions: j.versions.map((v) =>
                                      v.id === activeVersion.id
                                        ? {
                                          ...v,
                                          sections: v.sections.map((s) =>
                                            s.id === activeSection.id ? { ...s, title: e.target.value } : s
                                          ),
                                        }
                                        : v
                                    ),
                                  }
                                  : j
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="rw-field">
                        <label>Content (Markdown bullets & **bold** supported)</label>
                        <textarea
                          className="rw-textarea"
                          style={{ minHeight: 240 }}
                          value={activeSection.body}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              jobs: prev.jobs.map((j) =>
                                j.id === activeJob.id
                                  ? {
                                    ...j,
                                    versions: j.versions.map((v) =>
                                      v.id === activeVersion.id
                                        ? {
                                          ...v,
                                          sections: v.sections.map((s) =>
                                            s.id === activeSection.id ? { ...s, body: e.target.value } : s
                                          ),
                                        }
                                        : v
                                    ),
                                  }
                                  : j
                              ),
                            }))
                          }
                        />
                      </div>
                    </>
                  ) : (
                    <div className="rw-muted">Select a section to edit.</div>
                  )}
                </div>

                {/* Right: Live Formatted Preview */}
                <div className="rw-resume-paper">
                  <h1>{data.masterDataset.candidate.name || 'Hylifen'}</h1>
                  <div className="rw-muted" style={{ marginBottom: 10 }}>
                    {[data.masterDataset.candidate.email, data.masterDataset.candidate.location].filter(Boolean).join(' · ')}
                  </div>
                  {activeVersion.sections.map((sec) => (
                    <div key={sec.id}>
                      <h2>{sec.title}</h2>
                      <div style={{ whiteSpace: 'pre-wrap', fontSize: 12.5, lineHeight: 1.5 }}>{sec.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rw-card rw-muted">
                No resume versions yet for this job. Click <strong>Draft from Master</strong> or <strong>Generate Version (AI)</strong> to create V1.
              </div>
            )
          )}

          {/* Sub-tab 2: Versions & Side-by-Side Compare */}
          {buildTab === 'versions' && activeJob && (
            <div className="rw-card">
              <table className="rw-table" style={{ marginBottom: 12 }}>
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Created</th>
                    <th>Notes</th>
                    <th style={{ width: 220 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activeJob.versions.map((v) => (
                    <tr key={v.id} className={activeJob.finalVersionId === v.id ? 'is-selected' : ''}>
                      <td>
                        <strong>{v.label}</strong>{' '}
                        {activeJob.finalVersionId === v.id && (
                          <span className="rw-badge rw-badge-emerald">Final</span>
                        )}
                      </td>
                      <td className="rw-muted">{v.createdAt}</td>
                      <td className="rw-muted">{v.notes || '—'}</td>
                      <td>
                        <div className="rw-row">
                          <button
                            type="button"
                            className="rw-btn rw-btn-sm"
                            onClick={() => {
                              updateData((prev) => ({
                                ...prev,
                                jobs: prev.jobs.map((j) =>
                                  j.id === activeJob.id ? { ...j, finalVersionId: v.id } : j
                                ),
                              }))
                              notify(`Marked ${v.id} as Final version.`)
                            }}
                          >
                            Set Final
                          </button>
                          <button type="button" className="rw-btn rw-btn-sm" onClick={() => handleBranchVersion(v)}>
                            Branch
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {activeJob.versions.length >= 2 && (
                <>
                  <div className="rw-grid-2" style={{ marginBottom: 8 }}>
                    <select
                      className="rw-select"
                      value={compareLeftId || activeJob.versions[0].id}
                      onChange={(e) => setCompareLeftId(e.target.value)}
                    >
                      {activeJob.versions.map((v) => (
                        <option key={v.id} value={v.id}>{v.label}</option>
                      ))}
                    </select>
                    <select
                      className="rw-select"
                      value={compareRightId || activeJob.versions[activeJob.versions.length - 1].id}
                      onChange={(e) => setCompareRightId(e.target.value)}
                    >
                      {activeJob.versions.map((v) => (
                        <option key={v.id} value={v.id}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="rw-grid-2">
                    {[
                      activeJob.versions.find((v) => v.id === (compareLeftId || activeJob.versions[0].id)),
                      activeJob.versions.find(
                        (v) => v.id === (compareRightId || activeJob.versions[activeJob.versions.length - 1].id)
                      ),
                    ].map((ver, idx) => (
                      <div key={idx} className="rw-resume-paper">
                        <strong>{ver?.label}</strong>
                        {ver?.sections.map((s) => (
                          <div key={s.id}>
                            <h2>{s.title}</h2>
                            <div style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{s.body}</div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Sub-tab 3: Final Preview & Real DOCX / HTML Export */}
          {buildTab === 'export' && (
            <div className="rw-card">
              <div className="rw-between" style={{ marginBottom: 12 }}>
                <div>
                  <strong>Final Export Preview</strong>{' '}
                  {activeVersion && <span className="rw-badge rw-badge-emerald">{activeVersion.label}</span>}
                </div>
                <div className="rw-row">
                  <button type="button" className="rw-btn" disabled={!activeVersion} onClick={() => handleExport('html')}>
                    <FileDown size={13} />
                    <span>Export Print HTML</span>
                  </button>
                  <button type="button" className="rw-btn rw-btn-emerald" disabled={!activeVersion} onClick={() => handleExport('docx')}>
                    <FileDown size={13} />
                    <span>Export Word (.docx)</span>
                  </button>
                </div>
              </div>
              {activeVersion ? (
                <div className="rw-resume-paper">
                  <h1>{data.masterDataset.candidate.name || 'Hylifen'}</h1>
                  <div className="rw-muted" style={{ marginBottom: 12 }}>
                    {[
                      data.masterDataset.candidate.email,
                      data.masterDataset.candidate.phone,
                      data.masterDataset.candidate.location,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  {activeVersion.sections.map((sec) => (
                    <div key={sec.id}>
                      <h2>{sec.title}</h2>
                      <div style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.55 }}>{sec.body}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rw-muted">Create a resume version first to preview and export.</div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: Application Tracking — Plain Free-Text Status Notes (Amber) */}
      <section id="rw-sec-tracking" className="rw-section rw-zone-track">
        <div className="rw-section-head">
          <div className="rw-section-title-row">
            <span className="rw-step-num is-amber">4</span>
            <h2 className="rw-section-title">Application Tracking</h2>
            <span className="rw-badge rw-badge-amber">
              {activeJob?.trackingNotes.length || 0} status note(s)
            </span>
          </div>
          <div className="rw-section-actions">
            <button type="button" className="rw-btn rw-btn-toggle" onClick={() => setTrackingOpen((v) => !v)}>
              {trackingOpen ? 'Collapse ▴' : 'Expand ▾'}
            </button>
          </div>
        </div>

        {trackingOpen && activeJob && (
          <div className="rw-section-body">
            <div className="rw-card">
              <div className="rw-field">
                <label>Add Free-Text Status Update</label>
                <textarea
                  className="rw-textarea"
                  style={{ minHeight: 68 }}
                  value={trackingDraft}
                  onChange={(e) => setTrackingDraft(e.target.value)}
                  placeholder="Record recruiter updates, interview notes, follow-up dates, or outcome..."
                />
              </div>
              <div className="rw-row" style={{ marginTop: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="rw-btn rw-btn-primary" onClick={handleAddTrackingNote}>
                  Add Status Note
                </button>
              </div>
            </div>

            {activeJob.trackingNotes.map((note) => (
              <div key={note.id} className="rw-card">
                <div className="rw-between" style={{ marginBottom: 4 }}>
                  <span className="rw-badge rw-badge-amber">{note.createdAt}</span>
                  <button
                    type="button"
                    className="rw-btn rw-btn-sm rw-btn-danger"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        jobs: prev.jobs.map((j) =>
                          j.id === activeJob.id
                            ? { ...j, trackingNotes: j.trackingNotes.filter((n) => n.id !== note.id) }
                            : j
                        ),
                      }))
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{note.text}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Paste New Job Description Modal */}
      {addJobOpen && (
        <div className="rw-modal-overlay" onClick={() => setAddJobOpen(false)}>
          <div className="rw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal-head">
              <strong>Add Job Opportunity (Paste Description)</strong>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setAddJobOpen(false)}>Close</button>
            </div>
            <div className="rw-modal-body">
              <div className="rw-grid-3">
                <div className="rw-field">
                  <label>Company</label>
                  <input className="rw-input" value={newCompany} onChange={(e) => setNewCompany(e.target.value)} />
                </div>
                <div className="rw-field">
                  <label>Role Title</label>
                  <input className="rw-input" value={newRole} onChange={(e) => setNewRole(e.target.value)} />
                </div>
                <div className="rw-field">
                  <label>Location (Optional)</label>
                  <input className="rw-input" value={newLocation} onChange={(e) => setNewLocation(e.target.value)} />
                </div>
              </div>
              <div className="rw-field">
                <label>Job Description Text</label>
                <textarea
                  className="rw-textarea"
                  style={{ minHeight: 190 }}
                  value={newJdText}
                  onChange={(e) => setNewJdText(e.target.value)}
                  placeholder="Paste full job description here..."
                />
              </div>
            </div>
            <div className="rw-modal-foot">
              <button type="button" className="rw-btn" onClick={() => setAddJobOpen(false)}>Cancel</button>
              <button type="button" className="rw-btn rw-btn-primary" onClick={handleCreatePastedJob}>
                Add Opportunity
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default CreationModule
