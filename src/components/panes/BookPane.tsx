import React from 'react'
import { PaneToolbar } from '../PaneToolbar'
import { LocalExplorer } from '../LocalExplorer'
import { NavState, BookSource } from '../../types/electron'

export interface BookPaneProps {
  style?: React.CSSProperties
  anchorRef: React.RefObject<HTMLDivElement | null>
  navState: NavState
  onNavAction: (cmd: 'back' | 'forward' | 'reload' | 'home' | 'zoom-in' | 'zoom-out' | 'zoom-reset') => void
  onAskAI: (templateKey?: string, customPrompt?: string) => void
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
}) => {
  const currentSource = bookSources.find((s) => s.id === activeBookSourceId) || bookSources[0] || {
    id: 'local-folder',
    name: 'RFP Workspace Folder',
    url: '',
    isLocal: true,
  }

  const localRootPath = currentSource.url && !currentSource.url.startsWith('http') ? currentSource.url : undefined

  return (
    <div className="pane-wrapper book-pane" style={style}>
      <PaneToolbar
        target="book"
        navState={navState}
        onNavAction={onNavAction}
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

      {/* Local Explorer for RFP Documents & Files - always active and mounted */}
      <div
        className="local-explorer-wrapper"
        style={{
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <LocalExplorer
          target="book"
          storageKey="rfpresponse_book_explorer_state"
          rootPath={localRootPath}
          onNotify={onNotify || (() => {})}
          zoomFactor={navState.zoomFactor}
        />
      </div>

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
