import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Header, PaneId } from './components/Header'
import { Splitter } from './components/Splitter'
import { BookPane } from './components/panes/BookPane'
import { ChatPane } from './components/panes/ChatPane'
import { BookSourceModal } from './components/BookSourceModal'
import { BookDeleteLoginModal } from './components/BookDeleteLoginModal'
import { AISourceModal } from './components/AISourceModal'
import { AIDeleteLoginModal } from './components/AIDeleteLoginModal'
import { ActionModeModal } from './components/ActionModeModal'
import { PrimeChatModal } from './components/PrimeChatModal'
import { McpManagerModal } from './components/McpManagerModal'
import { AskAITemplateModal, DEFAULT_ASK_AI_TEMPLATES } from './components/AskAITemplateModal'
import { BookCommandConfigModal } from './components/BookCommandConfigModal'
import { NavState, BookSource, AISource, AskAITemplate } from './types/electron'
import './App.css'

const LAYOUT_STORAGE_KEY = 'resumeworkbenchl_workspace_layout'
const ASK_AI_TEMPLATES_KEY = 'resumeworkbenchl_ask_ai_templates'
const ASK_AI_DEFAULT_ID_KEY = 'resumeworkbenchl_ask_ai_default_id'
const ACTION_MODE_KEY = 'resumeworkbenchl:action-mode'
const ACTION_INSTRUCTIONS_KEY = 'resumeworkbenchl:action-custom-instructions'
const SOURCE_ZOOMS_KEY = 'resumeworkbenchl_source_zooms'

function getStorageWithFallback(key: string, legacyKey: string): string | null {
  try {
    const val = localStorage.getItem(key)
    if (val !== null) return val
    return localStorage.getItem(legacyKey)
  } catch {
    return null
  }
}

interface PersistedLayout {
  activePanes?: Record<PaneId, boolean>
  splitRatio?: number
  isSwapped?: boolean
}

function loadPersistedLayout(): PersistedLayout {
  try {
    const raw = getStorageWithFallback(LAYOUT_STORAGE_KEY, 'rfpresponse_workspace_layout')
    if (raw) return JSON.parse(raw)
  } catch (_) {}
  return {}
}

function savePersistedLayout(layout: Partial<PersistedLayout>) {
  try {
    const prev = loadPersistedLayout()
    const next = { ...prev, ...layout }
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(next))
  } catch (_) {}
}

