import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import {
  BookSource,
  BookSourceSettings,
  DEFAULT_BOOK_SOURCES,
  RESUME_UI_SOURCE_ID,
  RESUME_UI_URL,
  isUIBookSource,
  normalizeLoadedBookSources,
  normalizeSavedBookSources,
} from './bookSourceHelpers'

export type { BookSource, BookSourceSettings }
export {
  DEFAULT_BOOK_SOURCES,
  RESUME_UI_SOURCE_ID,
  RESUME_UI_URL,
  isUIBookSource,
  normalizeLoadedBookSources,
  normalizeSavedBookSources,
}

export class BookSourceManager {
  private configPath: string
  private documentsPath: string
  private data: BookSourceSettings

  constructor(options?: { configPath?: string; documentsPath?: string }) {
    this.configPath = options?.configPath || path.join(app.getPath('userData'), 'resumeworkbenchl-book-sources.json')
    this.documentsPath = options?.documentsPath || app.getPath('documents')
    this.data = this.loadConfig()
  }

  private loadConfig(): BookSourceSettings {
    try {
      const legacyPath = path.join(path.dirname(this.configPath), 'rfpresponse-book-sources.json')
      const readPath = fs.existsSync(this.configPath)
        ? this.configPath
        : fs.existsSync(legacyPath)
          ? legacyPath
          : null
      if (readPath) {
        const raw = fs.readFileSync(readPath, 'utf-8')
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
          const validated = normalizeLoadedBookSources(parsed.sources, this.documentsPath)
          const activeSourceId =
            validated.find((s: BookSource) => s.id === parsed.activeSourceId)?.id || validated[0].id

          const migrated: BookSourceSettings = {
            sources: validated,
            activeSourceId,
            zoomLevels: parsed.zoomLevels && typeof parsed.zoomLevels === 'object' ? parsed.zoomLevels : {},
          }
          if (
            validated.length !== parsed.sources.length ||
            JSON.stringify(validated) !== JSON.stringify(parsed.sources)
          ) {
            this.data = migrated
            this.saveConfig()
          }
          return migrated
        }
      }
    } catch (err) {
      console.error('[BookSourceManager] Failed to read config, falling back to defaults:', err)
    }

    const defaultSettings: BookSourceSettings = {
      sources: DEFAULT_BOOK_SOURCES.map((preset) =>
        preset.isUI
          ? { ...preset }
          : {
              ...preset,
              url: preset.url || this.documentsPath,
              isLocal: true,
              isUI: false,
            }
      ),
      activeSourceId: 'local-folder',
      zoomLevels: {},
    }
    this.data = defaultSettings
    this.saveConfig()
    return defaultSettings
  }

  private saveConfig() {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.data, null, 2), 'utf-8')
    } catch (err) {
      console.error('[BookSourceManager] Failed to save config:', err)
    }
  }

  public getData(): BookSourceSettings {
    return {
      sources: [...this.data.sources],
      activeSourceId: this.data.activeSourceId,
      zoomLevels: this.data.zoomLevels ? { ...this.data.zoomLevels } : {},
    }
  }

  public getZoom(sourceId: string): number {
    return this.data.zoomLevels?.[sourceId] ?? 1.0
  }

  public setZoom(sourceId: string, zoom: number): void {
    if (!this.data.zoomLevels) {
      this.data.zoomLevels = {}
    }
    this.data.zoomLevels[sourceId] = Number(zoom.toFixed(2))
    this.saveConfig()
  }

  public getActiveSource(): BookSource {
    const active = this.data.sources.find((s) => s.id === this.data.activeSourceId)
    return active || this.data.sources[0] || DEFAULT_BOOK_SOURCES[0]
  }

  public setActiveSource(id: string): BookSource | null {
    const target = this.data.sources.find((s) => s.id === id)
    if (!target) return null

    this.data.activeSourceId = id
    this.saveConfig()
    return target
  }

  public saveSources(sources: BookSource[], activeSourceId?: string): BookSourceSettings {
    const validated = normalizeSavedBookSources(sources, this.documentsPath)

    const newActiveId =
      (activeSourceId && validated.some((s) => s.id === activeSourceId)
        ? activeSourceId
        : validated.some((s) => s.id === this.data.activeSourceId)
          ? this.data.activeSourceId
          : validated[0].id)

    this.data = {
      sources: validated,
      activeSourceId: newActiveId,
      zoomLevels: this.data.zoomLevels,
    }

    this.saveConfig()
    return this.getData()
  }
}
