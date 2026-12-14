import { Navigate, useLocation } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'

export function HomePage() {
  const { data } = useWorkspace()
  const { hash } = useLocation()
  const { roles } = data.currentUser

  // Preserve bookmarks to the former Faculty section when the user can access it.
  if (hash === '#faculty' && roles.includes('ADMIN')) {
    return <Navigate to="/faculty-reviews" replace />
  }

  if (roles.includes('FACULTY') && data.vitaeStarted === false) {
    return <Navigate to="/get-started" replace />
  }

  return <Navigate to={roles.includes('FACULTY') ? '/my-vitae' : '/faculty-reviews'} replace />
}
