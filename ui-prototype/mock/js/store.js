(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});
  const STORAGE_KEY = 'resume_workbench_proto_v4';

  let state = null;
  let dirty = false;
  let dirtySaveHandler = null;
  const listeners = new Set();

  function safeStorageGet() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.schemaVersion === 3) return parsed;
    } catch (_) {
      // Ignore storage access restrictions on strict file:// profiles
    }
    return null;
  }

  function safeStorageSet(val) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
    } catch (_) {
      // Non-fatal in memory-only mode
    }
  }

  function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function todayDate() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  RW.store = {
    init() {
      state = safeStorageGet() || RW.createSeedState();
      return state;
    },
    get() {
      if (!state) this.init();
      return state;
    },
    save() {
      safeStorageSet(state);
      listeners.forEach((fn) => fn(state));
    },
    reset() {
      state = RW.createSeedState();
      dirty = false;
      dirtySaveHandler = null;
      safeStorageSet(state);
      listeners.forEach((fn) => fn(state));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    isDirty() {
      return dirty;
    },
    setDirty(val, saveHandler) {
      dirty = Boolean(val);
      dirtySaveHandler = dirty ? (saveHandler || null) : null;
      if (RW.shell && RW.shell.updateDirtyIndicator) {
        RW.shell.updateDirtyIndicator();
      }
    },
    trySaveDirty() {
      if (dirtySaveHandler) return dirtySaveHandler();
      return false;
    },
    nowStamp,
    todayDate,

    // Domain lookups
    getJob(id) {
      return state.jobs.find((j) => j.id === id) || null;
    },
    getActiveJob() {
      const id = state.ui.activeJobId;
      return this.getJob(id) || state.jobs[0] || null;
    },
    setActiveJob(id) {
      if (this.getJob(id)) {
        state.ui.activeJobId = id;
        state.ui.selectedIds.c01 = id;
        this.save();
      }
    },
    getTemplate(id) {
      return state.templates.find((t) => t.id === id) || null;
    },
    getActiveTemplates() {
      return state.templates.filter((t) => t.active);
    },
    getDefaultTemplate() {
      return state.templates.find((t) => t.active && t.isDefault) || this.getActiveTemplates()[0] || null;
    },
    getInstruction(id) {
      return state.instructions.find((i) => i.id === id) || null;
    },
    getActiveInstructionsByStage(stage) {
      return state.instructions.filter((i) => i.active && i.stage === stage);
    },
    getDefaultInstructionForStage(stage) {
      const list = this.getActiveInstructionsByStage(stage);
      return list.find((i) => i.isDefault) || list[0] || null;
    },
    getSource(id) {
      return state.sources.find((s) => s.id === id) || null;
    },
    getMasterDataset() {
      return state.masterDataset;
    },
    getMaster() {
      return state.masterDataset;
    },
    getPublishedMasters() {
      return state.masterDataset && state.masterDataset.readyForResumes ? [state.masterDataset] : [];
    },
    getLatestPublishedMaster() {
      return state.masterDataset && state.masterDataset.readyForResumes ? state.masterDataset : null;
    },
    buildMongoDocument() {
      const ds = state.masterDataset;
      const doc = {
        _id: ds._id,
        collection: ds.collectionName,
        candidate: state.candidate,
        status: ds.readyForResumes ? 'Ready' : 'Needs Review',
        lastCompiledAt: ds.lastCompiledAt,
        promptUsed: ds.promptUsed,
        sourcesParsed: ds.sourcesParsed,
        data: {}
      };
      ds.collections.forEach((col) => {
        if (col.kind === 'text') doc.data[col.key] = { value: col.value, sources: col.sources };
        else doc.data[col.key] = { items: col.items, sources: col.sources };
      });
      return doc;
    },

    // File validation matching 01-SHARED-LAYOUT-AND-NAVIGATION.md
    validateFile(fileName, sizeBytes, policyKey) {
      const policy = RW.FILE_POLICY[policyKey] || RW.FILE_POLICY.source;
      const ext = (fileName.split('.').pop() || '').toLowerCase();
      if (!policy.exts.includes(ext)) {
        return { ok: false, error: `"${fileName}" uses unsupported format (.${ext || 'unknown'}). Allowed: ${policy.label}.` };
      }
      if (sizeBytes > policy.maxMB * 1024 * 1024) {
        return { ok: false, error: `"${fileName}" exceeds the ${policy.maxMB} MB limit (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB).` };
      }
      return { ok: true, ext };
    },

    // Non-destructive resume versioning & branching
    createResumeVersion(jobId, opts) {
      const job = this.getJob(jobId);
      if (!job) return null;
      const nextNum = job.versions.reduce((max, v) => {
        const n = parseInt(v.id.replace(/\D/g, ''), 10) || 0;
        return Math.max(max, n);
      }, 0) + 1;
      const newId = `V${nextNum}`;
      const tpl = this.getTemplate(opts.templateId) || this.getDefaultTemplate();
      const version = {
        id: newId,
        parentId: opts.parentId || null,
        date: nowStamp(),
        creationType: opts.creationType || 'AI Refinement',
        note: opts.note || 'Updated resume draft',
        templateId: tpl ? tpl.id : 'TPL-01',
        templateLabel: tpl ? `${tpl.name} v${tpl.version}` : 'Executive Leadership v2',
        masterLabel: opts.masterLabel || (job.fitment ? job.fitment.masterLabel : 'Master v3'),
        instructionLabel: opts.instructionLabel || 'Resume Refinement v1',
        targetPages: opts.targetPages || (job.genConfig ? job.genConfig.targetLength : '2 pages'),
        previewPages: opts.previewPages || 2,
        factualFlags: opts.factualFlags || [],
        sections: {
          summary: opts.sections.summary,
          experience: opts.sections.experience,
          skills: opts.sections.skills
        }
      };
      job.versions.push(version);
      if (job.status !== 'Finalized') {
        job.status = 'Resume Refinement';
      }
      job.updated = todayDate();
      job.activity.unshift({
        id: `ACT-${Date.now()}`,
        time: version.date,
        stage: opts.creationType === 'Initial Generation' ? 'Generation' : 'Refinement',
        action: opts.parentId ? `${newId} created from ${opts.parentId} (${version.creationType})` : `${newId} created`,
        status: 'Completed',
        inputs: opts.parentId ? `${opts.parentId} + ${opts.note}` : `${version.masterLabel} + ${version.templateLabel}`,
        output: newId,
        instruction: version.instructionLabel,
        targetRoute: 'c07',
        targetVersion: newId,
        notes: opts.note,
        usage: 'Not available'
      });
      this.save();
      return version;
    },

    setFinalVersion(jobId, versionId) {
      const job = this.getJob(jobId);
      if (!job) return false;
      const prevFinal = job.finalVersionId;
      job.finalVersionId = versionId;
      job.status = 'Finalized';
      job.updated = todayDate();
      job.activity.unshift({
        id: `ACT-${Date.now()}`,
        time: nowStamp(),
        stage: 'Final Selection',
        action: prevFinal ? `Final replaced: ${prevFinal} → ${versionId}` : `${versionId} selected as Final Resume`,
        status: 'Completed',
        inputs: versionId,
        output: `Final = ${versionId}`,
        instruction: '—',
        targetRoute: 'c11',
        targetVersion: versionId,
        notes: prevFinal ? `Prior final ${prevFinal} preserved in Version History.` : `Explicitly selected ${versionId} as current final.`,
        usage: 'Not available'
      });
      this.save();
      return true;
    },

    markJobDescriptionChanged(jobId) {
      const job = this.getJob(jobId);
      if (!job) return;
      if (job.analysis) job.analysisOutdated = true;
      if (job.fitment) {
        job.fitmentOutdated = true;
        job.proceedConfirmed = false;
      }
      job.updated = todayDate();
      this.save();
    },

    updateJobTrackingText(jobId, statusText) {
      const job = this.getJob(jobId);
      if (!job) return;
      job.tracker = {
        statusText: String(statusText || '').trim(),
        updatedAt: todayDate()
      };
      this.save();
    },

    logJobActivity(jobId, entry) {
      const job = this.getJob(jobId);
      if (!job) return;
      job.activity.unshift(Object.assign({
        id: `ACT-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        time: nowStamp(),
        usage: 'Not available'
      }, entry));
      job.updated = todayDate();
      this.save();
    }
  };
})(window);
