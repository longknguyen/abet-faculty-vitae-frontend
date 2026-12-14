import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, vi } from 'vitest'

import { rememberWorkspaceLoading } from '../features/auth/netBadgeAuthentication'
import { createHomeApi } from '../features/home/api/createHomeApi'
import type { HomeData, RoleName } from '../features/home/model/homeSchemas'
import { loadFacultyVitae } from '../features/vitae-builder/api/FacultyVitaeApi'
import { createInitialVitaeData } from '../features/vitae-builder/model/initialVitaeData'
import { workspaceRoutes } from './workspaceRoutes'

vi.mock('../features/home/api/createHomeApi')
vi.mock('../features/vitae-builder/api/FacultyVitaeApi')

const homeData: HomeData = {
  currentUser: {
    id: '0199f80f-3bf3-7ed1-b5f8-060591413962',
    displayName: 'Test User',
    surname: 'User',
    roles: ['FACULTY', 'ADMIN'],
  },
  cycle: {
    id: '0199f80f-3bf3-7ed1-b5f8-060591413963',
    label: '2027–28',
    departmentName: 'Computer Science',
  },
  personalVitae: null,
  facultyRecords: [
    {
      professorId: '0199f80f-3bf3-7ed1-b5f8-060591413964',
      facultyCycleRecordId: '0199f80f-3bf3-7ed1-b5f8-060591413965',
      displayName: 'Casey Example',
      status: 'SUBMITTED',
      updatedAt: null,
      version: 0,
    },
  ],
  onboardingNeeded: false,
}

const draftVitae: NonNullable<HomeData['personalVitae']> = {
  facultyCycleRecordId: '0199f80f-3bf3-7ed1-b5f8-060591413966',
  status: 'DRAFT',
  contentRevision: 0,
  sourceCv: null,
  nextReviewItem: null,
  previewSections: [],
}

function mockWorkspace(roles: RoleName[], data: Partial<HomeData> = {}) {
  const initial: HomeData = {
    ...homeData,
    ...data,
    currentUser: { ...homeData.currentUser, roles },
  }
  const loadHome = vi.fn().mockResolvedValueOnce(initial).mockResolvedValue(initial)
  const onboardFaculty = vi.fn().mockResolvedValue({})
  vi.mocked(createHomeApi).mockResolvedValue({
    loadHome,
    onboardFaculty,
    uploadCv: vi.fn(),
    loadCvProcessingStatus: vi.fn(),
  })
  return { loadHome, onboardFaculty, initial }
}

function renderWorkspace(path = '/') {
  const router = createMemoryRouter(workspaceRoutes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  vi.mocked(createHomeApi).mockImplementation(() => new Promise(() => undefined))
})

afterEach(() => {
  vi.resetAllMocks()
  globalThis.sessionStorage.clear()
})

