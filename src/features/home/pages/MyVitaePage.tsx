import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { CvUploadDialog } from '../components/CvUploadDialog'
import { PersonalVitaeSection } from '../components/PersonalVitaeSection'
import { cvImportUnavailableReason } from '../model/cvImportAvailability'

export function MyVitaePage() {
  const { data, cvUploadState, onUploadCv } = useWorkspace()
  const [cvUploadOpen, setCvUploadOpen] = useState(false)

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  const importUnavailable = cvImportUnavailableReason(data)

  return (
    <>
      <main>
        <PersonalVitaeSection
          cycle={data.cycle}
          displayName={data.currentUser.displayName}
          importUnavailable={importUnavailable}
          onStartImport={() => { setCvUploadOpen(true) }}
          personalVitae={data.personalVitae}
          surname={data.currentUser.surname}
          uploadState={cvUploadState}
        />
      </main>
      <CvUploadDialog
        open={cvUploadOpen && importUnavailable === null}
        state={cvUploadState}
        onClose={() => { setCvUploadOpen(false) }}
        onUpload={onUploadCv}
      />
    </>
  )
}
