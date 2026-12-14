import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export interface DirectoryEntryInfo {
  name: string
  path: string
  isHidden: boolean
}

export interface DirectoryListingResult {
  success: boolean
  currentPath: string
  parentPath: string | null
  directories: DirectoryEntryInfo[]
  error?: string
}

export function buildDefaultStorageSubfolders(rootFolder: string): {
  dbFolder: string
  instructionsFolder: string
  sourcesFolder: string
  templatesFolder: string
  jobsFolder: string
  exportFolder: string
} {
  const clean = String(rootFolder || '').trim().replace(/[\\/]+$/, '')
  const sep = clean.includes('\\') && !clean.includes('/') ? '\\' : '/'
  const join = (sub: string) => (clean ? `${clean}${sep}${sub}` : '')
  return {
    dbFolder: join('database'),
    instructionsFolder: join('prompt'),
    sourcesFolder: join('sourcedocuments'),
    templatesFolder: join('resumetemplates'),
    jobsFolder: join('jobs'),
    exportFolder: join('resumes'),
  }
}

export function listSubdirectories(
  dirPath?: string,
  showHidden: boolean = true
): DirectoryListingResult {
  try {
    let target = (dirPath || '').trim()
    if (!target || !fs.existsSync(target)) {
      target = os.homedir()
    }
    target = path.resolve(target)

    const stat = fs.statSync(target)
    if (!stat.isDirectory()) {
      target = path.dirname(target)
    }

    const entries = fs.readdirSync(target, { withFileTypes: true })
    const directories: DirectoryEntryInfo[] = []

    for (const entry of entries) {
      let isDir = entry.isDirectory()
      if (!isDir && entry.isSymbolicLink()) {
        try {
          isDir = fs.statSync(path.join(target, entry.name)).isDirectory()
        } catch {
          isDir = false
        }
      }
      if (!isDir) continue

      const isHidden = entry.name.startsWith('.')
      if (isHidden && !showHidden) continue

      directories.push({
        name: entry.name,
        path: path.join(target, entry.name),
        isHidden,
      })
    }

    directories.sort((a, b) => {
      if (a.isHidden !== b.isHidden) return a.isHidden ? 1 : -1
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    })

    const parent = path.dirname(target)
    return {
      success: true,
      currentPath: target,
      parentPath: parent !== target ? parent : null,
      directories,
    }
  } catch (err: any) {
    return {
      success: false,
      currentPath: dirPath || os.homedir(),
      parentPath: null,
      directories: [],
      error: err?.message || 'Unable to read directory.',
    }
  }
}
