import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'

import { saveFacultyVitae } from '../api/FacultyVitaeApi'
import type { VitaeData } from '../model/vitaeTypes'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

interface SaveAttempt {
  draft: VitaeData
  result: Promise<boolean>
  pending: boolean
}

export function useVitaeAutosave(draft: VitaeData, onVitaeStarted: () => void) {
  const [savedDraft, setSavedDraft] = useState<VitaeData | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const lastAttempt = useRef<SaveAttempt | null>(null)
  const hasChanges = savedDraft !== null && draft !== savedDraft
  const blocker = useBlocker(hasChanges)

  const setLoadedDraft = useCallback((loaded: VitaeData) => {
    setSavedDraft(loaded)
    setSaveStatus('idle')
  }, [])

  const saveDraft = useCallback((snapshot: VitaeData) => {
    const previous = lastAttempt.current
    if (previous?.pending && previous.draft === snapshot) return previous.result

    const result = (previous?.result ?? Promise.resolve()).then(async () => {
      setSaveStatus('saving')
      try {
        const saved = await saveFacultyVitae(snapshot)
        setSavedDraft(snapshot)
        setSaveStatus('saved')
        if (Object.values(saved).some((section) => Array.isArray(section) && section.length > 0)) {
          onVitaeStarted()
        }
        return true
      } catch (error) {
        console.error('Failed to save faculty Vitae:', error)
        setSaveStatus('error')
        return false
      }
    })
    const attempt = { draft: snapshot, result, pending: true }
    lastAttempt.current = attempt
    void result.then(() => { attempt.pending = false })
    return result
  }, [onVitaeStarted])

  const leaving = blocker.state === 'blocked'
  useEffect(() => {
    if (!hasChanges || leaving) return

    const timeout = window.setTimeout(() => {
      if (lastAttempt.current?.draft !== draft) void saveDraft(draft)
    }, 800)
    return () => { window.clearTimeout(timeout) }
  }, [draft, hasChanges, leaving, saveDraft])

  useEffect(() => {
    if (blocker.state !== 'blocked') return

    let active = true
    void saveDraft(draft).then((saved) => {
      if (!active) return
      if (saved) blocker.proceed()
      else blocker.reset()
    })
    return () => { active = false }
  }, [blocker, draft, saveDraft])

  useEffect(() => {
    if (!hasChanges) return

    function preventLosingDraft(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', preventLosingDraft)
    return () => { window.removeEventListener('beforeunload', preventLosingDraft) }
  }, [hasChanges])

  return {
    setLoadedDraft,
    saveStatus: hasChanges && saveStatus !== 'error' ? 'saving' : saveStatus,
    retrySave: () => { void saveDraft(draft) },
  }
}
