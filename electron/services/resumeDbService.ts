import fs from 'node:fs'
import path from 'node:path'
import type {
  DbHealthResult,
  ResumeWorkbenchData,
  StorageStatus,
} from '../../shared/resumeTypes'
import { createInitialResumeWorkbenchData } from '../../shared/resumeSeed'
import { ResumeNedbService } from './resumeNedbService'

export class ResumeDbService {
  private baseUserDataDir: string
  private legacyJsonPath: string
  private pointerPath: string
  private activeDbFolder: string
  private nedb: ResumeNedbService
  private status: StorageStatus

  constructor(legacyJsonPathOrDir: string) {
    // Support passing either legacy json file path or userData directory
    const isJsonFile = legacyJsonPathOrDir.toLowerCase().endsWith('.json')
    this.baseUserDataDir = isJsonFile ? path.dirname(legacyJsonPathOrDir) : legacyJsonPathOrDir
    this.legacyJsonPath = isJsonFile
      ? legacyJsonPathOrDir
      : path.join(this.baseUserDataDir, 'resume-workbench-data.json')
    this.pointerPath = path.join(this.baseUserDataDir, 'resume-workbench-pointer.json')

    this.activeDbFolder = this.resolveInitialDbFolder()
    this.nedb = new ResumeNedbService(this.activeDbFolder)
    this.status = {
      backend: 'nedb',
      connected: true,
      dbFolder: this.activeDbFolder,
    }
  }

  private resolveInitialDbFolder(): string {
    const defaultFolder = path.join(this.baseUserDataDir, 'nedb')
    try {
      if (fs.existsSync(this.pointerPath)) {
        const parsed = JSON.parse(fs.readFileSync(this.pointerPath, 'utf-8'))
        if (parsed?.dbFolder && typeof parsed.dbFolder === 'string' && parsed.dbFolder.trim()) {
          return path.resolve(parsed.dbFolder.trim())
        }
      }
    } catch (_) {}
    return path.resolve(defaultFolder)
  }

  private savePointer(dbFolder: string): void {
    try {
      fs.mkdirSync(this.baseUserDataDir, { recursive: true })
      fs.writeFileSync(this.pointerPath, JSON.stringify({ dbFolder: path.resolve(dbFolder) }, null, 2), 'utf-8')
    } catch (err) {
      console.warn('[ResumeDbService] Failed writing DB pointer file:', err)
    }
  }

  private switchFolderIfNeeded(requestedFolder?: string): void {
    const target = (requestedFolder || '').trim()
      ? path.resolve(requestedFolder!.trim())
      : path.resolve(path.join(this.baseUserDataDir, 'nedb'))

    if (target !== this.activeDbFolder) {
      this.activeDbFolder = target
      this.nedb = new ResumeNedbService(target)
      this.savePointer(target)
      this.status = {
        backend: 'nedb',
        connected: true,
        dbFolder: target,
        lastSavedAt: this.status.lastSavedAt,
      }
    }
  }

  private readLegacyJsonIfExists(): Partial<ResumeWorkbenchData> | null {
    try {
      if (fs.existsSync(this.legacyJsonPath)) {
        const parsed = JSON.parse(fs.readFileSync(this.legacyJsonPath, 'utf-8'))
        if (parsed && typeof parsed === 'object' && parsed.masterDataset) {
          return parsed
        }
      }
    } catch (_) {}
    return null
  }