describe('workspace routes', () => {
  it('renders a neutral opening state while authentication is unknown', () => {
    renderWorkspace()

    expect(screen.getByRole('status')).toHaveTextContent('Opening Vitae')
  })

  it('renders the workspace skeleton after authentication has started', () => {
    rememberWorkspaceLoading()

    renderWorkspace()

    expect(screen.getByRole('status')).toHaveTextContent('Loading your workspace')
  })

  it('lands dual-role users on My Vitae and opens the review queue on its own page', async () => {
    const { loadHome } = mockWorkspace(['ADMIN', 'FACULTY'])
    const router = renderWorkspace()

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(screen.getByRole('link', { name: 'My Vitae' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: 'Overview' })).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Review Cycles' })).toHaveAttribute('href', '/review-cycles')

    fireEvent.click(screen.getByRole('link', { name: 'Faculty Reviews' }))

    expect(await screen.findByRole('heading', { name: 'Faculty Reviews' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/faculty-reviews')
    expect(screen.getByRole('link', { name: 'Faculty Reviews' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('button', { name: 'Import CV' })).not.toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Casey Example' })).toBeInTheDocument()
    expect(screen.getByText('1 awaiting review')).toBeInTheDocument()
    expect(loadHome).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Review Next Vitae' }))
    expect(screen.getByRole('dialog', { name: 'Faculty Vitae' })).toHaveTextContent('Casey Example')
  })

  it.each(['/', '/my-vitae', '/build-vitae'])('shows Faculty Reviews for an admin-only user opening %s', async (path) => {
    mockWorkspace(['ADMIN'], { facultyRecords: [], cycle: null })
    const router = renderWorkspace(path)

    expect(await screen.findByRole('heading', { name: 'Faculty Reviews' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/faculty-reviews')
    expect(screen.queryByRole('link', { name: 'My Vitae' })).not.toBeInTheDocument()
    expect(screen.getByText('No active review cycle')).toBeInTheDocument()
    expect(screen.getByText('No vitae awaiting review')).toBeInTheDocument()
    expect(screen.getByText('Showing 0 of 0 faculty')).toBeInTheDocument()
    expect(loadFacultyVitae).not.toHaveBeenCalled()
  })

  it.each(['/', '/faculty-reviews'])('shows My Vitae for a faculty-only user opening %s', async (path) => {
    mockWorkspace(['FACULTY'], { facultyRecords: [] })
    const router = renderWorkspace(path)

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(screen.queryByRole('link', { name: 'Faculty Reviews' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Review Cycles' })).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('opens an existing Faculty bookmark for a dual-role user', async () => {
    mockWorkspace(['ADMIN', 'FACULTY'])
    const router = renderWorkspace('/#faculty')

    expect(await screen.findByRole('heading', { name: 'Faculty Reviews' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/faculty-reviews')
  })

  it('explains Vitae and shows the prefilled profile after choosing an available option', async () => {
    const { onboardFaculty } = mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    renderWorkspace()

    expect(await screen.findByRole('heading', { name: 'Welcome to Vitae.' })).toHaveFocus()
    expect(screen.getByText(/create your faculty vitae for ABET review/i)).toBeInTheDocument()
    const paste = screen.getByRole('button', { name: 'Paste CV Text' })
    expect(paste).toBeDisabled()
    expect(paste).toHaveAccessibleDescription('Coming soon.')
    expect(screen.getByRole('button', { name: 'Build Manually' })).toBeEnabled()
    expect(screen.queryByRole('heading', { name: 'Information on File' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Import CV' }))

    expect(screen.getByRole('heading', { name: 'Information on File' })).toHaveFocus()
    expect(screen.getByLabelText(/given name/i)).toHaveValue('Test')
    expect(screen.getByLabelText(/family name/i)).toHaveValue('User')
    expect(screen.getByLabelText(/name shown on your vitae/i)).toHaveValue('Test User')

    fireEvent.click(screen.getByRole('button', { name: 'Back to Welcome' }))
    expect(screen.getByRole('heading', { name: 'Welcome to Vitae.' })).toHaveFocus()
    expect(onboardFaculty).not.toHaveBeenCalled()
  })

  it('opens the upload form automatically after confirming a provisioned profile', async () => {
    const { loadHome, onboardFaculty, initial } = mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    loadHome.mockResolvedValue({ ...initial, onboardingNeeded: false, personalVitae: draftVitae })
    renderWorkspace()

    fireEvent.click(await screen.findByRole('button', { name: 'Import CV' }))
    fireEvent.change(screen.getByLabelText('Name Shown on Your Vitae'), { target: { value: 'Test A. User' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('dialog', { name: 'Import CV' })).toBeInTheDocument()
    expect(onboardFaculty).toHaveBeenCalledOnce()
    expect(onboardFaculty).toHaveBeenCalledWith(expect.objectContaining({ displayName: 'Test A. User' }))
    expect(screen.queryByRole('heading', { name: 'Welcome to Vitae.' })).not.toBeInTheDocument()
  })

  it('explains why import is unavailable when the new profile has no cycle record', async () => {
    const { loadHome, initial } = mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    loadHome.mockResolvedValue({ ...initial, onboardingNeeded: false })
    renderWorkspace()

    fireEvent.click(await screen.findByRole('button', { name: 'Import CV' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Import CV' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import CV' })).toBeDisabled()
    expect(screen.getByText(/ask your review-cycle administrator/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Build Manually' })).toHaveAttribute('href', '/build-vitae')
  })

  it('takes the user to the manual builder after saving the profile, even without a current cycle', async () => {
    const { loadHome, onboardFaculty, initial } = mockWorkspace(['FACULTY'], {
      onboardingNeeded: true,
      cycle: null,
    })
    loadHome.mockResolvedValue({ ...initial, onboardingNeeded: false })
    onboardFaculty.mockRejectedValueOnce(new Error('Save failed'))
    vi.mocked(loadFacultyVitae).mockResolvedValue(createInitialVitaeData('Test User'))
    const router = renderWorkspace('/build-vitae')

    expect(await screen.findByRole('heading', { name: 'Welcome to Vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(loadFacultyVitae).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Import CV' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Build Manually' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not finish loading your profile/i)
    expect(screen.getByRole('heading', { name: 'Information on File' })).toBeInTheDocument()
    expect(loadFacultyVitae).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('heading', { name: 'Build Your Vitae' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/build-vitae')
  })

  it('opens the upload form when an onboarded faculty user imports a CV', async () => {
    mockWorkspace(['FACULTY'], { personalVitae: draftVitae })
    renderWorkspace('/my-vitae')

    fireEvent.click(await screen.findByRole('button', { name: 'Import CV' }))

    expect(screen.getByRole('dialog', { name: 'Import CV' })).toBeInTheDocument()
    expect(screen.getByLabelText(/choose a file/i)).toHaveAttribute('accept', expect.stringContaining('.docx'))
  })

  it('opens the manual builder from My Vitae and returns to the same workspace', async () => {
    const { loadHome } = mockWorkspace(['FACULTY', 'ADMIN'])
    vi.mocked(loadFacultyVitae).mockResolvedValue(createInitialVitaeData('Test User'))
    const router = renderWorkspace()

    fireEvent.click(await screen.findByRole('link', { name: 'Build Manually' }))

    expect(await screen.findByRole('heading', { name: 'Build Your Vitae' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/build-vitae')
    expect(loadFacultyVitae).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('link', { name: 'Back to My Vitae' }))

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(loadHome).toHaveBeenCalledTimes(1)
  })
})
