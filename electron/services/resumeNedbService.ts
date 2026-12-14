import fs from 'node:fs'
import path from 'node:path'
import Datastore from '@seald-io/nedb'
import type {
  DbCollectionStat,
  DbHealthResult,
  ResumeTemplate,
  ResumeWorkbenchData,
} from '../../shared/resumeTypes'

type CollectionKey =
  | 'config'
  | 'templates'
  | 'instructions'
  | 'source_documents'
  | 'master_experience'
  | 'jobs'

const COLLECTION_KEYS: CollectionKey[] = [
  'config',
  'templates',
  'instructions',
  'source_documents',
  'master_experience',
  'jobs',
]

export class ResumeNedbService {
  private dbFolder: string
  private stores: Record<CollectionKey, Datastore<any>> | null = null
  private loaded = false

  constructor(dbFolder: string) {
    this.dbFolder = path.resolve(dbFolder)
  }

  public getDbFolder(): string {
    return this.dbFolder
  }

  private async ensureLoaded(): Promise<Record<CollectionKey, Datastore<any>>> {
    if (this.stores && this.loaded) {
      return this.stores
    }

    fs.mkdirSync(this.dbFolder, { recursive: true })

    // Seamless one-time rename from legacy job_opportunities.db -> jobs.db
    const legacyJobsFile = path.join(this.dbFolder, 'job_opportunities.db')
    const newJobsFile = path.join(this.dbFolder, 'jobs.db')
    if (fs.existsSync(legacyJobsFile) && !fs.existsSync(newJobsFile)) {
      try {
        fs.copyFileSync(legacyJobsFile, newJobsFile)
      } catch (_) { }
    }

    const created = {} as Record<CollectionKey, Datastore<any>>
    for (const key of COLLECTION_KEYS) {
      const ds = new Datastore({
        filename: path.join(this.dbFolder, `${key}.db`),
        autoload: false,
      })
      await ds.loadDatabaseAsync()
      created[key] = ds
    }

    this.stores = created
    this.loaded = true
    return created
  }

  public async hasMasterDataset(): Promise<boolean> {
    const stores = await this.ensureLoaded()
    const doc = await stores.master_experience.findOneAsync({})
    return Boolean(doc)
  }

  private stripInternalId<T extends Record<string, any>>(doc: T): T {
    const clone = { ...doc }
    if (clone.id && clone._id === clone.id) {
      delete clone._id
    }
    return clone
  }

  private normalizeTemplateRecord(raw: any): ResumeTemplate {
    const fullPath = String(raw?.fullPath || raw?.filePath || '').trim()
    const fileName = String(raw?.fileName || (fullPath ? path.basename(fullPath) : '')).trim()
    const logicalName = String(
      raw?.logicalName || raw?.name || fileName.replace(/\.(docx|doc)$/i, '') || 'Untitled Template'
    ).trim()
    const active = typeof raw?.active === 'boolean' ? raw.active : Boolean(raw?.isDefault)
    const ext = path.extname(fileName || fullPath).toLowerCase()
    const format: 'docx' | 'doc' = ext === '.doc' ? 'doc' : 'docx'

    const rec: ResumeTemplate = {
      id: String(raw?.id || raw?._id || `tpl-${Date.now()}`),
      logicalName,
      fileName,
      fullPath,
      active,
      format,
      updatedAt: String(raw?.updatedAt || new Date().toISOString().slice(0, 16).replace('T', ' ')),
    }
    if (raw?.description) rec.description = String(raw.description)
    if (Array.isArray(raw?.sectionsOrder) && raw.sectionsOrder.length > 0) rec.sectionsOrder = raw.sectionsOrder
    if (raw?.styleNotes) rec.styleNotes = String(raw.styleNotes)
    return rec
  }

  public async readAll(): Promise<Partial<ResumeWorkbenchData> | null> {
    const stores = await this.ensureLoaded()
    const masterDoc = await stores.master_experience.findOneAsync({})
    if (!masterDoc) return null

    const configDoc = await stores.config.findOneAsync({ _id: 'workbench_config' })
    const templates = (await stores.templates.findAsync({})).map((d: any) =>
      this.normalizeTemplateRecord(this.stripInternalId(d))
    )
    const instructions = (await stores.instructions.findAsync({})).map((d: any) => this.stripInternalId(d))
    const sources = (await stores.source_documents.findAsync({})).map((d: any) => this.stripInternalId(d))
    const jobs = (await stores.jobs.findAsync({})).map((d: any) => this.stripInternalId(d))

    const cleanConfig = configDoc ? { ...configDoc } : {}
    delete cleanConfig._id
    delete cleanConfig.updatedAt

    return {
      templates,
      instructions,
      sources,
      masterDataset: { ...masterDoc, _id: String(masterDoc._id) },
      jobs,
      config: cleanConfig,
      updatedAt: (configDoc && configDoc.updatedAt) || new Date().toISOString(),
    }
  }

