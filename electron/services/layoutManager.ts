import { BrowserWindow, Rectangle } from 'electron'
import { BookViewHandler } from '../views/bookViewHandler'
import { AIViewHandler } from '../views/aiViewHandler'

export interface DOMBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface ActivePanesState {
  book: boolean
  ai: boolean
}

export class LayoutManager {
  private mainWindow: BrowserWindow
  private bookHandler: BookViewHandler
  private aiHandler: AIViewHandler

  private currentSplitRatio = 50
  private currentIsSwapped = false
  private activePanes: ActivePanesState = { book: true, ai: true }
  private modalHidden = { book: false, ai: false }
  private isModalOpen = false
  private isDraggingSplitter = false
  private lastMeasuredBounds: {
    book?: DOMBounds
    ai?: DOMBounds
    activePanes?: ActivePanesState
  } | null = null
  private lastContentSize: { width: number; height: number } | null = null

  constructor(
    mainWindow: BrowserWindow,
    bookHandler: BookViewHandler,
    aiHandler: AIViewHandler
  ) {
    this.mainWindow = mainWindow
    this.bookHandler = bookHandler
    this.aiHandler = aiHandler
  }

  public setSplit(ratio: number, isSwapped?: boolean, activePanes?: ActivePanesState) {
    let changed = false
    if (typeof ratio === 'number' && Math.abs(this.currentSplitRatio - ratio) > 0.001) {
      this.currentSplitRatio = ratio
      changed = true
    }
    if (typeof isSwapped === 'boolean' && this.currentIsSwapped !== isSwapped) {
      this.currentIsSwapped = isSwapped
      changed = true
    }
    if (activePanes) {
      if (
        this.activePanes.book !== Boolean(activePanes.book) ||
        this.activePanes.ai !== Boolean(activePanes.ai)
      ) {
        this.activePanes = {
          book: Boolean(activePanes.book),
          ai: Boolean(activePanes.ai),
        }
        changed = true
      }
    }
    if (changed) {
      this.lastMeasuredBounds = null
    }
    if (!this.isDraggingSplitter) {
      this.applyBounds()
    }
  }

  public setViewsDragging(isDragging: boolean) {
    this.isDraggingSplitter = isDragging
    if (this.isModalOpen) return

    if (isDragging) {
      this.bookHandler.setVisible(false)
      this.aiHandler.setVisible(false)
    } else {
      this.bookHandler.setVisible(this.activePanes.book && !this.modalHidden.book)
      this.aiHandler.setVisible(this.activePanes.ai && !this.modalHidden.ai)
      this.applyBounds()
    }
  }

  public setVerticalSplit(_ratio: number) {
    // Dual view does not have vertical split (only book and ai panes)
  }

