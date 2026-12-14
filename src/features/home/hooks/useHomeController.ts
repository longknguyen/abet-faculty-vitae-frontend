import { useCallback, useEffect, useRef, useState } from 'react'

import {
  rememberWorkspaceLoading,
  shouldShowWorkspaceLoading,
  startNetBadgeAuthentication,
} from '../../auth/netBadgeAuthentication'
import { ApiError } from '../../../shared/http/ApiError'
import { createHomeApi } from '../api/createHomeApi'
import type { FacultyOnboardingRequest, ProcessingStage } from '../api/HomeApi'
import type { HomeData } from '../model/homeSchemas'

type LoadState =
  | { status: 'error'; message: string }
  | { status: 'loading' }
  | { status: 'opening' }
  | { status: 'ready'; data: HomeData }

export interface HomeController {
  loadState: LoadState
  retry: () => void
  saveFacultyName: (request: FacultyOnboardingRequest) => Promise<boolean>
  onboardingSubmitting: boolean
  onboardingError: string | null
  markVitaeStarted: () => void
  cvUploadState: CvUploadState
  uploadCv: (file: File) => Promise<void>
}

export type CvUploadState =
  | { status: 'idle' }
  | { status: 'uploading'; filename: string }
  | { status: 'processing'; filename: string; stage: ProcessingStage }
  | { status: 'complete'; filename: string }
  | { status: 'failed'; filename: string; message: string }

type SourceCv = NonNullable<NonNullable<HomeData['personalVitae']>['sourceCv']>

function sourceCvState(source: SourceCv | null | undefined): CvUploadState {
  if (source == null) return { status: 'idle' }

  const filename = source.originalFilename
  switch (source.jobStatus) {
    case 'FAILED':
      return { status: 'failed', filename, message: source.errorMessage ?? 'The CV could not be processed.' }
    case 'SUCCEEDED':
      return { status: 'complete', filename }
    default:
      return { status: 'processing', filename, stage: source.processingStage }
  }
}

function waitForNextPoll(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      globalThis.clearTimeout(timeout)
      reject(new DOMException('Polling cancelled', 'AbortError'))
    }
    const timeout = globalThis.setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, 1_200)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.name === 'AbortError'
    ? ''
    : 'We could not complete that request. No information was changed.'
}

function initialLoadState(): LoadState {
  return { status: shouldShowWorkspaceLoading() ? 'loading' : 'opening' }
}

