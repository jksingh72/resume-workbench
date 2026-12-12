import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import type { ResumeWorkbenchData, StorageStatus } from '../../../shared/resumeTypes'
import { createInitialResumeWorkbenchData } from '../../../shared/resumeSeed'

export type WorkbenchModule = 'creation' | 'data' | 'admin'
export type AdminSubTab = 'templates' | 'instructions' | 'config'

export interface WorkbenchRoute {
  module: WorkbenchModule
  adminTab?: AdminSubTab
  anchor?: string
}

interface ResumeWorkbenchContextValue {
  data: ResumeWorkbenchData
  storageStatus: StorageStatus
  isLoading: boolean
  isSaving: boolean
  route: WorkbenchRoute
  activeJobId: string
  setActiveJobId: (jobId: string) => void
  navigate: (next: WorkbenchRoute) => void
  canGoBack: boolean
  canGoForward: boolean
  goBack: () => void
  goForward: () => void
  goHome: () => void
  reloadData: () => Promise<void>
  updateData: (updater: (prev: ResumeWorkbenchData) => ResumeWorkbenchData) => void
  saveNow: (nextData?: ResumeWorkbenchData) => Promise<void>
  resetDemoData: () => Promise<void>
  refreshStatus: () => Promise<void>
  notify: (msg: string) => void
  toastMessage: string | null
}

const LOCAL_FALLBACK_KEY = 'resume_workbench_browser_fallback_v1'

const ResumeWorkbenchContext = createContext<ResumeWorkbenchContextValue | null>(null)

export const ResumeWorkbenchProvider: React.FC<{
  children: React.ReactNode
  onNotify?: (msg: string) => void
  onNavStateChange?: (state: { canGoBack: boolean; canGoForward: boolean; title: string; url: string }) => void
}> = ({ children, onNotify, onNavStateChange }) => {
  const [data, setData] = useState<ResumeWorkbenchData>(() => createInitialResumeWorkbenchData())
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    backend: 'local-json',
    connected: false,
    localPath: '',
  })
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [activeJobId, setActiveJobId] = useState<string>('MA-310')
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const [history, setHistory] = useState<WorkbenchRoute[]>([{ module: 'creation' }])
  const [historyIdx, setHistoryIdx] = useState<number>(0)
  const route = history[historyIdx] || { module: 'creation' }

  const saveTimerRef = useRef<number | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const latestDataRef = useRef<ResumeWorkbenchData>(data)
  latestDataRef.current = data

  const notify = useCallback(
    (msg: string) => {
      setToastMessage(msg)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3500)
      onNotify?.(msg)
    },
    [onNotify]
  )

  const persistData = useCallback(async (next: ResumeWorkbenchData) => {
    setIsSaving(true)
    try {
      if (window.electron?.resume?.saveAll) {
        const res = await window.electron.resume.saveAll(next)
        if (res?.status) setStorageStatus(res.status)
      } else {
        try {
          localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(next))
        } catch (_) {}
      }
    } catch (err: any) {
      console.error('[ResumeWorkbench] save failed:', err)
    } finally {
      setIsSaving(false)
    }
  }, [])

  const reloadData = useCallback(async () => {
    setIsLoading(true)
    try {
      if (window.electron?.resume?.loadAll) {
        const res = await window.electron.resume.loadAll()
        if (res?.data) {
          setData(res.data)
          if (res.data.jobs.length > 0) {
            setActiveJobId((cur) => (res.data.jobs.some((j) => j.id === cur) ? cur : res.data.jobs[0].id))
          }
        }
        if (res?.status) setStorageStatus(res.status)
      } else {
        const raw = localStorage.getItem(LOCAL_FALLBACK_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          setData(parsed)
          if (parsed.jobs?.length > 0) setActiveJobId(parsed.jobs[0].id)
        }
      }
    } catch (err) {
      console.error('[ResumeWorkbench] load failed:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    reloadData()
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [reloadData])

  const updateData = useCallback(
    (updater: (prev: ResumeWorkbenchData) => ResumeWorkbenchData) => {
      setData((prev) => {
        const next = updater(prev)
        latestDataRef.current = next
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = window.setTimeout(() => {
          persistData(latestDataRef.current)
        }, 350)
        return next
      })
    },
    [persistData]
  )

  const saveNow = useCallback(
    async (nextData?: ResumeWorkbenchData) => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
      const target = nextData || latestDataRef.current
      if (nextData) {
        setData(nextData)
        latestDataRef.current = nextData
      }
      await persistData(target)
    },
    [persistData]
  )

  const resetDemoData = useCallback(async () => {
    if (window.electron?.resume?.resetSeed) {
      const res = await window.electron.resume.resetSeed()
      if (res?.data) {
        setData(res.data)
        if (res.data.jobs.length > 0) setActiveJobId(res.data.jobs[0].id)
      }
      if (res?.status) setStorageStatus(res.status)
    } else {
      const fresh = createInitialResumeWorkbenchData()
      setData(fresh)
      if (fresh.jobs.length > 0) setActiveJobId(fresh.jobs[0].id)
      localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(fresh))
    }
    notify('Restored sample Hylifen dataset (preserved DB & AI settings).')
  }, [notify])

  const refreshStatus = useCallback(async () => {
    if (window.electron?.resume?.getDbStatus) {
      const st = await window.electron.resume.getDbStatus()
      setStorageStatus(st)
    }
  }, [])

  const navigate = useCallback((next: WorkbenchRoute) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1)
      const current = sliced[sliced.length - 1]
      if (
        current &&
        current.module === next.module &&
        current.adminTab === next.adminTab &&
        current.anchor === next.anchor
      ) {
        return sliced
      }
      const updated = [...sliced, next]
      setHistoryIdx(updated.length - 1)
      return updated
    })
  }, [historyIdx])

  const canGoBack = historyIdx > 0
  const canGoForward = historyIdx < history.length - 1

  const goBack = useCallback(() => {
    setHistoryIdx((i) => Math.max(0, i - 1))
  }, [])

  const goForward = useCallback(() => {
    setHistoryIdx((i) => Math.min(history.length - 1, i + 1))
  }, [history.length])

  const goHome = useCallback(() => {
    navigate({ module: 'creation' })
  }, [navigate])

  useEffect(() => {
    const labelMap: Record<WorkbenchModule, string> = {
      creation: 'Resume Creation — Resume Workbench',
      data: 'Resume Data Setup — Resume Workbench',
      admin: 'Administration — Resume Workbench',
    }
    onNavStateChange?.({
      canGoBack,
      canGoForward,
      title: labelMap[route.module],
      url: `resume-ui://native/${route.module}${route.adminTab ? '/' + route.adminTab : ''}`,
    })
  }, [route, canGoBack, canGoForward, onNavStateChange])

  return (
    <ResumeWorkbenchContext.Provider
      value={{
        data,
        storageStatus,
        isLoading,
        isSaving,
        route,
        activeJobId,
        setActiveJobId,
        navigate,
        canGoBack,
        canGoForward,
        goBack,
        goForward,
        goHome,
        reloadData,
        updateData,
        saveNow,
        resetDemoData,
        refreshStatus,
        notify,
        toastMessage,
      }}
    >
      {children}
    </ResumeWorkbenchContext.Provider>
  )
}

export function useResumeWorkbench(): ResumeWorkbenchContextValue {
  const ctx = useContext(ResumeWorkbenchContext)
  if (!ctx) throw new Error('useResumeWorkbench must be used inside ResumeWorkbenchProvider')
  return ctx
}