export const App: React.FC = () => {
  const persistedLayout = useMemo(() => loadPersistedLayout(), [])

  // Active panes (Dual View: Book & Chat)
  const [activePanes, setActivePanes] = useState<Record<PaneId, boolean>>(() => {
    return persistedLayout.activePanes || { book: true, ai: true }
  })

  // Horizontal split ratio (Bookview width vs Chatview width): Default 50:50
  const [splitRatio, setSplitRatio] = useState<number>(() => {
    return typeof persistedLayout.splitRatio === 'number' ? persistedLayout.splitRatio : 50
  })

  const [isSwapped, setIsSwapped] = useState<boolean>(() => {
    return typeof persistedLayout.isSwapped === 'boolean' ? persistedLayout.isSwapped : false
  })

  const [dragTarget, setDragTarget] = useState<'none' | 'column'>('none')
  const [isAskingAI, setIsAskingAI] = useState<boolean>(false)
  const [notification, setNotification] = useState<string | null>(null)
  const [isBookDeleteLoginOpen, setIsBookDeleteLoginOpen] = useState<boolean>(false)
  const [isAIDeleteLoginOpen, setIsAIDeleteLoginOpen] = useState<boolean>(false)

  // Book sources include local workspace folders and the built-in Resume Workbench UI
  const [bookSources, setBookSources] = useState<BookSource[]>([
    { id: 'local-folder', name: 'Resume Workspace Folder', url: '', isPreset: true, isLocal: true, isUI: false },
    { id: 'resume-ui', name: 'UI', url: 'resume-ui://app/index.html', isPreset: true, isLocal: false, isUI: true },
  ])
  const [activeBookSourceId, setActiveBookSourceId] = useState<string>('local-folder')
  const [isBookSourceModalOpen, setIsBookSourceModalOpen] = useState<boolean>(false)
  const getBookUISelectionRef = useRef<(() => Promise<string>) | null>(null)

  // AI Sources
  const [aiSources, setAiSources] = useState<AISource[]>([
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', isPreset: true },
    { id: 'gemini', name: 'Google Gemini', url: 'https://gemini.google.com/', isPreset: true },
    { id: 'claude', name: 'Anthropic Claude', url: 'https://claude.ai/', isPreset: true },
    { id: 'grok', name: 'Grok', url: 'https://grok.com/', isPreset: true },
  ])
  const [activeAISourceId, setActiveAISourceId] = useState<string>('chatgpt')
  const [isAISourceModalOpen, setIsAISourceModalOpen] = useState<boolean>(false)

  const [isActionModeModalOpen, setIsActionModeModalOpen] = useState<boolean>(false)
  const [isPrimeChatModalOpen, setIsPrimeChatModalOpen] = useState<boolean>(false)
  const [isMcpModalOpen, setIsMcpModalOpen] = useState<boolean>(false)
  const [mcpModalInitialTab, setMcpModalInitialTab] = useState<'installed' | 'discover' | 'custom'>('installed')
  const [isAskAITemplateModalOpen, setIsAskAITemplateModalOpen] = useState<boolean>(false)
  const [isBookCommandConfigModalOpen, setIsBookCommandConfigModalOpen] = useState<boolean>(false)
  const [askAIModalMode, setAskAIModalMode] = useState<'custom' | 'manage'>('manage')
  const [askAIInitialSelection, setAskAIInitialSelection] = useState<string>('')

  const [askAITemplates, setAskAITemplates] = useState<AskAITemplate[]>(() => {
    try {
      const raw = getStorageWithFallback(ASK_AI_TEMPLATES_KEY, 'rfpresponse_ask_ai_templates')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged = [...parsed]
          for (const preset of DEFAULT_ASK_AI_TEMPLATES) {
            if (!merged.some((t) => t.id === preset.id)) {
              merged.push(preset)
            }
          }
          return merged
        }
      }
    } catch (_) {}
    return DEFAULT_ASK_AI_TEMPLATES
  })

  const [defaultAskAITemplateId, setDefaultAskAITemplateId] = useState<string>(() => {
    try {
      return getStorageWithFallback(ASK_AI_DEFAULT_ID_KEY, 'rfpresponse_ask_ai_default_id') || 'explain'
    } catch (_) {
      return 'explain'
    }
  })

  const handleSaveAskAITemplates = useCallback((templates: AskAITemplate[], defaultId: string) => {
    setAskAITemplates(templates)
    setDefaultAskAITemplateId(defaultId)
    try {
      localStorage.setItem(ASK_AI_TEMPLATES_KEY, JSON.stringify(templates))
      localStorage.setItem(ASK_AI_DEFAULT_ID_KEY, defaultId)
      ;(window.electron as any)?.syncAskAITemplates?.({
        templates,
        defaultTemplateId: defaultId,
      })
    } catch (_) {}
  }, [])

  useEffect(() => {
    try {
      ;(window.electron as any)?.syncAskAITemplates?.({
        templates: askAITemplates,
        defaultTemplateId: defaultAskAITemplateId,
      })
    } catch (_) {}
  }, [askAITemplates, defaultAskAITemplateId])

  const [actionMode, setActionMode] = useState<boolean>(() => {
    try {
      return getStorageWithFallback(ACTION_MODE_KEY, 'rfpresponse:action-mode') !== 'false'
    } catch {
      return true
    }
  })
  const [isActivatingAction, setIsActivatingAction] = useState<boolean>(false)
  const [customInstructions, setCustomInstructions] = useState<string>(() => {
    try {
      return getStorageWithFallback(ACTION_INSTRUCTIONS_KEY, 'rfpresponse:action-custom-instructions') || ''
    } catch {
      return ''
    }
  })
  const [activeActionDirectory, setActiveActionDirectory] = useState<string>('')

  // Per-source zoom memory persistence
  const [, setSourceZooms] = useState<Record<string, number>>(() => {
    try {
      const raw = getStorageWithFallback(SOURCE_ZOOMS_KEY, 'rfpresponse_source_zooms')
      if (raw) return JSON.parse(raw)
    } catch (_) {}
    return {}
  })

  const updateSourceZoom = useCallback((sourceId: string, zoom: number) => {
    if (!sourceId) return
    const rounded = Number(zoom.toFixed(2))
    setSourceZooms((prev) => {
      if (prev[sourceId] === rounded) return prev
      const next = { ...prev, [sourceId]: rounded }
      try {
        localStorage.setItem(SOURCE_ZOOMS_KEY, JSON.stringify(next))
      } catch (_) {}
      return next
    })
  }, [])

  const activeBookSourceIdRef = useRef(activeBookSourceId)
  activeBookSourceIdRef.current = activeBookSourceId
  const activeAISourceIdRef = useRef(activeAISourceId)
  activeAISourceIdRef.current = activeAISourceId

  const [bookNavState, setBookNavState] = useState<NavState>(() => {
    const rawZooms = (() => {
      try {
        const raw = getStorageWithFallback(SOURCE_ZOOMS_KEY, 'rfpresponse_source_zooms')
        if (raw) return JSON.parse(raw)
      } catch (_) {}
      return {}
    })()
    return {
      canGoBack: false,
      canGoForward: false,
      isLoading: false,
      url: '',
      title: 'Resume Workspace Folder',
      zoomFactor: rawZooms['local-folder'] ?? 1.0,
    }
  })

  const [aiNavState, setAiNavState] = useState<NavState>(() => {
    const rawZooms = (() => {
      try {
        const raw = getStorageWithFallback(SOURCE_ZOOMS_KEY, 'rfpresponse_source_zooms')
        if (raw) return JSON.parse(raw)
      } catch (_) {}
      return {}
    })()
    return {
      canGoBack: false,
      canGoForward: false,
      isLoading: true,
      url: 'https://chatgpt.com/',
      title: 'ChatGPT',
      zoomFactor: rawZooms['chatgpt'] ?? 1.0,
    }
  })

  const workspaceRef = useRef<HTMLDivElement>(null)
  const bookAnchorRef = useRef<HTMLDivElement>(null)
  const aiAnchorRef = useRef<HTMLDivElement>(null)
  const notificationTimeoutRef = useRef<any>(null)
  const dragTargetRef = useRef<'none' | 'column'>('none')
  const [previewColumnRatio, setPreviewColumnRatio] = useState<number | null>(null)
  const previewColumnRatioRef = useRef<number | null>(null)

  const showNotification = (msg: string) => {
    if (notificationTimeoutRef.current) clearTimeout(notificationTimeoutRef.current)
    setNotification(msg)
    notificationTimeoutRef.current = setTimeout(() => {
      setNotification(null)
    }, 4000)
  }

  const activeCount = Object.values(activePanes).filter(Boolean).length

  const handleTogglePane = (pane: PaneId) => {
    if (activePanes[pane] && activeCount <= 1) {
      showNotification('⚠️ At least one pane must remain active')
      return
    }
    const nextPanes = {
      ...activePanes,
      [pane]: !activePanes[pane],
    }
    setActivePanes(nextPanes)
    window.electron?.setSplit({ ratio: splitRatio, isSwapped, activePanes: nextPanes as any })
    setTimeout(syncBounds, 50)
  }

  const isAnyModalOpen =
    isBookDeleteLoginOpen ||
    isAIDeleteLoginOpen ||
    isBookSourceModalOpen ||
    isAISourceModalOpen ||
    isActionModeModalOpen ||
    isPrimeChatModalOpen ||
    isAskAITemplateModalOpen ||
    isBookCommandConfigModalOpen ||
    isMcpModalOpen

  const isAnyModalOpenRef = useRef(isAnyModalOpen)
  isAnyModalOpenRef.current = isAnyModalOpen

  const syncBoundsRafRef = useRef<number | null>(null)

  // Calculate and sync bounds of native WebContentsViews using RAF batching
  const syncBounds = useCallback(() => {
    if (!window.electron?.updateBounds) return
    if (syncBoundsRafRef.current !== null) {
      cancelAnimationFrame(syncBoundsRafRef.current)
      syncBoundsRafRef.current = null
    }

    syncBoundsRafRef.current = requestAnimationFrame(() => {
      syncBoundsRafRef.current = null

      if (isAnyModalOpenRef.current || isAnyModalOpen || dragTargetRef.current !== 'none') {
        window.electron?.updateBounds({
          book: { x: 0, y: 0, width: 0, height: 0 },
          ai: { x: 0, y: 0, width: 0, height: 0 },
          activePanes: activePanes as any,
        })
        return
      }

      const wsRect = workspaceRef.current?.getBoundingClientRect()
      if (!wsRect || wsRect.width <= 0 || wsRect.height <= 0) {
        return
      }

      const bookRect = activePanes.book
        ? bookAnchorRef.current?.getBoundingClientRect()
        : null
      const aiRect = activePanes.ai
        ? aiAnchorRef.current?.getBoundingClientRect()
        : null

      const book = bookRect
        ? {
            x: Math.round(bookRect.left),
            y: Math.round(bookRect.top),
            width: Math.round(bookRect.width),
            height: Math.round(bookRect.height),
          }
        : { x: 0, y: 0, width: 0, height: 0 }

      const ai = aiRect
        ? {
            x: Math.round(aiRect.left),
            y: Math.round(aiRect.top),
            width: Math.round(aiRect.width),
            height: Math.round(aiRect.height),
          }
        : { x: 0, y: 0, width: 0, height: 0 }

      window.electron?.updateBounds({ book, ai, activePanes: activePanes as any })
    })
  }, [activePanes, isAnyModalOpen])

  // Listen to navigation events from Electron
  useEffect(() => {
    if (!window.electron?.onNavStateChange) return

    const unsubscribeNav = window.electron.onNavStateChange((target, state) => {
      if (target === 'book') {
        setBookNavState((prev) => ({ ...prev, ...state }))
        if (state.zoomFactor) {
          updateSourceZoom(activeBookSourceIdRef.current, state.zoomFactor)
        }
      } else if (target === 'ai') {
        setAiNavState((prev) => ({ ...prev, ...state }))
        if (state.zoomFactor) {
          updateSourceZoom(activeAISourceIdRef.current, state.zoomFactor)
        }
      }
    })

    const unsubscribeAskAI = window.electron.onAskAIResult?.((result) => {
      if (result.success) {
        showNotification('✨ Transferred highlighted text to Chat!')
      } else {
        showNotification(`⚠️ ${result.error || 'No text selected'}`)
      }
    })

    // Load configured book sources
    if (window.electron?.getBookSources) {
      window.electron
        .getBookSources()
        .then((data) => {
          if (data?.sources && data.sources.length > 0) {
            const normalized = data.sources.map((s) =>
              s.isUI || s.id === 'resume-ui'
                ? { ...s, isUI: true, isLocal: false }
                : { ...s, isLocal: true, isUI: false }
            )
            setBookSources(normalized)
            setActiveBookSourceId(data.activeSourceId || normalized[0].id)
          }
        })
        .catch((err) => console.error('Failed to load book sources:', err))
    }

    const unsubscribeBookSourceChanged = window.electron?.onBookSourceChanged?.((data) => {
      if (data?.activeSourceId) {
        setActiveBookSourceId(data.activeSourceId)
        const isUI = Boolean(data.activeSource?.isUI || data.activeSourceId === 'resume-ui')
        showNotification(
          isUI
            ? `🧩 Switched BookView to ${data.activeSource?.name || 'UI'}`
            : `📁 Switched Workspace to ${data.activeSource?.name || 'selected folder'}`
        )
      }
    })

    const unsubscribeOpenModal = window.electron?.onOpenBookSourceModal?.(() => {
      handleOpenBookSourceModal()
    })

    // Load configured AI sources
    if (window.electron?.getAISources) {
      window.electron
        .getAISources()
        .then((data) => {
          if (data?.sources && data.sources.length > 0) {
            setAiSources(data.sources)
            setActiveAISourceId(data.activeSourceId || data.sources[0].id)
          }
        })
        .catch((err) => console.error('Failed to load AI sources:', err))
    }

    const unsubscribeAISourceChanged = window.electron?.onAISourceChanged?.((data) => {
      if (data?.activeSourceId) {
        setActiveAISourceId(data.activeSourceId)
        showNotification(`🤖 Switched ChatView to ${data.activeSource?.name || 'selected AI'}`)
      }
    })

    const unsubscribeOpenAIModal = window.electron?.onOpenAISourceModal?.(() => {
      handleOpenAISourceModal()
    })

    const handleCustomNotify = (e: any) => {
      if (e.detail) showNotification(String(e.detail))
    }
    const handleOpenActionModalEvent = () => {
      handleOpenActionModeModal()
    }
    const handleOpenPrimeChatEvent = () => {
      handleOpenPrimeChatModal()
    }
    window.addEventListener('workbench:notification', handleCustomNotify)
    window.addEventListener('workbench:open-action-mode-modal', handleOpenActionModalEvent)
    window.addEventListener('workbench:open-prime-chat-modal', handleOpenPrimeChatEvent)

    return () => {
      unsubscribeNav()
      unsubscribeAskAI?.()
      unsubscribeBookSourceChanged?.()
      unsubscribeOpenModal?.()
      unsubscribeAISourceChanged?.()
      unsubscribeOpenAIModal?.()
      window.removeEventListener('workbench:notification', handleCustomNotify)
      window.removeEventListener('workbench:open-action-mode-modal', handleOpenActionModalEvent)
      window.removeEventListener('workbench:open-prime-chat-modal', handleOpenPrimeChatEvent)
    }
  }, [])

  // Sync Action Mode active directory for modal
  useEffect(() => {
    window.electron?.getWorkspaceFolders?.().then((wf) => {
      if (wf?.activeDirectory) setActiveActionDirectory(wf.activeDirectory)
    }).catch(() => {})

    const unsub = window.electron?.onActionTargetChanged?.((wf) => {
      if (wf?.activeDirectory) setActiveActionDirectory(wf.activeDirectory)
    })
    return () => unsub?.()
  }, [])

  // Strictly sync views with Electron when modals open or close
  useEffect(() => {
    if (isAnyModalOpen) {
      window.electron?.setViewsVisible(false)
      window.electron?.updateBounds({
        book: { x: 0, y: 0, width: 0, height: 0 },
        ai: { x: 0, y: 0, width: 0, height: 0 },
      })
    } else {
      window.electron?.setViewsVisible(true)
      const timer = setTimeout(syncBounds, 60)
      return () => clearTimeout(timer)
    }
  }, [isAnyModalOpen, syncBounds])

  // Sync split ratios with Electron
  useEffect(() => {
    if (isAnyModalOpen) return
    if (dragTarget === 'none') {
      window.electron?.setSplit({ ratio: splitRatio, isSwapped, activePanes: activePanes as any })
      syncBounds()
      const timer = setTimeout(syncBounds, 50)
      return () => clearTimeout(timer)
    }
  }, [splitRatio, isSwapped, activePanes, dragTarget, isAnyModalOpen, syncBounds])

  // Save workspace layout
  useEffect(() => {
    savePersistedLayout({
      activePanes,
      splitRatio,
      isSwapped,
    })
  }, [activePanes, splitRatio, isSwapped])

  useEffect(() => {
    syncBounds()
    const timer = setTimeout(syncBounds, 50)
    return () => clearTimeout(timer)
  }, [activeBookSourceId, activeAISourceId, syncBounds])

  useEffect(() => {
    let restoreTimer: any = null
    const handleResize = () => {
      if (isAnyModalOpenRef.current) return
      syncBounds()
      if (restoreTimer) clearTimeout(restoreTimer)
      restoreTimer = setTimeout(syncBounds, 60)
    }
    const handleVisibilityChange = () => {
      if (!document.hidden && !isAnyModalOpenRef.current) {
        syncBounds()
        if (restoreTimer) clearTimeout(restoreTimer)
        restoreTimer = setTimeout(syncBounds, 60)
      }
    }
    window.addEventListener('resize', handleResize)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (restoreTimer) clearTimeout(restoreTimer)
    }
  }, [syncBounds])

  const handleNavAction = (target: 'book' | 'ai', command: any) => {
    window.electron?.navAction({ target, command })
  }

  const handleOpenBookSourceModal = () => setIsBookSourceModalOpen(true)
  const handleCloseBookSourceModal = () => setIsBookSourceModalOpen(false)

  const handleSelectBookSource = (id: string) => {
    setActiveBookSourceId(id)
    window.electron?.setActiveBookSource?.(id)
  }

  const handleSaveBookSources = async (sources: BookSource[], newActiveId?: string): Promise<void> => {
    const normalized = sources.map((s) =>
      s.isUI || s.id === 'resume-ui'
        ? { ...s, isUI: true, isLocal: false }
        : { ...s, isLocal: true, isUI: false }
    )
    setBookSources(normalized)
    const effectiveActiveId = newActiveId || activeBookSourceId
    setActiveBookSourceId(effectiveActiveId)
    await window.electron?.saveBookSources?.({ sources: normalized, activeSourceId: effectiveActiveId })
  }

  const handleOpenBookDeleteLogin = () => setIsBookDeleteLoginOpen(true)
  const handleCloseBookDeleteLogin = () => setIsBookDeleteLoginOpen(false)

  const handleOpenAISourceModal = () => setIsAISourceModalOpen(true)
  const handleCloseAISourceModal = () => setIsAISourceModalOpen(false)

  const handleSelectAISource = (id: string) => {
    setActiveAISourceId(id)
    window.electron?.setActiveAISource?.(id)
  }

  const handleSaveAISources = async (sources: AISource[], newActiveId?: string): Promise<void> => {
    setAiSources(sources)
    const effectiveActiveId = newActiveId || activeAISourceId
    setActiveAISourceId(effectiveActiveId)
    await window.electron?.saveAISources?.({ sources, activeSourceId: effectiveActiveId })
  }

  const handleOpenAIDeleteLogin = () => setIsAIDeleteLoginOpen(true)
  const handleCloseAIDeleteLogin = () => setIsAIDeleteLoginOpen(false)

  const handleOpenActionModeModal = () => setIsActionModeModalOpen(true)
  const handleCloseActionModeModal = () => setIsActionModeModalOpen(false)

  const handleOpenPrimeChatModal = () => setIsPrimeChatModalOpen(true)
  const handleClosePrimeChatModal = () => setIsPrimeChatModalOpen(false)

  const handleOpenMcpModal = (tab: 'installed' | 'discover' | 'custom' = 'installed') => {
    setMcpModalInitialTab(tab)
    setIsMcpModalOpen(true)
  }
  const handleCloseMcpModal = () => setIsMcpModalOpen(false)

  const handleOpenAskAITemplateModal = (mode: 'custom' | 'manage' = 'manage', initialText: string = '') => {
    setAskAIModalMode(mode)
    setAskAIInitialSelection(initialText)
    setIsAskAITemplateModalOpen(true)
  }
  const handleCloseAskAITemplateModal = () => setIsAskAITemplateModalOpen(false)

  const handleOpenBookCommandsModal = () => setIsBookCommandConfigModalOpen(true)
  const handleCloseBookCommandsModal = () => setIsBookCommandConfigModalOpen(false)

  const handleToggleActionMode = async () => {
    const next = !actionMode
    setActionMode(next)
    try {
      localStorage.setItem(ACTION_MODE_KEY, String(next))
    } catch (_) {}
    setIsActivatingAction(true)
    try {
      const res = await window.electron?.setActionMode?.({
        enabled: next,
        customInstructions,
        primeAI: false,
      })
      if (res?.success) {
        showNotification(next ? '⚡ Action Mode Enabled' : '⏸️ Action Mode Disabled')
      }
    } finally {
      setIsActivatingAction(false)
    }
  }

  const handleSaveCustomInstructions = async (inst: string) => {
    setCustomInstructions(inst)
    try {
      localStorage.setItem(ACTION_INSTRUCTIONS_KEY, inst)
    } catch (_) {}
    await window.electron?.setActionMode?.({
      enabled: actionMode,
      customInstructions: inst,
      primeAI: false,
    })
    showNotification('💾 Custom instructions saved!')
  }

  const handleColumnPointerDown = (e: React.PointerEvent) => {
    if (isAnyModalOpen) return
    e.preventDefault()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    setDragTarget('column')
    dragTargetRef.current = 'column'
    setPreviewColumnRatio(splitRatio)
    previewColumnRatioRef.current = splitRatio
    window.electron?.setViewsDragging?.(true)
  }

  const handleColumnPointerMove = (e: React.PointerEvent) => {
    if (dragTargetRef.current !== 'column') return
    const container = workspaceRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    const pointerX = e.clientX - rect.left
    const rawRatio = (pointerX / rect.width) * 100
    const clamped = Math.max(15, Math.min(85, rawRatio))
    setPreviewColumnRatio(clamped)
    previewColumnRatioRef.current = clamped
  }

  const handleColumnPointerUp = (e: React.PointerEvent) => {
    if (dragTargetRef.current !== 'column') return
    try {
      ;(e.target as HTMLElement).releasePointerCapture(e.pointerId)
    } catch (_) {}
    const finalRatio = previewColumnRatioRef.current ?? splitRatio
    setDragTarget('none')
    dragTargetRef.current = 'none'
    setPreviewColumnRatio(null)
    previewColumnRatioRef.current = null
    window.electron?.setViewsDragging?.(false)
    setSplitRatio(finalRatio)
    window.electron?.setSplit({ ratio: finalRatio, isSwapped, activePanes: activePanes as any })
    setTimeout(syncBounds, 50)
  }

  const handleAskAI = async (
    templateKey?: string,
    customPrompt?: string,
    explicitSelection?: string
  ) => {
    if (!activePanes.ai) {
      showNotification('🤖 Chatview is currently disabled. Enable Chatview to Ask AI.')
      return
    }
    const effectiveKey = templateKey || defaultAskAITemplateId
    const matchedTemplate = askAITemplates.find((t) => t.id === effectiveKey)
    const effectiveCustomPrompt = customPrompt || matchedTemplate?.prompt

    let rendererSelection =
      explicitSelection !== undefined
        ? explicitSelection
        : window.getSelection()?.toString().trim() || ''

    if (!rendererSelection && explicitSelection === undefined && getBookUISelectionRef.current) {
      try {
        rendererSelection = (await getBookUISelectionRef.current()) || ''
      } catch (_) {}
    }

    setIsAskingAI(true)
    try {
      if (!window.electron?.askAI) {
        showNotification('⚠️ Desktop backend is not ready.')
        return
      }
      const result = await window.electron.askAI({
        templateKey: effectiveKey,
        customPrompt: effectiveCustomPrompt,
        rendererSelection,
      })
      if (result.success) {
        const activeAIName = aiSources.find((s) => s.id === activeAISourceId)?.name || 'AI Chat'
        const tplLabel = customPrompt ? 'Custom Prompt' : matchedTemplate?.name || 'Template'
        showNotification(`✨ Sent text to ${activeAIName} (${tplLabel})!`)
      } else {
        showNotification(`⚠️ ${result.error || 'No text selected'}`)
      }
    } catch (err: any) {
      showNotification(`⚠️ Error: ${err.message}`)
    } finally {
      setIsAskingAI(false)
    }
  }

  // Global keyboard shortcuts (Ctrl+Shift+A to Ask AI)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
        const key = e.key.toLowerCase()
        if (key === 'a') {
          e.preventDefault()
          handleAskAI()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activePanes, defaultAskAITemplateId, askAITemplates])

  const leftPercent = splitRatio
  const rightPercent = 100 - splitRatio

  const leftColumnStyle: React.CSSProperties = {
    width: `calc(${leftPercent}% - 4.5px)`,
    minWidth: 0,
    display: leftPercent <= 0 ? 'none' : 'flex',
    flexDirection: 'column',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
  }

  const rightColumnStyle: React.CSSProperties = {
    width: `calc(${rightPercent}% - 4.5px)`,
    minWidth: 0,
    display: rightPercent <= 0 ? 'none' : 'flex',
    flexDirection: 'column',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
  }

  const renderBook = (paneStyle: React.CSSProperties) => (
    <BookPane
      style={paneStyle}
      anchorRef={bookAnchorRef}
      navState={bookNavState}
      onNavAction={(cmd) => handleNavAction('book', cmd)}
      onAskAI={handleAskAI}
      defaultAskAITemplateName={
        askAITemplates.find((t) => t.id === defaultAskAITemplateId)?.name || 'Explain Concept'
      }
      onOpenAskAITemplateModal={() => handleOpenAskAITemplateModal('manage')}
      onShowNativeMenu={async () => {
        let sel = window.getSelection()?.toString().trim() || ''
        if (!sel && getBookUISelectionRef.current) {
          try {
            sel = (await getBookUISelectionRef.current()) || ''
          } catch (_) {}
        }
        window.electron?.showAskAIMenu({
          templates: askAITemplates,
          defaultTemplateId: defaultAskAITemplateId,
          rendererSelection: sel,
        })
      }}
      onClipToNote={() => {}}
      bookSources={bookSources}
      activeBookSourceId={activeBookSourceId}
      onSelectBookSource={handleSelectBookSource}
      onOpenBookSourceModal={handleOpenBookSourceModal}
      isAskingAI={isAskingAI}
      onOpenDeleteLogin={handleOpenBookDeleteLogin}
      onNotify={showNotification}
      getUISelectionRef={getBookUISelectionRef}
    />
  )

  const renderChat = (paneStyle: React.CSSProperties) => (
    <ChatPane
      style={paneStyle}
      anchorRef={aiAnchorRef}
      navState={aiNavState}
      onNavAction={(cmd) => handleNavAction('ai', cmd)}
      aiSources={aiSources}
      activeAISourceId={activeAISourceId}
      onOpenAISourceModal={handleOpenAISourceModal}
      onOpenDeleteLogin={handleOpenAIDeleteLogin}
      onSaveAIToNote={() => {}}
      onExtractCode={() => {}}
      onExportTranscript={() => {}}
      onNotify={showNotification}
      actionMode={actionMode}
      onToggleActionMode={handleToggleActionMode}
      isActivatingAction={isActivatingAction}
      customInstructions={customInstructions}
      onOpenActionModeModal={handleOpenActionModeModal}
      onOpenPrimeChatModal={handleOpenPrimeChatModal}
      onOpenBookCommandsModal={handleOpenBookCommandsModal}
    />
  )

  return (
    <div className="workbench-app resumeworkbenchl-app">
      <Header
        splitRatio={splitRatio}
        onSetSplitRatio={(ratio) => {
          setSplitRatio(ratio)
          window.electron?.setSplit({ ratio, isSwapped, activePanes: activePanes as any })
          setTimeout(syncBounds, 50)
        }}
        onSwapPanes={() => {
          const next = !isSwapped
          setIsSwapped(next)
          window.electron?.setSplit({ ratio: splitRatio, isSwapped: next, activePanes: activePanes as any })
          requestAnimationFrame(() => {
            syncBounds()
            setTimeout(syncBounds, 50)
            setTimeout(syncBounds, 150)
          })
        }}
        isSwapped={isSwapped}
        notification={notification}
        activePanes={activePanes}
        onTogglePane={handleTogglePane}
        onOpenMcpModal={() => handleOpenMcpModal('installed')}
      />

      <div className="workspace-container" ref={workspaceRef}>
        {!isSwapped ? (
          <React.Fragment>
            {activePanes.book && renderBook(activePanes.ai ? leftColumnStyle : { width: '100%', height: '100%' })}
            {activePanes.book && activePanes.ai && (
              <Splitter
                onPointerDown={handleColumnPointerDown}
                onPointerMove={handleColumnPointerMove}
                onPointerUp={handleColumnPointerUp}
                onDoubleClick={() => {
                  setSplitRatio(50)
                  window.electron?.setSplit({ ratio: 50, isSwapped, activePanes: activePanes as any })
                  setTimeout(syncBounds, 50)
                }}
                isDragging={dragTarget === 'column'}
                disabled={isAnyModalOpen}
              />
            )}
            {activePanes.ai && renderChat(activePanes.book ? rightColumnStyle : { width: '100%', height: '100%' })}
          </React.Fragment>
        ) : (
          <React.Fragment>
            {activePanes.ai && renderChat(activePanes.book ? leftColumnStyle : { width: '100%', height: '100%' })}
            {activePanes.book && activePanes.ai && (
              <Splitter
                onPointerDown={handleColumnPointerDown}
                onPointerMove={handleColumnPointerMove}
                onPointerUp={handleColumnPointerUp}
                onDoubleClick={() => {
                  setSplitRatio(50)
                  window.electron?.setSplit({ ratio: 50, isSwapped, activePanes: activePanes as any })
                  setTimeout(syncBounds, 50)
                }}
                isDragging={dragTarget === 'column'}
                disabled={isAnyModalOpen}
              />
            )}
            {activePanes.book && renderBook(activePanes.ai ? rightColumnStyle : { width: '100%', height: '100%' })}
          </React.Fragment>
        )}

        {/* Vertical Preview Bar during Splitter Drag */}
        {dragTarget === 'column' && previewColumnRatio !== null && (
          <div
            className="splitter-preview-bar splitter-preview-bar-vertical"
            style={{ left: `calc(${previewColumnRatio}% - 2px)` }}
          >
            <div className="splitter-preview-pill">
              <span>{Math.round(previewColumnRatio)}%</span>
              <span className="splitter-preview-divider">|</span>
              <span>{Math.round(100 - previewColumnRatio)}%</span>
            </div>
          </div>
        )}
      </div>

      {dragTarget !== 'none' && (
        <div
          className="splitter-drag-shield"
          style={{ cursor: 'col-resize' }}
        />
      )}

      {/* Global Modals */}
      <BookSourceModal
        isOpen={isBookSourceModalOpen}
        sources={bookSources}
        activeSourceId={activeBookSourceId}
        onClose={handleCloseBookSourceModal}
        onSelectSource={(id) => {
          handleSelectBookSource(id)
          handleCloseBookSourceModal()
        }}
        onSaveSources={handleSaveBookSources}
        onNotify={showNotification}
      />

      <BookDeleteLoginModal
        isOpen={isBookDeleteLoginOpen}
        activeSource={bookSources.find((s) => s.id === activeBookSourceId) || bookSources[0]}
        sources={bookSources}
        onClose={handleCloseBookDeleteLogin}
        onNotify={showNotification}
      />

      <AISourceModal
        isOpen={isAISourceModalOpen}
        sources={aiSources}
        activeSourceId={activeAISourceId}
        onClose={handleCloseAISourceModal}
        onSelectSource={(id) => {
          handleSelectAISource(id)
          handleCloseAISourceModal()
        }}
        onSaveSources={handleSaveAISources}
        onNotify={showNotification}
      />

      <AIDeleteLoginModal
        isOpen={isAIDeleteLoginOpen}
        activeSource={aiSources.find((s) => s.id === activeAISourceId) || aiSources[0]}
        sources={aiSources}
        onClose={handleCloseAIDeleteLogin}
        onNotify={showNotification}
      />

      <ActionModeModal
        isOpen={isActionModeModalOpen}
        onClose={handleCloseActionModeModal}
        actionMode={actionMode}
        onToggleActionMode={handleToggleActionMode}
        customInstructions={customInstructions}
        onSaveCustomInstructions={handleSaveCustomInstructions}
        activeDirectory={activeActionDirectory}
        onNotify={showNotification}
        onOpenPrimeChatModal={handleOpenPrimeChatModal}
        onOpenMcpModal={() => handleOpenMcpModal('installed')}
      />

      <PrimeChatModal
        isOpen={isPrimeChatModalOpen}
        onClose={handleClosePrimeChatModal}
        onOpenMcpModal={() => handleOpenMcpModal('discover')}
        onNotify={showNotification}
        customInstructions={customInstructions}
        onSaveCustomInstructions={handleSaveCustomInstructions}
        activeDirectory={activeActionDirectory}
        onSuccess={() => {
          setActionMode(true)
        }}
      />

      <AskAITemplateModal
        isOpen={isAskAITemplateModalOpen}
        initialMode={askAIModalMode}
        initialSelectionText={askAIInitialSelection}
        templates={askAITemplates}
        defaultTemplateId={defaultAskAITemplateId}
        onClose={handleCloseAskAITemplateModal}
        onSaveTemplates={handleSaveAskAITemplates}
        onRunTemplate={(templateKey, customPromptText, textToUse) => {
          handleAskAI(templateKey, customPromptText, textToUse)
        }}
        onNotify={showNotification}
      />

      <BookCommandConfigModal
        isOpen={isBookCommandConfigModalOpen}
        onClose={handleCloseBookCommandsModal}
        onNotify={showNotification}
        onRunCommand={async (cmdStr) => {
          if (!activePanes.ai) {
            showNotification('🤖 Chatview is currently disabled. Enable Chatview to run commands.')
            return
          }
          await window.electron?.bookExpandAndSubmit?.({
            rawPrompt: cmdStr,
            autoSubmit: true,
          })
        }}
      />

      <McpManagerModal
        isOpen={isMcpModalOpen}
        initialTab={mcpModalInitialTab}
        onClose={handleCloseMcpModal}
        onNotify={showNotification}
        onOpenPrimeChatModal={() => {
          handleCloseMcpModal()
          handleOpenPrimeChatModal()
        }}
      />

      {/* Toast Notification */}
      {notification && (
        <div className="wb-ambient-toast" role="alert">
          <div className="wb-ambient-toast-body">
            <span className="wb-ambient-toast-message">{notification}</span>
            {(notification.includes('❌') || notification.includes('⚠️')) && (
              <button
                className="wb-ambient-toast-btn"
                onClick={() => window.electron?.openErrorLog?.()}
                title="Open persistent error log in Notepad"
              >
                View Log
              </button>
            )}
            <button
              className="wb-ambient-toast-close"
              onClick={() => setNotification(null)}
              title="Dismiss notification"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
