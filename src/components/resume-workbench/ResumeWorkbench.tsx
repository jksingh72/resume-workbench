import { forwardRef, useImperativeHandle, useRef, useEffect } from 'react'
import { Database, HardDrive, Settings, FileSpreadsheet, Briefcase } from 'lucide-react'
import {
  ResumeWorkbenchProvider,
  useResumeWorkbench,
  type AdminSubTab,
} from './ResumeWorkbenchContext'
import { AdminModule } from './modules/AdminModule'
import { DataSetupModule } from './modules/DataSetupModule'
import { CreationModule } from './modules/CreationModule'
import './styles/resume-workbench.css'

export interface ResumeWorkbenchHandle {
  back: () => void
  forward: () => void
  home: () => void
  reload: () => void
}

export interface ResumeWorkbenchProps {
  visible: boolean
  zoomFactor?: number
  onNavStateChange?: (state: { canGoBack: boolean; canGoForward: boolean; title: string; url: string }) => void
  onNotify?: (msg: string) => void
}

const WorkbenchShellInner = forwardRef<ResumeWorkbenchHandle, { zoomFactor: number }>(
  ({ zoomFactor }, ref) => {
    const {
      data,
      storageStatus,
      isLoading,
      isSaving,
      route,
      activeJobId,
      navigate,
      goBack,
      goForward,
      goHome,
      reloadData,
      toastMessage,
    } = useResumeWorkbench()

    const mainRef = useRef<HTMLDivElement | null>(null)

    useImperativeHandle(
      ref,
      () => ({
        back: goBack,
        forward: goForward,
        home: goHome,
        reload: () => {
          reloadData()
        },
      }),
      [goBack, goForward, goHome, reloadData]
    )

    // Smoothly scroll to section anchor when requested via sidebar
    useEffect(() => {
      if (!route.anchor || !mainRef.current) return
      const target = mainRef.current.querySelector(`#${CSS.escape(route.anchor)}`)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, [route.anchor, route.module])

    const activeJob = data.jobs.find((j) => j.id === activeJobId) || data.jobs[0]
    const defaultTpl = data.templates.find((t) => t.isDefault) || data.templates[0]
    const activeAdminTab: AdminSubTab = route.adminTab || 'templates'

    const jumpToSection = (module: 'data' | 'creation', anchor: string) => {
      if (route.module === module && mainRef.current) {
        const el = mainRef.current.querySelector(`#${CSS.escape(anchor)}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          return
        }
      }
      navigate({ module, anchor })
    }

    return (
      <div
        className="rw-root"
        style={zoomFactor && Math.abs(zoomFactor - 1) > 0.01 ? ({ zoom: zoomFactor } as any) : undefined}
      >
        {/* Top Module Bar */}
        <header className="rw-topbar">
          <div className="rw-topbar-left">
            <span className="rw-brand">
              <span className="rw-brand-mark">RW</span>
              <span>Resume Workbench</span>
            </span>
            <nav className="rw-nav" aria-label="Resume Workbench modules">
              <button
                type="button"
                className={`rw-nav-btn ${route.module === 'admin' ? 'is-active' : ''}`}
                onClick={() => navigate({ module: 'admin', adminTab: activeAdminTab })}
              >
                <Settings size={14} />
                <span>Administration</span>
              </button>
              <button
                type="button"
                className={`rw-nav-btn ${route.module === 'data' ? 'is-active' : ''}`}
                onClick={() => navigate({ module: 'data' })}
              >
                <FileSpreadsheet size={14} />
                <span>Resume Data Setup</span>
              </button>
              <button
                type="button"
                className={`rw-nav-btn ${route.module === 'creation' ? 'is-active' : ''}`}
                onClick={() => navigate({ module: 'creation' })}
              >
                <Briefcase size={14} />
                <span>Resume Creation</span>
              </button>
            </nav>
          </div>

          <div className="rw-topbar-right">
            {isSaving && <span className="rw-badge rw-badge-amber">Saving…</span>}
            <button
              type="button"
              className={`rw-badge ${storageStatus.backend === 'mongodb' && storageStatus.connected ? 'rw-badge-emerald' : 'rw-badge-blue'}`}
              style={{ cursor: 'pointer' }}
              title={
                storageStatus.backend === 'mongodb' && storageStatus.connected
                  ? `Connected to MongoDB (${storageStatus.dbName})`
                  : storageStatus.error || `Using local JSON store (${storageStatus.localPath || 'browser fallback'})`
              }
              onClick={() => navigate({ module: 'admin', adminTab: 'config' })}
            >
              {storageStatus.backend === 'mongodb' && storageStatus.connected ? (
                <>
                  <Database size={11} />
                  <span>MongoDB · {storageStatus.dbName}</span>
                </>
              ) : (
                <>
                  <HardDrive size={11} />
                  <span>Local JSON</span>
                </>
              )}
            </button>
            <span className="rw-badge rw-badge-violet">
              {data.config.candidateName || data.masterDataset.candidate.name || 'Hylifen'}
            </span>
          </div>
        </header>

        {/* Body: Always-Visible Sidebar + Main Canvas */}
        <div className="rw-body">
          <aside className="rw-sidebar" aria-label="Module navigation">
            <div>
              {route.module === 'admin' && (
                <>
                  <div className="rw-sidebar-label">Administration</div>
                  <nav className="rw-sidebar-nav">
                    <button
                      type="button"
                      className={`rw-sidebar-link ${activeAdminTab === 'templates' ? 'is-active' : ''}`}
                      onClick={() => navigate({ module: 'admin', adminTab: 'templates' })}
                    >
                      <span>Resume Templates</span>
                      <span className="rw-badge rw-badge-blue">{data.templates.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${activeAdminTab === 'instructions' ? 'is-active' : ''}`}
                      onClick={() => navigate({ module: 'admin', adminTab: 'instructions' })}
                    >
                      <span>AI Instructions</span>
                      <span className="rw-badge rw-badge-violet">{data.instructions.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${activeAdminTab === 'config' ? 'is-active' : ''}`}
                      onClick={() => navigate({ module: 'admin', adminTab: 'config' })}
                    >
                      <span>Configuration (DB & AI)</span>
                    </button>
                  </nav>
                </>
              )}

              {route.module === 'data' && (
                <>
                  <div className="rw-sidebar-label">Resume Data Setup</div>
                  <nav className="rw-sidebar-nav">
                    <button
                      type="button"
                      className={`rw-sidebar-link ${!route.anchor || route.anchor === 'rw-sec-sources' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('data', 'rw-sec-sources')}
                    >
                      <span>1. Source Documents</span>
                      <span className="rw-badge rw-badge-blue">{data.sources.filter((s) => s.active).length}</span>
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${route.anchor === 'rw-sec-compile' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('data', 'rw-sec-compile')}
                    >
                      <span>2. Parse & Enrich</span>
                      <span className="rw-badge rw-badge-violet">AI</span>
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${route.anchor === 'rw-sec-master' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('data', 'rw-sec-master')}
                    >
                      <span>3. Master Dataset</span>
                      <span className="rw-badge rw-badge-emerald">{data.masterDataset.collections.length}</span>
                    </button>
                  </nav>
                </>
              )}

              {route.module === 'creation' && (
                <>
                  <div className="rw-sidebar-label">Resume Creation</div>
                  <nav className="rw-sidebar-nav">
                    <button
                      type="button"
                      className={`rw-sidebar-link ${!route.anchor || route.anchor === 'rw-sec-jobs' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('creation', 'rw-sec-jobs')}
                    >
                      <span>1. Job Opportunities</span>
                      <span className="rw-badge rw-badge-blue">{data.jobs.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${route.anchor === 'rw-sec-fitment' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('creation', 'rw-sec-fitment')}
                    >
                      <span>2. Fitment Analysis</span>
                      {activeJob?.fitment && (
                        <span className="rw-badge rw-badge-violet">{activeJob.fitment.score}%</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${route.anchor === 'rw-sec-build' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('creation', 'rw-sec-build')}
                    >
                      <span>3. Resume Build</span>
                      {activeJob && (
                        <span className="rw-badge rw-badge-emerald">{activeJob.versions.length}v</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className={`rw-sidebar-link ${route.anchor === 'rw-sec-tracking' ? 'is-active' : ''}`}
                      onClick={() => jumpToSection('creation', 'rw-sec-tracking')}
                    >
                      <span>4. Application Tracking</span>
                      {activeJob && (
                        <span className="rw-badge rw-badge-amber">{activeJob.trackingNotes.length}</span>
                      )}
                    </button>
                  </nav>
                </>
              )}
            </div>

            {/* Bottom Context Summary Card */}
            <div className="rw-context-card">
              {route.module === 'creation' && activeJob ? (
                <>
                  <div className="rw-ctx-label">Active Job</div>
                  <div className="rw-ctx-title">{activeJob.company}</div>
                  <div className="rw-ctx-meta">{activeJob.title}</div>
                  <div style={{ marginTop: 6 }} className="rw-row">
                    <span className="rw-badge rw-badge-emerald">
                      {activeJob.fitment ? `${activeJob.fitment.score}% Fit` : 'Not Assessed'}
                    </span>
                    <span className="rw-ctx-meta">{activeJob.versions.length} version(s)</span>
                  </div>
                </>
              ) : route.module === 'data' ? (
                <>
                  <div className="rw-ctx-label">Master Dataset</div>
                  <div className="rw-ctx-title">{data.masterDataset.label}</div>
                  <div className="rw-ctx-meta">
                    {data.masterDataset.collections.length} sections · {data.sources.filter((s) => s.selectedForParse).length} selected docs
                  </div>
                  <div style={{ marginTop: 6 }}>
                    <span className={`rw-badge ${data.masterDataset.readyForResumes ? 'rw-badge-emerald' : 'rw-badge-amber'}`}>
                      {data.masterDataset.readyForResumes ? 'Ready for Resumes' : 'Needs Review'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="rw-ctx-label">Active Setup</div>
                  <div className="rw-ctx-title">{defaultTpl ? `${defaultTpl.name} v${defaultTpl.version}` : 'No Template'}</div>
                  <div className="rw-ctx-meta">
                    AI: {data.config.aiMode === 'chatview' ? 'ChatView' : data.config.aiApiKey ? `API (${data.config.aiProvider})` : 'Hybrid → ChatView'}
                  </div>
                </>
              )}
            </div>
          </aside>

          {/* Main Scrollable Content */}
          <main className="rw-main" ref={mainRef}>
            {isLoading ? (
              <div className="rw-container">
                <div className="rw-card">Loading Resume Workbench data…</div>
              </div>
            ) : (
              <div className="rw-container">
                {route.module === 'admin' && <AdminModule activeTab={activeAdminTab} />}
                {route.module === 'data' && <DataSetupModule />}
                {route.module === 'creation' && <CreationModule />}
              </div>
            )}
          </main>
        </div>

        {toastMessage && <div className="rw-toast">{toastMessage}</div>}
      </div>
    )
  }
)

WorkbenchShellInner.displayName = 'WorkbenchShellInner'

export const ResumeWorkbench = forwardRef<ResumeWorkbenchHandle, ResumeWorkbenchProps>(
  ({ visible, zoomFactor = 1.0, onNavStateChange, onNotify }, ref) => {
    return (
      <div
        className="resume-workbench-host"
        style={{
          display: visible ? 'flex' : 'none',
          flex: 1,
          flexDirection: 'column',
          height: '100%',
          width: '100%',
          overflow: 'hidden',
        }}
      >
        <ResumeWorkbenchProvider onNotify={onNotify} onNavStateChange={onNavStateChange}>
          <WorkbenchShellInner ref={ref} zoomFactor={zoomFactor} />
        </ResumeWorkbenchProvider>
      </div>
    )
  }
)

ResumeWorkbench.displayName = 'ResumeWorkbench'

export default ResumeWorkbench
