import type { RouteObject } from 'react-router-dom'

import { FacultyReviewsPage } from '../features/home/pages/FacultyReviewsPage'
import { GetStartedPage } from '../features/home/pages/GetStartedPage'
import { HomePage } from '../features/home/pages/HomePage'
import { MyVitaePage } from '../features/home/pages/MyVitaePage'
import { ReviewCyclesPage } from '../features/review-cycles/pages/ReviewCyclesPage'
import { VitaeBuilderPage } from '../features/vitae-builder/pages/VitaeBuilderPage'
import { WorkspaceLayout } from './WorkspaceLayout'

export const workspaceRoutes: RouteObject[] = [
  {
    path: '/',
    element: <WorkspaceLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'get-started', element: <GetStartedPage /> },
      { path: 'my-vitae', element: <MyVitaePage /> },
      { path: 'faculty-reviews', element: <FacultyReviewsPage /> },
      { path: 'review-cycles', element: <ReviewCyclesPage /> },
      { path: 'build-vitae', element: <VitaeBuilderPage /> },
    ],
  },
]
