import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import type { FacultyOnboardingRequest } from '../api/HomeApi'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { FacultyOnboardingForm } from '../components/FacultyOnboarding'
import { VitaeIntroduction } from '../components/VitaeIntroduction'
import { VitaeStartOptions } from '../components/VitaeStartOptions'
import { cvImportUnavailableReason } from '../model/cvImportAvailability'

const WELCOME_DURATION_MS = 3400
function initialProfileStep(): 'welcome' | 'introduction' {
  return globalThis.matchMedia('(prefers-reduced-motion: no-preference)').matches
    ? 'welcome'
    : 'introduction'
}

export function GetStartedPage() {
  const {
    data,
    onSaveFacultyName,
    onboardingSubmitting,
    onboardingError,
    cvUploadState,
    onUploadCv,
  } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [initialStep] = useState(initialProfileStep)
  const [cvUploadOpen, setCvUploadOpen] = useState(false)

  const stepParam = searchParams.get('step')
  const defaultStep = data.onboardingNeeded ? initialStep : 'start'
  const profileStep = stepParam === 'profile' || stepParam === 'introduction' ? stepParam : defaultStep

  useEffect(() => {
    if (profileStep !== 'welcome') return

    const timeout = globalThis.setTimeout(() => {
      setSearchParams({ step: 'introduction' }, { replace: true })
    }, WELCOME_DURATION_MS)
    return () => { globalThis.clearTimeout(timeout) }
  }, [profileStep, setSearchParams])

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  const importUnavailable = cvImportUnavailableReason(data)

  function openProfile() {
    setSearchParams({ step: 'profile' }, { replace: true })
  }

  function openIntroduction() {
    setSearchParams({ step: 'introduction' }, { replace: true })
  }

  async function saveProfile(request: FacultyOnboardingRequest, hasChanges: boolean) {
    const needsSave = data.onboardingNeeded || hasChanges
    const confirmation = data.onboardingNeeded && hasChanges ? { ...request, applyNameChanges: true } : request
    if (needsSave && !(await onSaveFacultyName(confirmation))) return

    setSearchParams({}, { replace: true })
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-5 py-8 text-[#1c1730] sm:px-8 dark:bg-[#16151b] dark:text-[#f9f5ff]">
      {profileStep === 'welcome' && (
        <h1
          className="vitae-cinematic-title vitae-welcome-title text-center"
          style={{ animationDuration: `${String(WELCOME_DURATION_MS)}ms` }}
        >
          Welcome to Vitae.
        </h1>
      )}
      {profileStep === 'introduction' && (
        <VitaeIntroduction onContinue={openProfile} />
      )}
      {profileStep === 'profile' && (
        <FacultyOnboardingForm
          displayName={data.currentUser.displayName}
          surname={data.currentUser.surname}
          facultyName={data.currentUser.facultyName}
          submitting={onboardingSubmitting}
          error={onboardingError}
          onBack={openIntroduction}
          onSubmit={(request, hasChanges) => { void saveProfile(request, hasChanges) }}
        />
      )}
      {profileStep === 'start' && (
        <>
          <VitaeStartOptions
            importUnavailable={importUnavailable}
            onImport={() => { setCvUploadOpen(true) }}
            onBack={openProfile}
          />
          <CvUploadDialog
            open={cvUploadOpen && importUnavailable === null}
            state={cvUploadState}
            onClose={() => { setCvUploadOpen(false) }}
            onContinue={() => { void navigate('/my-vitae', { replace: true }) }}
            onUpload={onUploadCv}
          />
        </>
      )}
    </main>
  )
}