  public setViewsVisible(params: boolean | { target?: 'book' | 'ai' | 'note' | 'all'; visible: boolean }) {
    const visible = typeof params === 'boolean' ? params : params.visible
    this.isModalOpen = !visible

    if (!visible) {
      this.modalHidden = { book: true, ai: true }
      // Physically detach every single child view from mainWindow
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        while (this.mainWindow.contentView.children.length > 0) {
          try {
            this.mainWindow.contentView.removeChildView(this.mainWindow.contentView.children[0])
          } catch (_) {
            break
          }
        }
      }
      this.bookHandler.setVisible(false)
      this.aiHandler.setVisible(false)
    } else {
      this.modalHidden = { book: false, ai: false }
      this.bookHandler.setVisible(this.activePanes.book)
      this.aiHandler.setVisible(this.activePanes.ai)
      if (this.lastMeasuredBounds) {
        this.updateMeasuredBounds(this.lastMeasuredBounds)
      } else {
        this.applyBounds()
      }
    }
  }

  private normalizeAndClampRect(
    raw: DOMBounds,
    contentWidth: number,
    contentHeight: number,
    scale: number
  ): Rectangle {
    const x = Math.max(0, Math.min(contentWidth, Math.round(raw.x * scale)))
    const y = Math.max(0, Math.min(contentHeight, Math.round(raw.y * scale)))
    const width = Math.max(0, Math.min(contentWidth - x, Math.round(raw.width * scale)))
    const height = Math.max(0, Math.min(contentHeight - y, Math.round(raw.height * scale)))
    return { x, y, width, height }
  }

  public updateMeasuredBounds(bounds: {
    book?: DOMBounds
    ai?: DOMBounds
    activePanes?: ActivePanesState
  }) {
    if (!this.mainWindow || this.mainWindow.isDestroyed() || this.mainWindow.isMinimized()) return

    if (bounds.activePanes) {
      this.activePanes = {
        book: Boolean(bounds.activePanes.book),
        ai: Boolean(bounds.activePanes.ai),
      }
    } else {
      const hasAnyPositiveRect =
        Boolean(bounds.book && bounds.book.width > 0 && bounds.book.height > 0) ||
        Boolean(bounds.ai && bounds.ai.width > 0 && bounds.ai.height > 0)
      if (hasAnyPositiveRect) {
        this.activePanes = {
          book: Boolean(bounds.book && bounds.book.width > 0 && bounds.book.height > 0),
          ai: Boolean(bounds.ai && bounds.ai.width > 0 && bounds.ai.height > 0),
        }
      }
    }

    const contentBounds = this.mainWindow.contentView.getBounds()
    const contentWidth = Math.max(0, contentBounds.width)
    const contentHeight = Math.max(0, contentBounds.height)
    if (contentWidth <= 0 || contentHeight <= 0) return

    this.lastMeasuredBounds = bounds
    this.lastContentSize = { width: contentWidth, height: contentHeight }
    if (this.isModalOpen || this.isDraggingSplitter) return

    let scale = 1.0
    try {
      const zoomFactor = this.mainWindow.webContents.getZoomFactor()
      if (zoomFactor > 0 && Math.abs(zoomFactor - 1.0) > 0.001) {
        scale = zoomFactor
        this.mainWindow.webContents.setZoomFactor(1.0)
        this.mainWindow.webContents.setZoomLevel(0)
      }
    } catch (_) {}

    const { book, ai } = bounds

    if (book && typeof book.x === 'number') {
      const rect = this.normalizeAndClampRect(book, contentWidth, contentHeight, scale)
      const isVisible = rect.width > 0 && rect.height > 0 && !this.modalHidden.book && this.activePanes.book
      this.bookHandler.setVisible(isVisible)
      if (isVisible) {
        this.bookHandler.setBounds(rect)
      }
    }

    if (ai && typeof ai.x === 'number') {
      const rect = this.normalizeAndClampRect(ai, contentWidth, contentHeight, scale)
      const isVisible = rect.width > 0 && rect.height > 0 && !this.modalHidden.ai && this.activePanes.ai
      this.aiHandler.setVisible(isVisible)
      if (isVisible) {
        this.aiHandler.setBounds(rect)
      }
    }
  }

  public applyBounds() {
    if (!this.mainWindow || this.mainWindow.isDestroyed() || this.mainWindow.isMinimized()) return
    if (this.isModalOpen || this.isDraggingSplitter) return

    const bounds = this.mainWindow.contentView.getBounds()
    if (bounds.width <= 0 || bounds.height <= 0) return

    if (
      this.lastMeasuredBounds &&
      this.lastContentSize &&
      this.lastContentSize.width === bounds.width &&
      this.lastContentSize.height === bounds.height
    ) {
      this.updateMeasuredBounds(this.lastMeasuredBounds)
      return
    }

    const headerHeight = 44
    const paneToolbarHeight = 38
    const topBarHeight = headerHeight + paneToolbarHeight
    const verticalSplitterWidth = 9

    const availableWidth = bounds.width
    const fullContentHeight = Math.max(0, bounds.height - topBarHeight)
    const hiddenBounds: Rectangle = { x: 0, y: topBarHeight, width: 0, height: 0 }

    if (this.currentSplitRatio >= 99) {
      const fullBounds = { x: 0, y: topBarHeight, width: availableWidth, height: fullContentHeight }
      if (!this.currentIsSwapped) {
        this.bookHandler.setVisible(this.activePanes.book && !this.modalHidden.book)
        this.bookHandler.setBounds(fullBounds)
        this.aiHandler.setVisible(false)
        this.aiHandler.setBounds(hiddenBounds)
      } else {
        this.aiHandler.setVisible(this.activePanes.ai && !this.modalHidden.ai)
        this.aiHandler.setBounds(fullBounds)
        this.bookHandler.setVisible(false)
        this.bookHandler.setBounds(hiddenBounds)
      }
      return
    }

    if (this.currentSplitRatio <= 1) {
      const fullBounds = { x: 0, y: topBarHeight, width: availableWidth, height: fullContentHeight }
      if (!this.currentIsSwapped) {
        this.bookHandler.setVisible(false)
        this.bookHandler.setBounds(hiddenBounds)
        this.aiHandler.setVisible(this.activePanes.ai && !this.modalHidden.ai)
        this.aiHandler.setBounds(fullBounds)
      } else {
        this.aiHandler.setVisible(false)
        this.aiHandler.setBounds(hiddenBounds)
        this.bookHandler.setVisible(this.activePanes.book && !this.modalHidden.book)
        this.bookHandler.setBounds(fullBounds)
      }
      return
    }

    const leftRatio = this.currentSplitRatio / 100
    const leftWidth = Math.max(0, Math.round((availableWidth - verticalSplitterWidth) * leftRatio))
    const rightWidth = Math.max(0, availableWidth - verticalSplitterWidth - leftWidth)
    const rightX = leftWidth + verticalSplitterWidth

    const leftColBounds: Rectangle = { x: 0, y: topBarHeight, width: leftWidth, height: fullContentHeight }
    const rightColBounds: Rectangle = { x: rightX, y: topBarHeight, width: rightWidth, height: fullContentHeight }

    this.bookHandler.setVisible(!this.modalHidden.book && this.activePanes.book)
    this.aiHandler.setVisible(!this.modalHidden.ai && this.activePanes.ai)

    if (!this.currentIsSwapped) {
      this.bookHandler.setBounds(leftColBounds)
      this.aiHandler.setBounds(rightColBounds)
    } else {
      this.aiHandler.setBounds(leftColBounds)
      this.bookHandler.setBounds(rightColBounds)
    }
  }
}
