export type AiExecutionMode = 'hybrid' | 'api' | 'chatview'
export type AiApiProvider = 'openai' | 'anthropic' | 'gemini'

export type InstructionCategory =
  | 'Master Compilation'
  | 'Master Enrichment'
  | 'Fitment Analysis'
  | 'Resume Generation'
  | 'Section Refinement'

export interface ResumeTemplate {
  id: string
  logicalName: string
  fileName: string
  fullPath: string
  active: boolean
  format: 'docx' | 'doc'
  updatedAt: string
  // Optional legacy/compatibility fields
  name?: string
  filePath?: string
  isDefault?: boolean
  version?: number
  description?: string
  sectionsOrder?: string[]
  styleNotes?: string
  contentPreview?: string
}

export interface AiInstruction {
  id: string
  name: string
  category: InstructionCategory
  version: number
  active: boolean
  description: string
  promptText: string
  fileName?: string
  filePath?: string
  updatedAt: string
}

export interface SourceDocument {
  id: string
  fileName: string
  filePath?: string
  docType: 'Resume' | 'Project Portfolio' | 'Skills Inventory' | 'Write-up' | 'Other'
  version: number
  active: boolean
  selectedForParse: boolean
  wordCount: number
  uploadedAt: string
  extractedText: string
}

export interface FactCheckConflict {
  id: string
  severity: 'Blocking' | 'Advisory'
  title: string
  description: string
  sourceA?: string
  sourceB?: string
  resolved: boolean
  resolutionNote?: string
}

export interface MasterSectionItem {
  id: string
  title: string
  subtitle?: string
  period?: string
  summary?: string
  bullets?: string[]
  tags?: string[]
  extra?: Record<string, any>
}

export interface MasterSection {
  id: string
  key: string
  title: string
  description?: string
  items: MasterSectionItem[]
}

export interface MasterExperienceDataset {
  _id: string
  label: string
  candidate: {
    name: string
    email: string
    phone?: string
    location?: string
    headline?: string
    summary?: string
  }
  readyForResumes: boolean
  lastParsedAt: string
  lastPromptUsed: string
  collections: MasterSection[]
  conflicts: FactCheckConflict[]
}

export interface FitmentAnalysis {
  score: number
  recommendation: 'Strong Fit' | 'Moderate Fit' | 'Stretch' | 'Not Assessed'
  analyzedAt: string
  promptUsed: string
  summary: string
  strengths: string[]
  gaps: string[]
  keywordsMatched: string[]
  keywordsMissing: string[]
  proceedConfirmed: boolean
}

export interface ResumeSectionContent {
  id: string
  title: string
  body: string
}

export interface ResumeVersion {
  id: string
  label: string
  createdAt: string
  parentVersionId?: string
  templateId?: string
  promptUsed?: string
  notes?: string
  sections: ResumeSectionContent[]
}

export interface TrackingNote {
  id: string
  createdAt: string
  text: string
}

export interface JobOpportunity {
  id: string
  company: string
  title: string
  location?: string
  jdFileName?: string
  jdFilePath?: string
  jdText: string
  addedAt: string
  fitment?: FitmentAnalysis
  versions: ResumeVersion[]
  finalVersionId?: string
  trackingNotes: TrackingNote[]
}

export interface WorkbenchConfig {
  dbFolder: string
  baseFolder: string
  instructionsFolder: string
  sourcesFolder: string
  templatesFolder: string
  jobsFolder: string
  exportFolder: string
  aiMode: AiExecutionMode
  aiProvider: AiApiProvider
  aiModel: string
  aiApiKey: string
  aiBaseUrl: string
  candidateName: string
}

export interface DbCollectionStat {
  name: string
  fileName: string
  count: number
  sizeBytes: number
}

export interface DbHealthResult {
  success: boolean
  backend: 'nedb'
  dbFolder: string
  totalSizeBytes: number
  collections: DbCollectionStat[]
  message: string
}

export interface ResumeWorkbenchData {
  templates: ResumeTemplate[]
  instructions: AiInstruction[]
  sources: SourceDocument[]
  masterDataset: MasterExperienceDataset
  jobs: JobOpportunity[]
  config: WorkbenchConfig
  updatedAt: string
}

export interface StorageStatus {
  backend: 'nedb'
  connected: boolean
  dbFolder: string
  lastSavedAt?: string
  error?: string
}

export interface PickedDocumentResult {
  fileName: string
  filePath: string
  ext: string
  sizeBytes: number
  text: string
  wordCount: number
}

export interface AiRunRequest {
  task: 'compile' | 'enrich' | 'fitment' | 'generate-resume' | 'refine-section'
  modeOverride?: 'api' | 'chatview'
  systemPrompt: string
  userPrompt: string
}

export interface AiRunResponse {
  success: boolean
  mode: 'api' | 'chatview'
  rawText?: string
  parsedJson?: any
  promptSent?: boolean
  error?: string
}

export interface ExportResumeRequest {
  format: 'docx' | 'html'
  defaultFileName: string
  candidateName: string
  candidateContact: string
  jobTitle: string
  company: string
  sections: ResumeSectionContent[]
  exportFolder?: string
}

export interface ExportResumeResponse {
  success: boolean
  canceled?: boolean
  filePath?: string
  error?: string
}
