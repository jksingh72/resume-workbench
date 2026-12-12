import { useEffect, useImperativeHandle, useRef, forwardRef, useCallback } from 'react'

export interface ResumeUINavState {
  canGoBack: boolean
  canGoForward: boolean
  title: string
  url: string
}

export interface ResumeUIFrameHandle {
  back: () => void
  forward: () => void
  home: () => void
  reload: () => void
  getSelection: () => Promise<string>
}

interface ResumeUIFrameProps {
  visible: boolean
  zoomFactor?: number
  onNavStateChange?: (state: ResumeUINavState) => void
  onAskAIWithText?: (text: string) => void
}

function getResumeUIUrl(): string {
  if (typeof window !== 'undefined' && window.electron) {
    return 'resume-ui://app/index.html?embedded=1'
  }
  return './mock-ui/index.html?embedded=1'
}

export const ResumeUIFrame = forwardRef<ResumeUIFrameHandle, ResumeUIFrameProps>(
  ({ visible, zoomFactor = 1.0, onNavStateChange, onAskAIWithText }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement | null>(null)
    const pendingSelectionsRef = useRef<Map<string, (text: string) => void>>(new Map())
    const onNavStateChangeRef = useRef(onNavStateChange)
    const onAskAIWithTextRef = useRef(onAskAIWithText)
    const zoomFactorRef = useRef(zoomFactor)

    onNavStateChangeRef.current = onNavStateChange
    onAskAIWithTextRef.current = onAskAIWithText
    zoomFactorRef.current = zoomFactor

    const postToFrame = useCallback((payload: Record<string, any>) => {
      const win = iframeRef.current?.contentWindow
      if (!win) return
      try {
        win.postMessage(payload, '*')
      } catch (_) {}
    }, [])

    useImperativeHandle(
      ref,
      () => ({
        back: () => postToFrame({ type: 'resume-ui:back' }),
        forward: () => postToFrame({ type: 'resume-ui:forward' }),
        home: () => postToFrame({ type: 'resume-ui:home' }),
        reload: () => postToFrame({ type: 'resume-ui:reload' }),
        getSelection: () => {
          return new Promise<string>((resolve) => {
            const win = iframeRef.current?.contentWindow
            if (!win) {
              resolve('')
              return
            }
            const requestId = `sel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
            const timer = window.setTimeout(() => {
              if (pendingSelectionsRef.current.has(requestId)) {
                pendingSelectionsRef.current.delete(requestId)
                resolve('')
              }
            }, 300)

            pendingSelectionsRef.current.set(requestId, (text: string) => {
              window.clearTimeout(timer)
              resolve(text)
            })

            try {
              win.postMessage({ type: 'resume-ui:get-selection', requestId }, '*')
            } catch (_) {
              window.clearTimeout(timer)
              pendingSelectionsRef.current.delete(requestId)
              resolve('')
            }
          })
        },
      }),
      [postToFrame]
    )

    // Listen to messages coming back from the embedded Resume Workbench UI
    useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
        if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return
        const data = event.data
        if (!data || typeof data !== 'object' || typeof data.type !== 'string') return

        if (data.type === 'resume-ui:nav-state') {
          onNavStateChangeRef.current?.({
            canGoBack: Boolean(data.canGoBack),
            canGoForward: Boolean(data.canGoForward),
            title: typeof data.title === 'string' ? data.title : 'Resume Workbench UI',
            url: typeof data.url === 'string' ? data.url : 'resume-ui://app/index.html',
          })
        } else if (data.type === 'resume-ui:selection' && typeof data.requestId === 'string') {
          const resolver = pendingSelectionsRef.current.get(data.requestId)
          if (resolver) {
            pendingSelectionsRef.current.delete(data.requestId)
            resolver(typeof data.text === 'string' ? data.text : '')
          }
        } else if (data.type === 'resume-ui:ask-ai') {
          onAskAIWithTextRef.current?.(typeof data.text === 'string' ? data.text : '')
        }
      }

      window.addEventListener('message', handleMessage)
      return () => {
        window.removeEventListener('message', handleMessage)
        pendingSelectionsRef.current.forEach((resolver) => resolver(''))
        pendingSelectionsRef.current.clear()
      }
    }, [])

    // Sync zoom level whenever zoomFactor changes
    useEffect(() => {
      postToFrame({ type: 'resume-ui:set-zoom', zoomFactor })
    }, [zoomFactor, postToFrame])

    const handleLoad = () => {
      postToFrame({ type: 'resume-ui:set-zoom', zoomFactor: zoomFactorRef.current })
      postToFrame({ type: 'resume-ui:get-nav-state' })
    }

    return (
      <div
        className="resume-ui-frame-wrapper"
        style={{
          display: visible ? 'flex' : 'none',
          flex: 1,
          flexDirection: 'column',
          height: '100%',
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#f8fafc',
        }}
      >
        <iframe
          ref={iframeRef}
          src={getResumeUIUrl()}
          title="Resume Workbench UI"
          onLoad={handleLoad}
          style={{
            border: 'none',
            width: '100%',
            height: '100%',
            flex: 1,
            display: 'block',
            backgroundColor: '#f8fafc',
          }}
        />
      </div>
    )
  }
)

ResumeUIFrame.displayName = 'ResumeUIFrame'

export default ResumeUIFrame
