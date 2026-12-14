import { Navigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { PersonalVitaeSection } from '../components/PersonalVitaeSection'

export function MyVitaePage() {
  const { data, cvUploadState } = useWorkspace()

  if (!data.currentUser.roles.includes('FACULTY')) {
    return <Navigate to="/" replace />
  }

  if (data.vitaeStarted === false) {
    return <Navigate to="/get-started" replace />
  }

  return (
    <main>
      <PersonalVitaeSection
        cycle={data.cycle}
        displayName={data.currentUser.displayName}
        personalVitae={data.personalVitae}
        surname={data.currentUser.surname}
        uploadState={cvUploadState}
      />
    </main>
  )
}