  public async writeAll(data: ResumeWorkbenchData): Promise<void> {
    const stores = await this.ensureLoaded()
    const now = data.updatedAt || new Date().toISOString()

    // config.db stores cleanly the Administration database + storage location configuration
    const cleanConfigRecord = {
      _id: 'workbench_config',
      dbFolder: data.config.dbFolder || this.dbFolder,
      baseFolder: data.config.baseFolder || '',
      instructionsFolder: data.config.instructionsFolder || '',
      sourcesFolder: data.config.sourcesFolder || '',
      templatesFolder: data.config.templatesFolder || '',
      jobsFolder: data.config.jobsFolder || '',
      exportFolder: data.config.exportFolder || '',
      updatedAt: now,
    }
    await stores.config.updateAsync({ _id: 'workbench_config' }, cleanConfigRecord, { upsert: true })

    const masterId = data.masterDataset._id || 'dataset_hylifen_01'
    await stores.master_experience.removeAsync({ _id: { $ne: masterId } }, { multi: true })
    await stores.master_experience.updateAsync(
      { _id: masterId },
      { ...data.masterDataset, _id: masterId, updatedAt: now },
      { upsert: true }
    )

    const replaceCollection = async (ds: Datastore<any>, docs: Array<{ id: string }>) => {
      const ids = docs.map((d) => d.id)
      if (ids.length === 0) {
        await ds.removeAsync({}, { multi: true })
      } else {
        await ds.removeAsync({ _id: { $nin: ids } }, { multi: true })
        for (const doc of docs) {
          await ds.updateAsync({ _id: doc.id }, { ...doc, _id: doc.id }, { upsert: true })
        }
      }
    }

    // templates.db stores Word document template records: logicalName, fileName, fullPath, active
    const canonicalTemplates = (data.templates || []).map((t) => this.normalizeTemplateRecord(t))
    await replaceCollection(stores.templates, canonicalTemplates)
    await replaceCollection(stores.instructions, data.instructions)
    await replaceCollection(stores.source_documents, data.sources)
    await replaceCollection(stores.jobs, data.jobs)
  }

  public async compactAll(): Promise<{ success: boolean; message: string }> {
    const stores = await this.ensureLoaded()
    for (const key of COLLECTION_KEYS) {
      await stores[key].compactDatafileAsync()
    }
    return {
      success: true,
      message: `Compacted ${COLLECTION_KEYS.length} NeDB collection files in ${this.dbFolder}.`,
    }
  }

  public async checkHealth(): Promise<DbHealthResult> {
    try {
      const stores = await this.ensureLoaded()
      const collections: DbCollectionStat[] = []
      let totalSizeBytes = 0

      for (const key of COLLECTION_KEYS) {
        const fileName = `${key}.db`
        const filePath = path.join(this.dbFolder, fileName)
        const count = await stores[key].countAsync({})
        let sizeBytes = 0
        if (fs.existsSync(filePath)) {
          sizeBytes = fs.statSync(filePath).size
        }
        totalSizeBytes += sizeBytes
        collections.push({ name: key, fileName, count, sizeBytes })
      }

      const kb = (totalSizeBytes / 1024).toFixed(1)
      return {
        success: true,
        backend: 'nedb',
        dbFolder: this.dbFolder,
        totalSizeBytes,
        collections,
        message: `NeDB healthy — ${collections.length} collections (${kb} KB total) in ${this.dbFolder}.`,
      }
    } catch (err: any) {
      return {
        success: false,
        backend: 'nedb',
        dbFolder: this.dbFolder,
        totalSizeBytes: 0,
        collections: [],
        message: err?.message || 'NeDB health check failed.',
      }
    }
  }

  public async backupNow(): Promise<{ success: boolean; backupPath?: string; error?: string }> {
    try {
      await this.compactAll()
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
      const backupDir = path.join(this.dbFolder, 'backups', `backup-${stamp}`)
      fs.mkdirSync(backupDir, { recursive: true })

      for (const key of COLLECTION_KEYS) {
        const src = path.join(this.dbFolder, `${key}.db`)
        const dst = path.join(backupDir, `${key}.db`)
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dst)
        }
      }

      return { success: true, backupPath: backupDir }
    } catch (err: any) {
      return { success: false, error: err?.message || 'NeDB backup failed.' }
    }
  }
}
