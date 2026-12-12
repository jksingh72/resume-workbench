import fs from 'node:fs'
import path from 'node:path'
import { MongoClient, Db } from 'mongodb'
import type { ResumeWorkbenchData, StorageStatus } from '../../shared/resumeTypes'
import { createInitialResumeWorkbenchData } from '../../shared/resumeSeed'

export class ResumeDbService {
  private localPath: string
  private client: MongoClient | null = null
  private connectedUri: string = ''
  private connectedDbName: string = ''
  private status: StorageStatus

  constructor(localPath: string) {
    this.localPath = localPath
    this.status = {
      backend: 'local-json',
      connected: false,
      localPath,
    }
  }

  public getStatus(): StorageStatus {
    return { ...this.status }
  }

  private ensureLocalDir() {
    const dir = path.dirname(this.localPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
  }

  private readLocalFile(): ResumeWorkbenchData {
    try {
      if (fs.existsSync(this.localPath)) {
        const raw = fs.readFileSync(this.localPath, 'utf-8')
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && parsed.masterDataset && Array.isArray(parsed.jobs)) {
          return this.mergeWithDefaults(parsed)
        }
      }
    } catch (err) {
      console.warn('[ResumeDbService] Failed reading local JSON, initializing seed:', err)
    }

    const seed = createInitialResumeWorkbenchData()
    this.writeLocalFile(seed)
    return seed
  }

  private writeLocalFile(data: ResumeWorkbenchData): void {
    this.ensureLocalDir()
    fs.writeFileSync(this.localPath, JSON.stringify(data, null, 2), 'utf-8')
  }

  private mergeWithDefaults(partial: Partial<ResumeWorkbenchData>): ResumeWorkbenchData {
    const defaults = createInitialResumeWorkbenchData()
    return {
      templates: Array.isArray(partial.templates) ? partial.templates : defaults.templates,
      instructions: Array.isArray(partial.instructions) ? partial.instructions : defaults.instructions,
      sources: Array.isArray(partial.sources) ? partial.sources : defaults.sources,
      masterDataset: partial.masterDataset ? { ...defaults.masterDataset, ...partial.masterDataset } : defaults.masterDataset,
      jobs: Array.isArray(partial.jobs) ? partial.jobs : defaults.jobs,
      config: { ...defaults.config, ...(partial.config || {}) },
      updatedAt: partial.updatedAt || new Date().toISOString(),
    }
  }

  private async getMongoDb(uri: string, dbName: string): Promise<Db | null> {
    const cleanUri = (uri || '').trim()
    const cleanDb = (dbName || 'resume_workbench').trim() || 'resume_workbench'
    if (!cleanUri) {
      await this.close()
      this.status = {
        backend: 'local-json',
        connected: false,
        localPath: this.localPath,
      }
      return null
    }

    if (this.client && this.connectedUri === cleanUri && this.connectedDbName === cleanDb) {
      return this.client.db(cleanDb)
    }

    await this.close()

    try {
      const client = new MongoClient(cleanUri, {
        serverSelectionTimeoutMS: 3000,
        connectTimeoutMS: 3000,
      })
      await client.connect()
      await client.db(cleanDb).command({ ping: 1 })
      this.client = client
      this.connectedUri = cleanUri
      this.connectedDbName = cleanDb
      this.status = {
        backend: 'mongodb',
        connected: true,
        dbName: cleanDb,
        localPath: this.localPath,
        lastSyncedAt: new Date().toISOString(),
      }
      return client.db(cleanDb)
    } catch (err: any) {
      await this.close()
      this.status = {
        backend: 'local-json',
        connected: false,
        dbName: cleanDb,
        localPath: this.localPath,
        error: err?.message || 'Unable to connect to MongoDB; using local JSON fallback.',
      }
      return null
    }
  }

  private async writeDataToMongo(db: Db, data: ResumeWorkbenchData): Promise<void> {
    const now = new Date().toISOString()

    await db.collection('config').replaceOne(
      { _id: 'workbench_config' as any },
      { _id: 'workbench_config' as any, ...data.config, updatedAt: now },
      { upsert: true }
    )

    await db.collection('master_experience').replaceOne(
      { _id: (data.masterDataset._id || 'dataset_hylifen_01') as any },
      { ...data.masterDataset, _id: (data.masterDataset._id || 'dataset_hylifen_01') as any, updatedAt: now },
      { upsert: true }
    )

    const replaceCollection = async (colName: string, docs: Array<{ id: string }>) => {
      const col = db.collection(colName)
      const ids = docs.map((d) => d.id)
      if (ids.length === 0) {
        await col.deleteMany({})
      } else {
        await col.deleteMany({ _id: { $nin: ids as any } })
        for (const doc of docs) {
          await col.replaceOne({ _id: doc.id as any }, { ...doc, _id: doc.id as any }, { upsert: true })
        }
      }
    }

    await replaceCollection('templates', data.templates)
    await replaceCollection('instructions', data.instructions)
    await replaceCollection('source_documents', data.sources)
    await replaceCollection('job_opportunities', data.jobs)
  }

