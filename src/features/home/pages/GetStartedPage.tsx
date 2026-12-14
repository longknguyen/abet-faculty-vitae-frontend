import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { FacultyOnboardingForm } from '../components/FacultyOnboarding'
import { VitaeIntroduction } from '../components/VitaeIntroduction'
import { VitaeStartOptions } from '../components/VitaeStartOptions'
import { cvImportUnavailableReason } from '../model/cvImportAvailability'

const WELCOME_DURATION_MS = 3400
type ProfileStep = 'welcome' | 'introduction' | 'profile'

function initialProfileStep(): ProfileStep {
  return globalThis.matchMedia('(prefers-reduced-motion: no-preference)').matches
    ? 'welcome'
    : 'introduction'
}

export function GetStartedPage() {
  const {
    data,
    onOnboardFaculty,
    onboardingSubmitting,
    onboardingError,
    cvUploadState,
    onUploadCv,
  } = useWorkspace()
  const navigate = useNavigate()
  const [profileStep, setProfileStep] = useState<ProfileStep>(initialProfileStep)
  const [cvUploadOpen, setCvUploadOpen] = useState(false)

  useEffect(() => {
    if (!data.onboardingNeeded || profileStep !== 'welcome') return

    const timeout = globalThis.setTimeout(() => { setProfileStep('introduction') }, WELCOME_DURATION_MS)
    return () => { globalThis.clearTimeout(timeout) }
  }, [data.onboardingNeeded, profileStep])

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  const importUnavailable = cvImportUnavailableReason(data)

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-5 py-8 text-[#1c1730] sm:px-8 dark:bg-[#16151b] dark:text-[#f9f5ff]">
      {data.onboardingNeeded && profileStep === 'welcome' && (
        <h1
          className="vitae-welcome-title text-center text-5xl font-semibold tracking-[-0.06em] sm:text-7xl"
          style={{ animationDuration: `${String(WELCOME_DURATION_MS)}ms` }}
        >
          Welcome to Vitae.
        </h1>
      )}
      {data.onboardingNeeded && profileStep === 'introduction' && (
        <VitaeIntroduction onContinue={() => { setProfileStep('profile') }} />
      )}
      {data.onboardingNeeded && profileStep === 'profile' && (
        <FacultyOnboardingForm
          displayName={data.currentUser.displayName}
          surname={data.currentUser.surname}
          submitting={onboardingSubmitting}
          error={onboardingError}
          onBack={() => { setProfileStep('introduction') }}
          onSubmit={(request) => { void onOnboardFaculty(request) }}
        />
      )}
      {!data.onboardingNeeded && (
        <>
          <VitaeStartOptions
            importUnavailable={importUnavailable}
            onImport={() => { setCvUploadOpen(true) }}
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