  private mergeWithDefaults(partial: Partial<ResumeWorkbenchData> | null): ResumeWorkbenchData {
    const defaults = createInitialResumeWorkbenchData()
    const rawCfg: any = partial?.config || {}
    return {
      templates: Array.isArray(partial?.templates) ? partial!.templates : defaults.templates,
      instructions: Array.isArray(partial?.instructions) ? partial!.instructions : defaults.instructions,
      sources: Array.isArray(partial?.sources) ? partial!.sources : defaults.sources,
      masterDataset: partial?.masterDataset
        ? { ...defaults.masterDataset, ...partial.masterDataset }
        : defaults.masterDataset,
      jobs: Array.isArray(partial?.jobs) ? partial!.jobs : defaults.jobs,
      config: {
        ...defaults.config,
        dbFolder: rawCfg.dbFolder || this.activeDbFolder,
        baseFolder: rawCfg.baseFolder || '',
        instructionsFolder: rawCfg.instructionsFolder || '',
        sourcesFolder: rawCfg.sourcesFolder || '',
        templatesFolder: rawCfg.templatesFolder || '',
        jobsFolder: rawCfg.jobsFolder || '',
        exportFolder: rawCfg.exportFolder || '',
        aiMode: rawCfg.aiMode || defaults.config.aiMode,
        aiProvider: rawCfg.aiProvider || defaults.config.aiProvider,
        aiModel: rawCfg.aiModel || defaults.config.aiModel,
        aiApiKey: rawCfg.aiApiKey || '',
        aiBaseUrl: rawCfg.aiBaseUrl || '',
        candidateName: rawCfg.candidateName || defaults.config.candidateName,
      },
      updatedAt: partial?.updatedAt || new Date().toISOString(),
    }
  }

  public getStatus(): StorageStatus {
    return { ...this.status }
  }

  public async loadAll(): Promise<{ data: ResumeWorkbenchData; status: StorageStatus }> {
    try {
      const existing = await this.nedb.readAll()
      if (existing) {
        const merged = this.mergeWithDefaults(existing)
        this.status = {
          backend: 'nedb',
          connected: true,
          dbFolder: this.activeDbFolder,
          lastSavedAt: merged.updatedAt,
        }
        return { data: merged, status: this.getStatus() }
      }

      // First run in this NeDB folder: migrate legacy JSON if present, otherwise seed Hylifen
      const legacy = this.readLegacyJsonIfExists()
      const initial = this.mergeWithDefaults(legacy)
      await this.nedb.writeAll(initial)
      this.savePointer(this.activeDbFolder)
      this.status = {
        backend: 'nedb',
        connected: true,
        dbFolder: this.activeDbFolder,
        lastSavedAt: initial.updatedAt,
      }
      return { data: initial, status: this.getStatus() }
    } catch (err: any) {
      this.status = {
        backend: 'nedb',
        connected: false,
        dbFolder: this.activeDbFolder,
        error: err?.message || 'Failed loading NeDB collections.',
      }
      return { data: this.mergeWithDefaults(null), status: this.getStatus() }
    }
  }

  public async saveAll(data: ResumeWorkbenchData): Promise<{ data: ResumeWorkbenchData; status: StorageStatus }> {
    try {
      this.switchFolderIfNeeded(data?.config?.dbFolder)
      const stamped: ResumeWorkbenchData = {
        ...this.mergeWithDefaults(data),
        updatedAt: new Date().toISOString(),
      }
      stamped.config.dbFolder = this.activeDbFolder
      await this.nedb.writeAll(stamped)
      this.status = {
        backend: 'nedb',
        connected: true,
        dbFolder: this.activeDbFolder,
        lastSavedAt: stamped.updatedAt,
      }
      return { data: stamped, status: this.getStatus() }
    } catch (err: any) {
      this.status = {
        backend: 'nedb',
        connected: false,
        dbFolder: this.activeDbFolder,
        error: err?.message || 'Failed saving to NeDB.',
      }
      return { data, status: this.getStatus() }
    }
  }

  public async resetToSeed(): Promise<{ data: ResumeWorkbenchData; status: StorageStatus }> {
    const current = await this.loadAll()
    const seed = createInitialResumeWorkbenchData()
    seed.config = { ...seed.config, ...current.data.config, dbFolder: this.activeDbFolder }
    return this.saveAll(seed)
  }

  public async checkHealth(customFolder?: string): Promise<DbHealthResult> {
    if (customFolder && customFolder.trim() && path.resolve(customFolder.trim()) !== this.activeDbFolder) {
      const probe = new ResumeNedbService(customFolder.trim())
      return probe.checkHealth()
    }
    return this.nedb.checkHealth()
  }

  public async compactAll(): Promise<{ success: boolean; message: string }> {
    return this.nedb.compactAll()
  }

  public async backupNow(): Promise<{ success: boolean; backupPath?: string; error?: string }> {
    return this.nedb.backupNow()
  }

  public async close(): Promise<void> {
    // Embedded NeDB requires no remote socket teardown; compact on clean exit if loaded
    await this.nedb.compactAll().catch(() => {})
  }
}
