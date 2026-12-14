import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { FacultyOnboardingForm } from '../components/FacultyOnboarding'
import { PersonalVitaeSection } from '../components/PersonalVitaeSection'
import { WelcomeToVitae, type VitaeStartAction } from '../components/WelcomeToVitae'

export function MyVitaePage() {
  const {
    data,
    onOnboardFaculty,
    onboardingSubmitting,
    onboardingError,
    cvUploadState,
    onUploadCv,
  } = useWorkspace()
  const [startAction, setStartAction] = useState<VitaeStartAction | null>(null)

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  if (data.onboardingNeeded) {
    return (
      <main>
        {startAction === null ? (
          <WelcomeToVitae importAvailable={data.cycle !== null} onChoose={setStartAction} />
        ) : (
          <FacultyOnboardingForm
            displayName={data.currentUser.displayName}
            surname={data.currentUser.surname}
            submitting={onboardingSubmitting}
            error={onboardingError}
            onBack={() => { setStartAction(null) }}
            onSubmit={(request) => { void onOnboardFaculty(request) }}
          />
        )}
      </main>
    )
  }

  if (startAction === 'manual') {
    return <Navigate to="/build-vitae" />
  }

  const importUnavailable = data.cycle === null
    ? 'CV importing will be available when a review cycle is current.'
    : data.personalVitae === null
      ? 'Ask your review-cycle administrator to add you to the current cycle before importing a CV.'
      : null

  return (
    <>
      <main>
        <PersonalVitaeSection
          cycle={data.cycle}
          displayName={data.currentUser.displayName}
          importUnavailable={importUnavailable}
          onStartImport={() => { setStartAction('import') }}
          personalVitae={data.personalVitae}
          surname={data.currentUser.surname}
          uploadState={cvUploadState}
        />
      </main>
      <CvUploadDialog
        open={startAction === 'import' && importUnavailable === null}
        state={cvUploadState}
        onClose={() => { setStartAction(null) }}
        onUpload={onUploadCv}
      />
    </>
  )
}
