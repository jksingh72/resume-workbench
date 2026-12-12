import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_BOOK_SOURCES,
  RESUME_UI_SOURCE_ID,
  RESUME_UI_URL,
  isUIBookSource,
  normalizeLoadedBookSources,
  normalizeSavedBookSources,
} from '../electron/services/bookSourceHelpers.ts'

describe('BookSource UI preset & migration helpers', () => {
  test('DEFAULT_BOOK_SOURCES keeps local-folder first and includes built-in UI preset', () => {
    assert.equal(DEFAULT_BOOK_SOURCES[0].id, 'local-folder')
    assert.equal(DEFAULT_BOOK_SOURCES[0].isLocal, true)

    const uiPreset = DEFAULT_BOOK_SOURCES.find((s) => s.id === RESUME_UI_SOURCE_ID)
    assert.ok(uiPreset, 'UI preset must exist in DEFAULT_BOOK_SOURCES')
    assert.equal(uiPreset.name, 'UI')
    assert.equal(uiPreset.url, RESUME_UI_URL)
    assert.equal(uiPreset.isUI, true)
    assert.equal(uiPreset.isLocal, false)
    assert.equal(uiPreset.isPreset, true)
  })

  test('normalizeLoadedBookSources migrates legacy local-only config by appending UI preset and upgrading default folder name', () => {
    const legacy = [
      { id: 'local-folder', name: 'RFP Workspace Folder', url: '/work/docs', isPreset: true, isLocal: true },
      { id: 'folder-1', name: 'My Resumes', url: '/work/resumes', isPreset: false, isLocal: true },
    ]
    const existing = new Set(['/work/docs', '/work/resumes'])
    const result = normalizeLoadedBookSources(legacy, '/home/user/Documents', (p) => existing.has(p))

    assert.equal(result.length, 3)
    assert.equal(result[0].name, 'Resume Workspace Folder')
    assert.equal(result[0].url, '/work/docs')
    assert.equal(result[1].url, '/work/resumes')
    const ui = result.find((s) => s.id === RESUME_UI_SOURCE_ID)
    assert.ok(ui)
    assert.equal(ui.isUI, true)
    assert.equal(ui.isLocal, false)
    assert.equal(ui.url, RESUME_UI_URL)
  })

  test('normalizeLoadedBookSources preserves UI source URL even though it is not a filesystem path', () => {
    const loaded = [
      { id: 'local-folder', name: 'Workspace', url: '/missing/dir', isPreset: true, isLocal: true },
      { id: RESUME_UI_SOURCE_ID, name: 'UI', url: RESUME_UI_URL, isPreset: true, isLocal: false, isUI: true },
    ]
    const result = normalizeLoadedBookSources(loaded, '/home/user/Documents', () => false)

    assert.equal(result[0].url, '/home/user/Documents')
    assert.equal(result[1].url, RESUME_UI_URL)
    assert.equal(result[1].isUI, true)
    assert.equal(result[1].isLocal, false)
  })

  test('normalizeSavedBookSources preserves UI preset flags and re-adds UI if omitted', () => {
    const saved = normalizeSavedBookSources(
      [{ id: 'folder-99', name: 'Custom', url: '/tmp/custom', isPreset: false, isLocal: true }],
      '/home/user/Documents'
    )

    assert.ok(saved.some((s) => s.id === 'folder-99' && s.url === '/tmp/custom' && s.isLocal === true))
    assert.ok(saved.some((s) => s.id === 'local-folder' && s.isPreset === true && s.isLocal === true))
    const ui = saved.find((s) => s.id === RESUME_UI_SOURCE_ID)
    assert.ok(ui)
    assert.equal(isUIBookSource(ui), true)
    assert.equal(ui.isLocal, false)
    assert.equal(ui.url, RESUME_UI_URL)
  })
})
