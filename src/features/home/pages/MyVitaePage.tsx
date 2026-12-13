import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { FacultyOnboardingForm } from '../components/FacultyOnboarding'
import { PersonalVitaeSection } from '../components/PersonalVitaeSection'

export function MyVitaePage() {
  const {
    data,
    onOnboardFaculty,
    onboardingSubmitting,
    onboardingError,
    cvUploadState,
    onUploadCv,
  } = useWorkspace()
  const [profileSetupOpen, setProfileSetupOpen] = useState(false)
  const [cvUploadOpen, setCvUploadOpen] = useState(false)

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  const showProfileSetup = data.onboardingNeeded && profileSetupOpen

  return (
    <>
      <main>
        {showProfileSetup ? (
          <FacultyOnboardingForm
            displayName={data.currentUser.displayName}
            surname={data.currentUser.surname}
            submitting={onboardingSubmitting}
            error={onboardingError}
            onCancel={() => { setProfileSetupOpen(false) }}
            onSubmit={(request) => {
              void onOnboardFaculty(request)
            }}
          />
        ) : (
          <PersonalVitaeSection
            cycle={data.cycle}
            displayName={data.currentUser.displayName}
            onboardingNeeded={data.onboardingNeeded}
            onStartImport={() => {
              if (data.onboardingNeeded) {
                setProfileSetupOpen(true)
              } else {
                setCvUploadOpen(true)
              }
            }}
            personalVitae={data.personalVitae}
            surname={data.currentUser.surname}
            uploadState={cvUploadState}
          />
        )}
      </main>
      <CvUploadDialog
        open={cvUploadOpen}
        state={cvUploadState}
        onClose={() => { setCvUploadOpen(false) }}
        onUpload={onUploadCv}
      />
    </>
  )
}
