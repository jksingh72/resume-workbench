import React, { useEffect, useRef, useState, useCallback } from 'react'
import { PaneToolbar } from '../PaneToolbar'
import { LocalExplorer } from '../LocalExplorer'
import { ResumeWorkbench, type ResumeWorkbenchHandle } from '../resume-workbench/ResumeWorkbench'
import { NavState, BookSource } from '../../types/electron'

export interface BookPaneProps {
  style?: React.CSSProperties
  anchorRef: React.RefObject<HTMLDivElement | null>
  navState: NavState
  onNavAction: (cmd: 'back' | 'forward' | 'reload' | 'home' | 'zoom-in' | 'zoom-out' | 'zoom-reset') => void
  onAskAI: (templateKey?: string, customPrompt?: string, explicitSelection?: string) => void
  defaultAskAITemplateName?: string
  onOpenAskAITemplateModal?: () => void
  onShowNativeMenu: () => void
  onClipToNote?: () => void
  bookSources: BookSource[]
  activeBookSourceId: string
  onSelectBookSource: (id: string) => void
  onOpenBookSourceModal: () => void
  isAskingAI: boolean
  onOpenDeleteLogin: () => void
  onNotify?: (msg: string) => void
  getUISelectionRef?: React.MutableRefObject<(() => Promise<string>) | null>
}

export const BookPane: React.FC<BookPaneProps> = ({
  style,
  anchorRef,
  navState,
  onNavAction,
  onAskAI,
  defaultAskAITemplateName,
  onOpenAskAITemplateModal,
  onShowNativeMenu,
  onClipToNote,
  bookSources,
  activeBookSourceId,
  onSelectBookSource,
  onOpenBookSourceModal,
  isAskingAI,
  onOpenDeleteLogin,
  onNotify,
  getUISelectionRef,
}) => {
  const currentSource = bookSources.find((s) => s.id === activeBookSourceId) || bookSources[0] || {
    id: 'local-folder',
    name: 'Resume Workspace Folder',
    url: '',
    isLocal: true,
    isUI: false,
  }

  const isUISource = Boolean(currentSource.isUI || currentSource.id === 'resume-ui')
  const [hasMountedUI, setHasMountedUI] = useState<boolean>(isUISource)
  const workbenchRef = useRef<ResumeWorkbenchHandle | null>(null)
  const [uiNavState, setUiNavState] = useState({
    canGoBack: false,
    canGoForward: false,
    title: 'Resume Workbench UI',
    url: 'resume-ui://native/creation',
  })

  useEffect(() => {
    if (isUISource && !hasMountedUI) {
      setHasMountedUI(true)
    }
  }, [isUISource, hasMountedUI])

  // Native React DOM selection works directly via window.getSelection()
  useEffect(() => {
    if (!getUISelectionRef) return
    getUISelectionRef.current = async () => window.getSelection()?.toString().trim() || ''
    return () => {
      if (getUISelectionRef) {
        getUISelectionRef.current = null
      }
    }
  }, [getUISelectionRef])

  const localRootPath =
    !isUISource && currentSource.url && !currentSource.url.startsWith('http') && !currentSource.url.startsWith('resume-ui://')
      ? currentSource.url
      : undefined

  const effectiveNavState: NavState = isUISource
    ? {
        ...navState,
        canGoBack: uiNavState.canGoBack,
        canGoForward: uiNavState.canGoForward,
        isLoading: false,
        title: uiNavState.title,
        url: uiNavState.url,
      }
    : navState

  const handleBookNavAction = useCallback(
    (cmd: 'back' | 'forward' | 'reload' | 'home' | 'zoom-in' | 'zoom-out' | 'zoom-reset') => {
      if (isUISource && (cmd === 'back' || cmd === 'forward' || cmd === 'reload' || cmd === 'home')) {
        if (cmd === 'back') workbenchRef.current?.back()
        else if (cmd === 'forward') workbenchRef.current?.forward()
        else if (cmd === 'reload') workbenchRef.current?.reload()
        else if (cmd === 'home') workbenchRef.current?.home()
        return
      }
      onNavAction(cmd)
    },
    [isUISource, onNavAction]
  )

  return (
    <div className="pane-wrapper book-pane" style={style}>
      <PaneToolbar
        target="book"
        navState={effectiveNavState}
        onNavAction={handleBookNavAction}
        onAskAI={onAskAI}
        defaultAskAITemplateName={defaultAskAITemplateName}
        onOpenAskAITemplateModal={onOpenAskAITemplateModal}
        onShowNativeMenu={onShowNativeMenu}
        onOpenSessionModal={onOpenDeleteLogin}
        onClipToNote={onClipToNote}
        bookSources={bookSources}
        activeBookSourceId={activeBookSourceId}
        onSelectBookSource={onSelectBookSource}
        onOpenBookSourceModal={onOpenBookSourceModal}
        isAskingAI={isAskingAI}
      />

      {/* Local Explorer for Workspace Documents & Files - stays mounted to preserve folder state */}
      <div
        className="local-explorer-wrapper"
        style={{
          display: isUISource ? 'none' : 'flex',
          flex: 1,
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <LocalExplorer
          target="book"
          storageKey="resumeworkbenchl_book_explorer_state"
          rootPath={localRootPath}
          onNotify={onNotify || (() => {})}
          zoomFactor={navState.zoomFactor}
        />
      </div>

      {/* Native React Resume Workbench UI - lazily mounted on first switch to UI, then kept mounted */}
      {hasMountedUI && (
        <ResumeWorkbench
          ref={workbenchRef}
          visible={isUISource}
          zoomFactor={navState.zoomFactor}
          onNavStateChange={setUiNavState}
          onNotify={onNotify}
        />
      )}

      {/* Invisible anchor for Electron bounds synchronization */}
      <div
        className="native-view-anchor"
        ref={anchorRef}
        style={{ display: 'none', width: 0, height: 0 }}
      />
    </div>
  )
}

export default BookPane
