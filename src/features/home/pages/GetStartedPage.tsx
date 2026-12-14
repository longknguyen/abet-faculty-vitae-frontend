import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { FacultyOnboardingForm } from '../components/FacultyOnboarding'
import { VitaeStartOptions } from '../components/VitaeStartOptions'
import { WelcomeToVitae } from '../components/WelcomeToVitae'
import { cvImportUnavailableReason } from '../model/cvImportAvailability'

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
  const [reviewingProfile, setReviewingProfile] = useState(false)
  const [cvUploadOpen, setCvUploadOpen] = useState(false)

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  const importUnavailable = cvImportUnavailableReason(data)

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-5 py-8 text-[#1c1730] sm:px-8 dark:bg-[#16151b] dark:text-[#f9f5ff]">
      {data.onboardingNeeded ? (
        reviewingProfile ? (
          <FacultyOnboardingForm
            displayName={data.currentUser.displayName}
            surname={data.currentUser.surname}
            submitting={onboardingSubmitting}
            error={onboardingError}
            onBack={() => { setReviewingProfile(false) }}
            onSubmit={(request) => { void onOnboardFaculty(request) }}
          />
        ) : (
          <WelcomeToVitae onContinue={() => { setReviewingProfile(true) }} />
        )
      ) : (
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
