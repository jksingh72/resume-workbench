import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'

export interface BookSource {
  id: string
  name: string
  url: string
  isPreset?: boolean
  isLocal?: boolean
}

export interface BookSourceSettings {
  sources: BookSource[]
  activeSourceId: string
  zoomLevels?: Record<string, number>
}

export const DEFAULT_BOOK_SOURCES: BookSource[] = [
  {
    id: 'local-folder',
    name: 'RFP Workspace Folder',
    url: '',
    isPreset: true,
    isLocal: true,
  },
]

export class BookSourceManager {
  private configPath: string
  private data: BookSourceSettings

  constructor() {
    this.configPath = path.join(app.getPath('userData'), 'rfpresponse-book-sources.json')
    this.data = this.loadConfig()
  }

  private loadConfig(): BookSourceSettings {
    try {
      if (fs.existsSync(this.configPath)) {
        const raw = fs.readFileSync(this.configPath, 'utf-8')
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
          const validated = parsed.sources.map((s: BookSource) => ({
            ...s,
            isLocal: true,
            url: s.url && fs.existsSync(s.url) ? s.url : app.getPath('documents'),
          }))
          const activeSourceId =
            validated.find((s: BookSource) => s.id === parsed.activeSourceId)?.id || validated[0].id

          return {
            sources: validated,
            activeSourceId,
            zoomLevels: parsed.zoomLevels && typeof parsed.zoomLevels === 'object' ? parsed.zoomLevels : {},
          }
        }
      }
    } catch (err) {
      console.error('[BookSourceManager] Failed to read config, falling back to defaults:', err)
    }

    const defaultSettings: BookSourceSettings = {
      sources: [
        {
          id: 'local-folder',
          name: 'RFP Workspace Folder',
          url: app.getPath('documents'),
          isPreset: true,
          isLocal: true,
        },
      ],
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
    // Preserve presets
    const presetMap = new Map(DEFAULT_BOOK_SOURCES.map((p) => [p.id, p]))

    const validated: BookSource[] = []
    const seenIds = new Set<string>()

    for (const s of sources) {
      if (!s.id || seenIds.has(s.id)) continue
      seenIds.add(s.id)

      if (presetMap.has(s.id)) {
        const preset = presetMap.get(s.id)!
        validated.push({
          ...preset,
          name: s.name?.trim() || preset.name,
          url: s.url?.trim() || preset.url || app.getPath('documents'),
          isLocal: true,
          isPreset: true,
        })
      } else {
        const cleanName = s.name?.trim() || 'Custom Folder'
        const cleanUrl = s.url?.trim() || app.getPath('documents')
        validated.push({
          id: s.id,
          name: cleanName,
          url: cleanUrl,
          isPreset: false,
          isLocal: true,
        })
      }
    }

    // Ensure all presets are present
    for (const preset of DEFAULT_BOOK_SOURCES) {
      if (!seenIds.has(preset.id)) {
        validated.push({
          ...preset,
          url: preset.url || app.getPath('documents'),
          isLocal: true,
        })
      }
    }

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
