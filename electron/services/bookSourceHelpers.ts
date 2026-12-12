import fs from 'node:fs'

export interface BookSource {
  id: string
  name: string
  url: string
  isPreset?: boolean
  isLocal?: boolean
  isUI?: boolean
}

export interface BookSourceSettings {
  sources: BookSource[]
  activeSourceId: string
  zoomLevels?: Record<string, number>
}

export const RESUME_UI_SOURCE_ID = 'resume-ui'
export const RESUME_UI_URL = 'resume-ui://app/index.html'

export const DEFAULT_BOOK_SOURCES: BookSource[] = [
  {
    id: 'local-folder',
    name: 'Resume Workspace Folder',
    url: '',
    isPreset: true,
    isLocal: true,
    isUI: false,
  },
  {
    id: RESUME_UI_SOURCE_ID,
    name: 'UI',
    url: RESUME_UI_URL,
    isPreset: true,
    isLocal: false,
    isUI: true,
  },
]

export function isUIBookSource(source?: Partial<BookSource> | null): boolean {
  return Boolean(source && (source.isUI || source.id === RESUME_UI_SOURCE_ID))
}

export function normalizeLoadedBookSources(
  rawSources: BookSource[],
  documentsPath: string,
  pathExists: (p: string) => boolean = fs.existsSync
): BookSource[] {
  const validated: BookSource[] = []
  const seenIds = new Set<string>()

  for (const s of rawSources) {
    if (!s?.id || seenIds.has(s.id)) continue
    seenIds.add(s.id)

    if (isUIBookSource(s)) {
      validated.push({
        id: RESUME_UI_SOURCE_ID,
        name: s.name?.trim() || 'UI',
        url: RESUME_UI_URL,
        isPreset: true,
        isLocal: false,
        isUI: true,
      })
    } else {
      const upgradedName =
        s.id === 'local-folder' &&
        (!s.name || s.name === 'RFP Workspace Folder' || s.name === 'Workspace Folder')
          ? 'Resume Workspace Folder'
          : s.name
      validated.push({
        ...s,
        name: upgradedName,
        isLocal: true,
        isUI: false,
        url: s.url && pathExists(s.url) ? s.url : documentsPath,
      })
    }
  }

  for (const preset of DEFAULT_BOOK_SOURCES) {
    if (!seenIds.has(preset.id)) {
      validated.push(
        preset.isUI
          ? { ...preset }
          : {
              ...preset,
              url: preset.url || documentsPath,
              isLocal: true,
              isUI: false,
            }
      )
    }
  }

  return validated
}

export function normalizeSavedBookSources(
  sources: BookSource[],
  documentsPath: string
): BookSource[] {
  const presetMap = new Map(DEFAULT_BOOK_SOURCES.map((p) => [p.id, p]))
  const validated: BookSource[] = []
  const seenIds = new Set<string>()

  for (const s of sources) {
    if (!s?.id || seenIds.has(s.id)) continue
    seenIds.add(s.id)

    if (isUIBookSource(s)) {
      validated.push({
        id: RESUME_UI_SOURCE_ID,
        name: s.name?.trim() || 'UI',
        url: RESUME_UI_URL,
        isPreset: true,
        isLocal: false,
        isUI: true,
      })
    } else if (presetMap.has(s.id)) {
      const preset = presetMap.get(s.id)!
      validated.push({
        ...preset,
        name: s.name?.trim() || preset.name,
        url: s.url?.trim() || preset.url || documentsPath,
        isLocal: true,
        isUI: false,
        isPreset: true,
      })
    } else {
      const cleanName = s.name?.trim() || 'Custom Folder'
      const cleanUrl = s.url?.trim() || documentsPath
      validated.push({
        id: s.id,
        name: cleanName,
        url: cleanUrl,
        isPreset: false,
        isLocal: true,
        isUI: false,
      })
    }
  }

  // Ensure all presets are present
  for (const preset of DEFAULT_BOOK_SOURCES) {
    if (!seenIds.has(preset.id)) {
      validated.push(
        preset.isUI
          ? { ...preset }
          : {
              ...preset,
              url: preset.url || documentsPath,
              isLocal: true,
              isUI: false,
            }
      )
    }
  }

  return validated
}