export function useHomeController(): HomeController {
  const [requestNumber, setRequestNumber] = useState(0)
  const [loadState, setLoadState] = useState<LoadState>(initialLoadState)
  const [onboardingSubmitting, setOnboardingSubmitting] = useState(false)
  const [onboardingError, setOnboardingError] = useState<string | null>(null)
  const [uploadAttempt, setUploadAttempt] = useState<CvUploadState>({ status: 'idle' })
  const uploadAbortController = useRef<AbortController | null>(null)
  const sourceCv = loadState.status === 'ready' ? loadState.data.personalVitae?.sourceCv : null
  const pendingJobId = sourceCv?.jobStatus === 'QUEUED' || sourceCv?.jobStatus === 'RUNNING'
    ? sourceCv.processingJobId
    : null
  const cvUploadState = uploadAttempt.status === 'idle' ? sourceCvState(sourceCv) : uploadAttempt

  useEffect(() => () => {
    uploadAbortController.current?.abort()
  }, [])

  useEffect(() => {
    const abortController = new AbortController()
    let active = true

    void createHomeApi()
      .then((createdApi) => {
        return createdApi.loadHome(abortController.signal)
      })
      .then((data) => {
        if (active) {
          rememberWorkspaceLoading()
          setLoadState({ data, status: 'ready' })
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }
        if (error instanceof ApiError && error.status === 401) {
          startNetBadgeAuthentication()
          return
        }
        const message = errorMessage(error)
        if (message !== '') {
          setLoadState({ message, status: 'error' })
        }
      })

    return () => {
      active = false
      abortController.abort()
    }
  }, [requestNumber])

  const retry = useCallback(() => {
    setLoadState(initialLoadState())
    setRequestNumber((value) => value + 1)
  }, [])

  const saveFacultyName = useCallback(
    async (request: FacultyOnboardingRequest) => {
      if (loadState.status !== 'ready') return false

      setOnboardingSubmitting(true)
      setOnboardingError(null)
      let saved = false
      try {
        const api = await createHomeApi()

        if (loadState.data.onboardingNeeded) {
          await api.onboardFaculty(request)
        } else {
          await api.updateFacultyName(request)
        }
        saved = true

        const data = await api.loadHome()
        setLoadState({ data, status: 'ready' })
        return true
      } catch (error) {
        if (saved) {
          setOnboardingError('Your name was saved. Refresh the page to reload your workspace.')
        } else if (error instanceof ApiError && error.status === 405) {
          setOnboardingError('Name editing is unavailable on this server. Try again after the server is updated.')
        } else {
          setOnboardingError('Could not save your name. Please try again.')
        }
        return false
      } finally {
        setOnboardingSubmitting(false)
      }
    },
    [loadState],
  )

  const markVitaeStarted = useCallback(() => {
    setLoadState((current) => current.status === 'ready' && current.data.vitaeStarted !== true
      ? { ...current, data: { ...current.data, vitaeStarted: true } }
      : current)
  }, [])

  useEffect(() => {
    if (pendingJobId == null) return

    const controller = new AbortController()
    const { signal } = controller
    async function poll(jobId: string) {
      const api = await createHomeApi()
      for (;;) {
        signal.throwIfAborted()
        await waitForNextPoll(signal)
        try {
          const job = await api.loadCvProcessingStatus(jobId, signal)
          const refreshedHome = job.status === 'SUCCEEDED'
            ? await api.loadHome(signal).catch(() => null)
            : null
          if (signal.aborted) return

          setLoadState((current) => {
            if (current.status !== 'ready') return current
            const personalVitae = current.data.personalVitae
            const source = personalVitae?.sourceCv
            if (personalVitae == null || source?.processingJobId !== jobId) return current
            if (refreshedHome !== null) return { status: 'ready', data: refreshedHome }
            return {
              status: 'ready',
              data: {
                ...current.data,
                personalVitae: {
                  ...personalVitae,
                  sourceCv: {
                    ...source,
                    jobStatus: job.status,
                    processingStage: job.currentStage,
                    errorMessage: job.errorMessage,
                  },
                },
              },
            }
          })

          if (job.status === 'SUCCEEDED' || job.status === 'FAILED') return
        } catch (error) {
          if (signal.aborted || (error instanceof ApiError && [401, 403, 404].includes(error.status))) return
        }
      }
    }

    void poll(pendingJobId).catch(() => undefined)
    return () => { controller.abort() }
  }, [pendingJobId])

  const uploadCv = useCallback(async (file: File) => {
    uploadAbortController.current?.abort()
    const abortController = new AbortController()
    uploadAbortController.current = abortController
    const { signal } = abortController
    setUploadAttempt({ status: 'uploading', filename: file.name })

    try {
      const api = await createHomeApi()
      const receipt = await api.uploadCv(file, signal)
      if (signal.aborted) return

      setLoadState((current) => {
        if (current.status !== 'ready' || current.data.personalVitae === null) return current
        return {
          status: 'ready',
          data: {
            ...current.data,
            vitaeStarted: true,
            personalVitae: {
              ...current.data.personalVitae,
              sourceCv: {
                uploadId: receipt.id,
                originalFilename: receipt.originalFilename,
                processingJobId: receipt.processingJobId,
                jobStatus: receipt.processingStatus,
                processingStage: 'QUEUED',
              },
            },
          },
        }
      })
      setUploadAttempt({ status: 'idle' })
    } catch (error) {
      if (signal.aborted || (error instanceof Error && error.name === 'AbortError')) return
      setUploadAttempt({
        status: 'failed',
        filename: file.name,
        message: 'The CV could not be uploaded. Review the file and try again.',
      })
    }
  }, [])

  return {
    loadState,
    retry,
    saveFacultyName,
    onboardingSubmitting,
    onboardingError,
    markVitaeStarted,
    cvUploadState,
    uploadCv,
  }
}
