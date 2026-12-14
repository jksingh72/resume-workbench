import fs from 'node:fs'
import path from 'node:path'
import type { AiInstruction, InstructionCategory } from '../../shared/resumeTypes'

const VALID_CATEGORIES = new Set<InstructionCategory>([
  'Master Compilation',
  'Master Enrichment',
  'Fitment Analysis',
  'Resume Generation',
  'Section Refinement',
])

export function sanitizeInstructionFileName(name: string): string {
  const base = String(name || '')
    .trim()
    .replace(/\.md$/i, '')
    .replace(/\.{2,}/g, '_')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '')
  return `${base || 'instruction'}.md`
}

function escapeYamlScalar(value: string): string {
  const clean = String(value ?? '').replace(/\r?\n/g, ' ').trim()
  if (!clean) return '""'
  if (/[:#[\]{}&*!|>'"%@`]|^\s|\s$/.test(clean)) {
    return JSON.stringify(clean)
  }
  return clean
}

function unquoteYamlScalar(raw: string): string {
  const trimmed = raw.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    try {
      if (trimmed.startsWith('"')) return JSON.parse(trimmed)
      return trimmed.slice(1, -1)
    } catch {
      return trimmed.slice(1, -1)
    }
  }
  return trimmed
}

export function serializeInstructionMarkdown(inst: AiInstruction): string {
  const lines = [
    '---',
    `id: ${escapeYamlScalar(inst.id)}`,
    `name: ${escapeYamlScalar(inst.name)}`,
    `category: ${escapeYamlScalar(inst.category)}`,
    `version: ${Number(inst.version) || 1}`,
    `active: ${inst.active !== false ? 'true' : 'false'}`,
    `description: ${escapeYamlScalar(inst.description || '')}`,
    `updatedAt: ${escapeYamlScalar(inst.updatedAt || new Date().toISOString().slice(0, 16).replace('T', ' '))}`,
    '---',
    '',
    (inst.promptText || '').trim(),
    '',
  ]
  return lines.join('\n')
}

export function parseInstructionMarkdown(raw: string, filePath: string): AiInstruction {
  const fileName = path.basename(filePath)
  const fallbackName = fileName.replace(/\.(md|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Instruction'
  const normalized = String(raw || '').replace(/\r\n?/g, '\n')

  const meta: Record<string, string> = {}
  let body = normalized.trim()

  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (fmMatch) {
    const fmBlock = fmMatch[1]
    body = (fmMatch[2] || '').trim()
    for (const line of fmBlock.split('\n')) {
      const idx = line.indexOf(':')
      if (idx > 0) {
        const key = line.slice(0, idx).trim()
        const val = unquoteYamlScalar(line.slice(idx + 1))
        meta[key] = val
      }
    }
  }

  const rawCat = meta.category as InstructionCategory
  const category: InstructionCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'Master Enrichment'

  return {
    id: meta.id || `inst-file-${fileName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: meta.name || fallbackName,
    category,
    version: Math.max(1, Number.parseInt(meta.version || '1', 10) || 1),
    active: meta.active !== 'false',
    description: meta.description || '',
    promptText: body,
    fileName,
    filePath: path.resolve(filePath),
    updatedAt: meta.updatedAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
  }
}

function resolveInsideFolder(folderPath: string, fileName: string): string {
  const base = path.resolve(folderPath)
  const safeName = path.basename(fileName)
  const target = path.resolve(base, safeName)
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error('Invalid instruction file path outside configured folder.')
  }
  return target
}

export function saveInstructionToFolder(
  folderPath: string,
  inst: AiInstruction,
  previousFileName?: string
): AiInstruction {
  const cleanFolder = (folderPath || '').trim()
  if (!cleanFolder) {
    throw new Error('AI Instructions folder is not configured.')
  }
  fs.mkdirSync(cleanFolder, { recursive: true })

  const nextFileName = sanitizeInstructionFileName(inst.name)
  const targetPath = resolveInsideFolder(cleanFolder, nextFileName)
  const updated: AiInstruction = {
    ...inst,
    name: inst.name.trim(),
    fileName: nextFileName,
    filePath: targetPath,
    updatedAt: inst.updatedAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
  }

  fs.writeFileSync(targetPath, serializeInstructionMarkdown(updated), 'utf-8')

  if (previousFileName && previousFileName !== nextFileName) {
    try {
      const oldPath = resolveInsideFolder(cleanFolder, previousFileName)
      if (oldPath !== targetPath && fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath)
      }
    } catch (_) { }
  }

  return updated
}

export function deleteInstructionFromFolder(folderPath: string, fileName: string): boolean {
  const cleanFolder = (folderPath || '').trim()
  if (!cleanFolder || !fileName) return false
  try {
    const targetPath = resolveInsideFolder(cleanFolder, fileName)
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath)
      return true
    }
  } catch (_) { }
  return false
}

export function loadInstructionsFromFolder(folderPath: string): AiInstruction[] {
  const cleanFolder = (folderPath || '').trim()
  if (!cleanFolder || !fs.existsSync(cleanFolder)) return []

  const entries = fs.readdirSync(cleanFolder, { withFileTypes: true })
  const loaded: AiInstruction[] = []

  for (const entry of entries) {
    if (!entry.isFile()) continue
    if (!/\.(md|txt)$/i.test(entry.name)) continue
    const fullPath = path.join(cleanFolder, entry.name)
    try {
      const raw = fs.readFileSync(fullPath, 'utf-8')
      loaded.push(parseInstructionMarkdown(raw, fullPath))
    } catch (_) { }
  }

  loaded.sort((a, b) => a.name.localeCompare(b.name))
  return loaded
}

export function syncInstructionsToFolder(
  folderPath: string,
  instructions: AiInstruction[]
): AiInstruction[] {
  const cleanFolder = (folderPath || '').trim()
  if (!cleanFolder) {
    throw new Error('AI Instructions folder is not configured.')
  }
  fs.mkdirSync(cleanFolder, { recursive: true })
  return instructions.map((inst) => saveInstructionToFolder(cleanFolder, inst, inst.fileName))
}

export function copyFileToStorageFolder(
  sourcePath: string,
  targetFolder: string
): { fileName: string; filePath: string } {
  const cleanFolder = (targetFolder || '').trim()
  if (!cleanFolder) {
    return { fileName: path.basename(sourcePath), filePath: sourcePath }
  }
  fs.mkdirSync(cleanFolder, { recursive: true })
  const fileName = path.basename(sourcePath)
  const destPath = path.resolve(cleanFolder, fileName)
  if (path.resolve(sourcePath) !== destPath && fs.existsSync(sourcePath)) {
    fs.copyFileSync(sourcePath, destPath)
  }
  return { fileName, filePath: destPath }
}
