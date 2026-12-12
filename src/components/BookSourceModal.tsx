import React, { useState, useEffect } from 'react'
import {
  Plus,
  Trash2,
  CheckCircle2,
  X,
  Pencil,
  Check,
  Folder,
  FolderOpen,
  LayoutDashboard
} from 'lucide-react'
import { BookSource } from '../types/electron'

interface BookSourceModalProps {
  isOpen: boolean
  sources: BookSource[]
  activeSourceId: string
  onClose: () => void
  onSelectSource: (sourceId: string) => void
  onSaveSources: (sources: BookSource[], newActiveId?: string) => Promise<void>
  onNotify: (msg: string) => void
}

export const BookSourceModal: React.FC<BookSourceModalProps> = ({
  isOpen,
  sources,
  activeSourceId,
  onClose,
  onSelectSource,
  onSaveSources,
  onNotify,
}) => {
  const displaySources = React.useMemo(() => {
    const list = [...sources]
    const hasDefault = list.some((s) => s.id === 'local-folder' || s.isPreset)
    if (!hasDefault && list.length === 0) {
      list.push({
        id: 'local-folder',
        name: 'Resume Workspace Folder',
        url: '',
        isPreset: true,
        isLocal: true,
        isUI: false,
      })
    }
    if (!list.some((s) => s.isUI || s.id === 'resume-ui')) {
      list.push({
        id: 'resume-ui',
        name: 'UI',
        url: 'resume-ui://app/index.html',
        isPreset: true,
        isLocal: false,
        isUI: true,
      })
    }
    return list.map((s) =>
      s.isUI || s.id === 'resume-ui'
        ? {
            ...s,
            isPreset: true,
            isLocal: false,
            isUI: true,
            url: 'resume-ui://app/index.html',
          }
        : {
            ...s,
            isLocal: true,
            isUI: false,
          }
    )
  }, [sources])

  const [newName, setNewName] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editUrl, setEditUrl] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  // Listen for Escape key to close modal
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleStartEdit = (source: BookSource) => {
    setEditingId(source.id)
    setEditName(source.name)
    setEditUrl(source.url)
    setEditError(null)
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditName('')
    setEditUrl('')
    setEditError(null)
  }

  const handleBrowseEditFolder = async () => {
    if (window.electron?.selectFolder) {
      const selected = await window.electron.selectFolder(editUrl || undefined)
      if (selected) {
        setEditUrl(selected)
      }
    }
  }

  const handleBrowseNewFolder = async () => {
    if (window.electron?.selectFolder) {
      const selected = await window.electron.selectFolder(newUrl || undefined)
      if (selected) {
        setNewUrl(selected)
        if (!newName.trim()) {
          const parts = selected.split(/[\/\\]/).filter(Boolean)
          setNewName(parts[parts.length - 1] || 'RFP Folder')
        }
      }
    }
  }

  const handleSaveEdit = async (sourceId: string) => {
    setEditError(null)
    const cleanName = editName.trim()
    const cleanUrl = editUrl.trim()

    if (!cleanName) {
      setEditError('Name cannot be empty.')
      return
    }

    if (!cleanUrl) {
      setEditError('Folder path cannot be empty.')
      return
    }

    if (displaySources.some((s) => s.id !== sourceId && s.name.toLowerCase() === cleanName.toLowerCase())) {
      setEditError('Another folder with this name already exists.')
      return
    }

    setIsSavingEdit(true)
    try {
      const updatedSources = displaySources.map((s) =>
        s.id === sourceId
          ? {
              ...s,
              name: cleanName,
              url: cleanUrl,
              isLocal: true,
            }
          : s
      )
      await onSaveSources(updatedSources, activeSourceId)
      onNotify(`✏️ Updated "${cleanName}" folder.`)
      setEditingId(null)
    } catch (err: any) {
      setEditError(err.message || 'Failed to save changes.')
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const cleanName = newName.trim()
    const cleanUrl = newUrl.trim()

    if (!cleanName) {
      setErrorMsg('Please enter a name.')
      return
    }

    if (!cleanUrl) {
      setErrorMsg('Please select a folder on your computer.')
      return
    }

    if (displaySources.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
      setErrorMsg('A workspace folder with this name already exists.')
      return
    }

    setIsSubmitting(true)
    try {
      const newSource: BookSource = {
        id: `folder-${Date.now()}`,
        name: cleanName,
        url: cleanUrl,
        isPreset: false,
        isLocal: true,
      }
      const updated = [...displaySources, newSource]
      await onSaveSources(updated, newSource.id)
      onNotify(`📁 Added workspace folder: "${cleanName}"`)
      setNewName('')
      setNewUrl('')
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add folder.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteSource = async (sourceId: string, sourceName: string) => {
    if (displaySources.length <= 1) {
      setErrorMsg('At least one workspace folder must remain configured.')
      return
    }

    const nextSources = displaySources.filter((s) => s.id !== sourceId)
    const nextActiveId = activeSourceId === sourceId ? nextSources[0].id : activeSourceId

    try {
      await onSaveSources(nextSources, nextActiveId)
      onNotify(`🗑️ Removed folder "${sourceName}".`)
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete folder.')
    }
  }

  return (
    <div className="wb-modal-backdrop" onClick={onClose}>
      <div className="wb-modal-card wb-book-source-modal" onClick={(e) => e.stopPropagation()}>
        <div className="wb-modal-header">
          <div className="header-title-group">
            <Folder className="wb-modal-icon text-cyan" size={20} />
            <h3>Configure Workspace Sources & Folders</h3>
          </div>
          <button className="wb-modal-close-btn" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        <div className="wb-modal-body">
          <p className="wb-modal-description">
            Manage local folders and the built-in Resume Workbench UI for resumes, documents, and reference material.
          </p>

          {errorMsg && <div className="wb-modal-error">{errorMsg}</div>}

          {/* Sources List */}
          <div className="wb-source-list">
            {displaySources.map((source) => {
              const isActive = source.id === activeSourceId
              const isEditing = editingId === source.id
              const isUI = Boolean(source.isUI || source.id === 'resume-ui')

              return (
                <div
                  key={source.id}
                  className={`wb-source-item ${isActive ? 'active' : ''} ${isEditing ? 'editing' : ''}`}
                >
                  {isEditing ? (
                    <div className="wb-source-edit-form">
                      <div className="edit-form-inputs">
                        <div className="form-group">
                          <label>Folder Label:</label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="e.g. RFP Q1 Documents"
                            className="wb-modal-input"
                          />
                        </div>

                        <div className="form-group">
                          <label>Folder Path:</label>
                          <div className="folder-input-row">
                            <input
                              type="text"
                              value={editUrl}
                              onChange={(e) => setEditUrl(e.target.value)}
                              placeholder="/path/to/rfp-documents"
                              className="wb-modal-input"
                            />
                            <button
                              type="button"
                              className="browse-folder-btn"
                              onClick={handleBrowseEditFolder}
                              title="Browse Folder"
                            >
                              <FolderOpen size={14} />
                              <span>Browse</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {editError && <div className="wb-modal-error">{editError}</div>}

                      <div className="edit-form-actions">
                        <button
                          type="button"
                          className="wb-btn-primary wb-btn-sm"
                          onClick={() => handleSaveEdit(source.id)}
                          disabled={isSavingEdit}
                        >
                          <Check size={14} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          className="wb-btn-secondary wb-btn-sm"
                          onClick={handleCancelEdit}
                          disabled={isSavingEdit}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="source-info" onClick={() => onSelectSource(source.id)}>
                        {isUI ? (
                          <LayoutDashboard size={18} className="source-icon text-emerald" />
                        ) : (
                          <Folder size={18} className="source-icon text-cyan" />
                        )}
                        <div className="source-meta">
                          <span className="source-name">
                            {source.name}
                            {isActive && <span className="active-badge">Active</span>}
                            {isUI ? (
                              <span className="preset-badge">Built-in App UI</span>
                            ) : (
                              source.isPreset && <span className="preset-badge">Default</span>
                            )}
                          </span>
                          <span className="source-url" title={source.url}>
                            {isUI
                              ? 'Embedded Resume Workbench Screens'
                              : source.url || '(Documents Directory)'}
                          </span>
                        </div>
                      </div>

                      <div className="source-actions">
                        {!isActive && (
                          <button
                            type="button"
                            className="select-source-btn"
                            onClick={() => onSelectSource(source.id)}
                            title={isUI ? 'Switch to Resume Workbench UI' : 'Switch to this folder'}
                          >
                            <CheckCircle2 size={16} />
                            <span>Select</span>
                          </button>
                        )}
                        {!isUI && (
                          <button
                            type="button"
                            className="edit-source-btn"
                            onClick={() => handleStartEdit(source)}
                            title="Edit folder"
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                        {!source.isPreset && !isUI && (
                          <button
                            type="button"
                            className="delete-source-btn"
                            onClick={() => handleDeleteSource(source.id, source.name)}
                            title="Delete folder source"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>

          {/* Add New Folder Form */}
          <div className="wb-add-source-section">
            <h4>Add New Workspace Folder</h4>
            <form onSubmit={handleAddSource} className="wb-add-source-form">
              <div className="form-group">
                <label>Folder Label:</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Project RFP Tender 2026"
                  className="wb-modal-input"
                />
              </div>

              <div className="form-group">
                <label>Folder Directory:</label>
                <div className="folder-input-row">
                  <input
                    type="text"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="/home/user/documents/rfp"
                    className="wb-modal-input"
                  />
                  <button
                    type="button"
                    className="browse-folder-btn"
                    onClick={handleBrowseNewFolder}
                    title="Browse Directory"
                  >
                    <FolderOpen size={14} />
                    <span>Browse</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="wb-btn-primary add-submit-btn"
                disabled={isSubmitting}
              >
                <Plus size={16} />
                <span>{isSubmitting ? 'Adding...' : 'Add Workspace Folder'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BookSourceModal
