import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { PersonalVitaeSection } from '../components/PersonalVitaeSection'
import { cvImportUnavailableReason } from '../model/cvImportAvailability'

export function MyVitaePage() {
  const { data, cvUploadState, onUploadCv } = useWorkspace()
  const [retryImportOpen, setRetryImportOpen] = useState(false)

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  if (data.vitaeStarted === false) {
    return <Navigate to="/get-started" replace />
  }

  const canImport = cvImportUnavailableReason(data) === null
  return (
    <main>
      <PersonalVitaeSection
        cycle={data.cycle}
        displayName={data.currentUser.displayName}
        personalVitae={data.personalVitae}
        surname={data.currentUser.surname}
        uploadState={cvUploadState}
        onRetryImport={canImport ? () => { setRetryImportOpen(true) } : undefined}
      />
      {retryImportOpen && canImport && (
        <CvUploadDialog
          open
          state={cvUploadState}
          onClose={() => { setRetryImportOpen(false) }}
          onUpload={onUploadCv}
        />
      )}
    </main>
  )
}
