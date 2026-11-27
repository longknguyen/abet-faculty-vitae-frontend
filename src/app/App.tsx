import { createBrowserRouter, RouterProvider } from 'react-router-dom'

import { workspaceRoutes } from './workspaceRoutes'

const router = createBrowserRouter(workspaceRoutes)

export function App() {
  return <RouterProvider router={router} />
}
