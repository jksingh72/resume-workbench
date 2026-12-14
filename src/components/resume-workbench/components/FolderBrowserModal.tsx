import React, { useEffect, useState, useCallback } from 'react'
import {
  Folder,
  FolderOpen,
  FolderPlus,
  ArrowUp,
  Eye,
  EyeOff,
  Check,
  ExternalLink,
  HardDrive,
} from 'lucide-react'
import type { SystemRootItem } from '../../../types/electron'

interface FolderBrowserModalProps {
  isOpen: boolean
  title: string
  initialPath?: string
  onSelect: (folderPath: string) => void
  onClose: () => void
}

export const FolderBrowserModal: React.FC<FolderBrowserModalProps> = ({
  isOpen,
  title,
  initialPath,
  onSelect,
  onClose,
}) => {
  const [currentPath, setCurrentPath] = useState<string>(initialPath || '')
  const [pathInput, setPathInput] = useState<string>(initialPath || '')
  const [parentPath, setParentPath] = useState<string | null>(null)
  const [directories, setDirectories] = useState<Array<{ name: string; path: string; isHidden: boolean }>>([])
  const [showHidden, setShowHidden] = useState<boolean>(true)
  const [roots, setRoots] = useState<SystemRootItem[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [newFolderMode, setNewFolderMode] = useState<boolean>(false)
  const [newFolderName, setNewFolderName] = useState<string>('')

  const loadDirectory = useCallback(async (targetPath?: string, hiddenFlag?: boolean) => {
    if (!window.electron?.resume?.listDirs) {
      setError('Directory browser requires the Electron desktop app.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await window.electron.resume.listDirs({
        dirPath: targetPath,
        showHidden: hiddenFlag ?? showHidden,
      })
      if (!res?.success) {
        setError(res?.error || 'Unable to read directory.')
        return
      }
      setCurrentPath(res.currentPath)
      setPathInput(res.currentPath)
      setParentPath(res.parentPath)
      setDirectories(res.directories || [])
    } catch (err: any) {
      setError(err?.message || 'Failed reading directory.')
    } finally {
      setLoading(false)
    }
  }, [showHidden])

  useEffect(() => {
    if (!isOpen) return
    setNewFolderMode(false)
    setNewFolderName('')
    loadDirectory(initialPath || undefined, showHidden)
    window.electron?.getSystemRoots?.().then((res) => {
      if (res?.success && Array.isArray(res.roots)) {
        setRoots(res.roots)
      }
    }).catch(() => {})
  }, [isOpen, initialPath]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleToggleHidden = () => {
    const next = !showHidden
    setShowHidden(next)
    loadDirectory(currentPath, next)
  }

  const handleCreateSubfolder = async () => {
    const name = newFolderName.trim()
    if (!name || !currentPath) return
    const sep = currentPath.includes('\\') && !currentPath.includes('/') ? '\\' : '/'
    const fullNewPath = `${currentPath.replace(/[\\/]+$/, '')}${sep}${name}`
    const res = await window.electron?.resume?.ensureFolder?.(fullNewPath)
    if (res?.success) {
      setNewFolderMode(false)
      setNewFolderName('')
      await loadDirectory(fullNewPath, showHidden)
    } else {
      setError(res?.error || 'Could not create folder.')
    }
  }

  const handleUseNativeDialog = async () => {
    if (!window.electron?.selectFolder) return
    const picked = await window.electron.selectFolder(currentPath || undefined)
    if (picked) {
      onSelect(picked)
      onClose()
    }
  }

  return (
    <div className="rw-modal-overlay" onClick={onClose}>
      <div className="rw-modal" style={{ maxWidth: 740, maxHeight: '86%' }} onClick={(e) => e.stopPropagation()}>
        <div className="rw-modal-head">
          <div className="rw-row">
            <FolderOpen size={16} style={{ color: '#2563eb' }} />
            <strong>{title}</strong>
          </div>
          <div className="rw-row">
            <button
              type="button"
              className="rw-btn rw-btn-sm"
              onClick={handleUseNativeDialog}
              title="Open OS native folder picker dialog"
            >
              <ExternalLink size={12} />
              <span>System Dialog…</span>
            </button>
            <button type="button" className="rw-btn rw-btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="rw-modal-body" style={{ gap: 10 }}>
          {/* Quick System Roots */}
          {roots.length > 0 && (
            <div className="rw-row" style={{ gap: 6 }}>
              {roots.map((r) => (
                <button
                  key={r.path}
                  type="button"
                  className={`rw-btn rw-btn-sm ${currentPath === r.path ? 'rw-btn-primary' : ''}`}
                  onClick={() => loadDirectory(r.path, showHidden)}
                >
                  <HardDrive size={11} />
                  <span>{r.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Path Bar + Up + Show Hidden Toggle */}
          <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
            <button
              type="button"
              className="rw-btn"
              disabled={!parentPath}
              onClick={() => parentPath && loadDirectory(parentPath, showHidden)}
              title="Go up one folder"
            >
              <ArrowUp size={13} />
              <span>Up</span>
            </button>
            <input
              className="rw-input rw-mono"
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadDirectory(pathInput, showHidden)
              }}
              placeholder="Enter folder path (including hidden folders like ~/.config)"
            />
            <button type="button" className="rw-btn" onClick={() => loadDirectory(pathInput, showHidden)}>
              Go
            </button>
          </div>

          {/* Controls row: Show Hidden Folders + New Folder */}
          <div className="rw-between">
            <label
              className="rw-row"
              style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: 'var(--rw-text)' }}
            >
              <input
                type="checkbox"
                checked={showHidden}
                onChange={handleToggleHidden}
              />
              {showHidden ? <Eye size={13} style={{ color: '#2563eb' }} /> : <EyeOff size={13} />}
              <span>Show Hidden Folders (dotfiles like .config, .local)</span>
            </label>

            <button
              type="button"
              className="rw-btn rw-btn-sm"
              onClick={() => setNewFolderMode((v) => !v)}
            >
              <FolderPlus size={12} />
              <span>New Folder</span>
            </button>
          </div>

          {newFolderMode && (
            <div className="rw-row" style={{ flexWrap: 'nowrap' }}>
              <input
                className="rw-input"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateSubfolder()
                }}
                placeholder="New folder name (can start with '.' for hidden folder)"
                autoFocus
              />
              <button type="button" className="rw-btn rw-btn-primary rw-btn-sm" onClick={handleCreateSubfolder}>
                Create
              </button>
              <button type="button" className="rw-btn rw-btn-sm" onClick={() => setNewFolderMode(false)}>
                Cancel
              </button>
            </div>
          )}

          {error && <div className="rw-badge rw-badge-red">{error}</div>}

          {/* Folder List */}
          <div
            style={{
              border: '1px solid var(--rw-border)',
              borderRadius: 7,
              background: 'var(--rw-bg)',
              maxHeight: 280,
              minHeight: 190,
              overflowY: 'auto',
              padding: 6,
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            {loading ? (
              <div className="rw-muted" style={{ padding: 12 }}>Loading folders…</div>
            ) : directories.length === 0 ? (
              <div className="rw-muted" style={{ padding: 12 }}>
                No subfolders here.{!showHidden ? ' Enable "Show Hidden Folders" to reveal dot-folders.' : ''}
              </div>
            ) : (
              directories.map((dir) => (
                <div
                  key={dir.path}
                  className="rw-between"
                  style={{
                    padding: '6px 9px',
                    borderRadius: 6,
                    background: 'var(--rw-surface)',
                    border: '1px solid var(--rw-border)',
                    cursor: 'pointer',
                    opacity: dir.isHidden ? 0.85 : 1,
                  }}
                  onClick={() => loadDirectory(dir.path, showHidden)}
                >
                  <div className="rw-row" style={{ minWidth: 0 }}>
                    <Folder
                      size={14}
                      style={{ color: dir.isHidden ? '#64748b' : '#2563eb', flexShrink: 0 }}
                    />
                    <span className="rw-mono" style={{ fontSize: 12.5 }}>{dir.name}</span>
                    {dir.isHidden && <span className="rw-badge">hidden</span>}
                  </div>
                  <button
                    type="button"
                    className="rw-btn rw-btn-sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect(dir.path)
                      onClose()
                    }}
                  >
                    Select
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rw-modal-foot" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="rw-muted rw-mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Current: {currentPath}
          </span>
          <div className="rw-row">
            <button type="button" className="rw-btn" onClick={onClose}>Cancel</button>
            <button
              type="button"
              className="rw-btn rw-btn-primary"
              disabled={!currentPath}
              onClick={() => {
                onSelect(currentPath)
                onClose()
              }}
            >
              <Check size={13} />
              <span>Select Current Folder</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FolderBrowserModal