  private async readDataFromMongo(db: Db, fallbackLocal: ResumeWorkbenchData): Promise<ResumeWorkbenchData | null> {
    const masterDoc = await db.collection('master_experience').findOne({})
    if (!masterDoc) {
      // Empty database — seed from local data
      await this.writeDataToMongo(db, fallbackLocal)
      return fallbackLocal
    }

    const stripMongoMeta = <T extends Record<string, any>>(doc: T): T => {
      const clone = { ...doc }
      if (clone.id && clone._id === clone.id) {
        delete clone._id
      }
      return clone
    }

    const configDoc = await db.collection('config').findOne({ _id: 'workbench_config' as any })
    const templates = (await db.collection('templates').find({}).toArray()).map((d) => stripMongoMeta(d as any))
    const instructions = (await db.collection('instructions').find({}).toArray()).map((d) => stripMongoMeta(d as any))
    const sources = (await db.collection('source_documents').find({}).toArray()).map((d) => stripMongoMeta(d as any))
    const jobs = (await db.collection('job_opportunities').find({}).toArray()).map((d) => stripMongoMeta(d as any))

    const cleanConfig = configDoc ? { ...configDoc } : {}
    delete (cleanConfig as any)._id

    return this.mergeWithDefaults({
      templates: templates as any,
      instructions: instructions as any,
      sources: sources as any,
      masterDataset: { ...masterDoc, _id: String(masterDoc._id) } as any,
      jobs: jobs as any,
      config: { ...fallbackLocal.config, ...cleanConfig } as any,
      updatedAt: new Date().toISOString(),
    })
  }

  public async loadAll(): Promise<{ data: ResumeWorkbenchData; status: StorageStatus }> {
    const localData = this.readLocalFile()
    const db = await this.getMongoDb(localData.config.mongoUri, localData.config.mongoDbName)

    if (db) {
      try {
        const mongoData = await this.readDataFromMongo(db, localData)
        if (mongoData) {
          this.writeLocalFile(mongoData)
          this.status.lastSyncedAt = new Date().toISOString()
          return { data: mongoData, status: this.getStatus() }
        }
      } catch (err: any) {
        this.status = {
          backend: 'local-json',
          connected: false,
          dbName: localData.config.mongoDbName,
          localPath: this.localPath,
          error: err?.message || 'MongoDB read failed; loaded local JSON fallback.',
        }
      }
    }

    return { data: localData, status: this.getStatus() }
  }

  public async saveAll(data: ResumeWorkbenchData): Promise<{ data: ResumeWorkbenchData; status: StorageStatus }> {
    const stamped: ResumeWorkbenchData = {
      ...this.mergeWithDefaults(data),
      updatedAt: new Date().toISOString(),
    }

    // Always persist local JSON snapshot first (offline safety)
    this.writeLocalFile(stamped)

    const db = await this.getMongoDb(stamped.config.mongoUri, stamped.config.mongoDbName)
    if (db) {
      try {
        await this.writeDataToMongo(db, stamped)
        this.status = {
          backend: 'mongodb',
          connected: true,
          dbName: stamped.config.mongoDbName || 'resume_workbench',
          localPath: this.localPath,
          lastSyncedAt: new Date().toISOString(),
        }
      } catch (err: any) {
        this.status = {
          backend: 'local-json',
          connected: false,
          dbName: stamped.config.mongoDbName,
          localPath: this.localPath,
          error: err?.message || 'MongoDB write failed; saved locally.',
        }
      }
    }

    return { data: stamped, status: this.getStatus() }
  }

  public async resetToSeed(): Promise<{ data: ResumeWorkbenchData; status: StorageStatus }> {
    const current = this.readLocalFile()
    const seed = createInitialResumeWorkbenchData()
    // Preserve user's MongoDB & AI configuration on demo reset
    seed.config = { ...seed.config, ...current.config }
    return this.saveAll(seed)
  }

  public async testMongoConnection(
    uri: string,
    dbName: string
  ): Promise<{ success: boolean; message: string; collections?: string[] }> {
    const cleanUri = (uri || '').trim()
    const cleanDb = (dbName || 'resume_workbench').trim() || 'resume_workbench'
    if (!cleanUri) {
      return { success: false, message: 'MongoDB URI is empty.' }
    }

    let testClient: MongoClient | null = null
    try {
      testClient = new MongoClient(cleanUri, {
        serverSelectionTimeoutMS: 3000,
        connectTimeoutMS: 3000,
      })
      await testClient.connect()
      const db = testClient.db(cleanDb)
      await db.command({ ping: 1 })
      const cols = await db.listCollections().toArray()
      return {
        success: true,
        message: `Connected to MongoDB database "${cleanDb}" (${cols.length} collection(s)).`,
        collections: cols.map((c) => c.name),
      }
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Could not connect to MongoDB.',
      }
    } finally {
      if (testClient) {
        await testClient.close().catch(() => {})
      }
    }
  }

  public async syncLocalToMongo(): Promise<{ success: boolean; status: StorageStatus; error?: string }> {
    const localData = this.readLocalFile()
    if (!localData.config.mongoUri.trim()) {
      return {
        success: false,
        status: this.getStatus(),
        error: 'Configure a MongoDB URI first.',
      }
    }
    const db = await this.getMongoDb(localData.config.mongoUri, localData.config.mongoDbName)
    if (!db) {
      return {
        success: false,
        status: this.getStatus(),
        error: this.status.error || 'Could not connect to MongoDB.',
      }
    }
    try {
      await this.writeDataToMongo(db, localData)
      this.status.lastSyncedAt = new Date().toISOString()
      return { success: true, status: this.getStatus() }
    } catch (err: any) {
      return {
        success: false,
        status: this.getStatus(),
        error: err?.message || 'Sync to MongoDB failed.',
      }
    }
  }

  public async close(): Promise<void> {
    if (this.client) {
      const c = this.client
      this.client = null
      this.connectedUri = ''
      this.connectedDbName = ''
      await c.close().catch(() => {})
    }
  }
}
