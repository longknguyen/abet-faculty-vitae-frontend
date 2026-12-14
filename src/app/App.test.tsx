import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, vi } from 'vitest'

import { rememberWorkspaceLoading } from '../features/auth/netBadgeAuthentication'
import { createHomeApi } from '../features/home/api/createHomeApi'
import type { HomeApi } from '../features/home/api/HomeApi'
import type { HomeData, RoleName } from '../features/home/model/homeSchemas'
import { loadFacultyVitae, saveFacultyVitae } from '../features/vitae-builder/api/FacultyVitaeApi'
import { createInitialVitaeData } from '../features/vitae-builder/model/initialVitaeData'
import { ApiError } from '../shared/http/ApiError'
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
  vitaeStarted: true,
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
    currentUser: { ...homeData.currentUser, ...data.currentUser, roles },
  }
  const loadHome = vi.fn().mockResolvedValueOnce(initial).mockResolvedValue(initial)
  const onboardFaculty = vi.fn().mockResolvedValue({})
  const updateFacultyName = vi.fn().mockResolvedValue({})
  const uploadCv = vi.fn()
  const loadCvProcessingStatus = vi.fn<HomeApi['loadCvProcessingStatus']>(() => new Promise(() => undefined))
  vi.mocked(createHomeApi).mockResolvedValue({
    loadHome,
    onboardFaculty,
    updateFacultyName,
    uploadCv,
    loadCvProcessingStatus,
  })
  return { loadHome, onboardFaculty, updateFacultyName, uploadCv, loadCvProcessingStatus, initial }
}

function renderWorkspace(path = '/') {
  const router = createMemoryRouter(workspaceRoutes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  vi.mocked(createHomeApi).mockImplementation(() => new Promise(() => undefined))
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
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

  it('holds the welcome title alone, then reveals the introduction and its Continue action', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    await act(async () => {
      renderWorkspace('/get-started')
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(screen.getByRole('heading', { name: 'Welcome to Vitae.' })).toBeInTheDocument()
    expect(screen.queryByText(/University of Virginia/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    await act(async () => { await vi.advanceTimersByTimeAsync(2500) })
    expect(screen.getByRole('heading', { name: 'Welcome to Vitae.' })).toBeInTheDocument()

    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(screen.queryByRole('heading', { name: 'Welcome to Vitae.' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'About Vitae...' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
  })

  it('skips the timed title for reduced motion and keeps the profile separate from the introduction', async () => {
    const { onboardFaculty } = mockWorkspace(['FACULTY', 'ADMIN'], { onboardingNeeded: true })
    const router = renderWorkspace('/faculty-reviews')

    expect(await screen.findByRole('heading', { name: 'About Vitae...' })).toHaveFocus()
    expect(screen.queryByRole('heading', { name: 'Welcome to Vitae.' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/get-started')
    expect(screen.getByText(/University of Virginia.*ABET accreditation reviews/i)).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Import CV' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Build Manually' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Information on File' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByRole('heading', { name: 'Information on File' })).toHaveFocus()
    expect(router.state.location.search).toBe('?step=profile')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Import CV' })).not.toBeInTheDocument()
    expect(screen.getByLabelText(/given name/i)).toHaveValue('Test')
    expect(screen.getByLabelText(/family name/i)).toHaveValue('User')
    expect(screen.getByLabelText(/name shown on your vitae/i)).toHaveValue('Test User')

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'About Vitae...' })).toHaveFocus()
    expect(onboardFaculty).not.toHaveBeenCalled()
  })

  it('opens the bookmarked name form without replaying the welcome', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    const { onboardFaculty } = mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    renderWorkspace('/get-started?step=profile')

    expect(await screen.findByRole('heading', { name: 'Information on File' })).toHaveFocus()
    expect(screen.queryByRole('heading', { name: 'Welcome to Vitae.' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Family Name *')).toHaveValue('User')
    expect(onboardFaculty).not.toHaveBeenCalled()
  })

  it.each(['/', '/my-vitae'])('resumes the start options at %s when the profile is the only saved work', async (path) => {
    mockWorkspace(['FACULTY'], { vitaeStarted: false, personalVitae: draftVitae })
    const router = renderWorkspace(path)

    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toHaveFocus()
    expect(router.state.location.pathname).toBe('/get-started')
    expect(screen.queryByRole('heading', { name: 'Information on File' })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('reopens My Vitae after a saved upload even while processing is queued', async () => {
    const { loadCvProcessingStatus } = mockWorkspace(['FACULTY'], { vitaeStarted: true, personalVitae: {
      ...draftVitae,
      sourceCv: {
        uploadId: '0199f80f-3bf3-7ed1-b5f8-060591413967',
        originalFilename: 'vitae.pdf',
        jobStatus: 'QUEUED',
        processingStage: 'QUEUED',
        processingJobId: '0199f80f-3bf3-7ed1-b5f8-060591413968',
      },
    } })
    loadCvProcessingStatus.mockResolvedValue({
      status: 'FAILED',
      currentStage: 'VALIDATING',
      errorMessage: 'The CV could not be processed.',
      processingJobId: '0199f80f-3bf3-7ed1-b5f8-060591413968',
      queuedAt: '2026-12-14T07:00:00Z',
      startedAt: null,
      completedAt: '2026-12-14T07:00:01Z',
    })
    const router = renderWorkspace()

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(screen.getByText('vitae.pdf · Queued')).toBeInTheDocument()
    expect(screen.queryByText('Source CV · Imported')).not.toBeInTheDocument()
    expect(await screen.findByRole('alert', undefined, { timeout: 3000 })).toHaveTextContent('The CV could not be processed.')
    expect(loadCvProcessingStatus).toHaveBeenCalledWith('0199f80f-3bf3-7ed1-b5f8-060591413968', expect.any(AbortSignal))
    fireEvent.click(screen.getByRole('button', { name: 'Retry CV Import' }))
    expect(await screen.findByRole('dialog', { name: 'Import CV' })).toBeInTheDocument()
  })

  it('offers a retry immediately when a failed import is saved', async () => {
    mockWorkspace(['FACULTY'], { personalVitae: {
      ...draftVitae,
      sourceCv: {
        uploadId: '0199f80f-3bf3-7ed1-b5f8-060591413967',
        originalFilename: 'failed.pdf',
        jobStatus: 'FAILED',
        processingStage: 'VALIDATING',
        errorMessage: 'Choose a different file.',
      },
    } })
    renderWorkspace('/my-vitae')

    expect(await screen.findByRole('alert')).toHaveTextContent('failed.pdf · Choose a different file.')
    expect(screen.queryByText('Source CV · Imported')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry CV Import' })).toBeEnabled()
  })

  it('returns from the start options to the saved name and updates it without creating a second profile', async () => {
    const { loadHome, onboardFaculty, updateFacultyName } = mockWorkspace(['FACULTY'], {
      currentUser: {
        ...homeData.currentUser,
        facultyName: {
          givenName: 'Taylor',
          middleName: 'Lee',
          familyName: 'User',
          suffix: 'Jr.',
          displayNameOverride: 'Test User',
        },
      },
    })
    const router = renderWorkspace('/get-started')

    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'Information on File' })).toHaveFocus()
    expect(router.state.location.search).toBe('?step=profile')
    expect(screen.getByLabelText('Given Name *')).toHaveValue('Taylor')
    expect(screen.getByLabelText('Middle Name')).toHaveValue('Lee')
    expect(screen.getByLabelText('Suffix')).toHaveValue('Jr.')

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'About Vitae...' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.change(screen.getByLabelText('Name Shown on Your Vitae'), { target: { value: ' Test User ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toHaveFocus()
    expect(updateFacultyName).not.toHaveBeenCalled()
    expect(loadHome).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    fireEvent.change(screen.getByLabelText('Name Shown on Your Vitae'), { target: { value: 'Taylor User' } })
    updateFacultyName.mockRejectedValueOnce(new ApiError('Method not allowed', 405))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Name editing is unavailable on this server')
    expect(screen.getByLabelText('Name Shown on Your Vitae')).toHaveValue('Taylor User')
    expect(router.state.location.search).toBe('?step=profile')
    updateFacultyName.mockClear()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toHaveFocus()
    expect(router.state.location.search).toBe('')
    expect(onboardFaculty).not.toHaveBeenCalled()
    expect(updateFacultyName).toHaveBeenCalledExactlyOnceWith({
      givenName: 'Taylor',
      middleName: 'Lee',
      familyName: 'User',
      suffix: 'Jr.',
      displayName: 'Taylor User',
    })
  })

  it('offers the three options after saving, then restores My Vitae after an upload is accepted', async () => {
    const { loadHome, onboardFaculty, uploadCv, initial } = mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    loadHome.mockResolvedValue({ ...initial, onboardingNeeded: false, vitaeStarted: false, personalVitae: draftVitae })
    uploadCv.mockResolvedValue({
      id: '0199f80f-3bf3-7ed1-b5f8-060591413967',
      originalFilename: 'vitae.pdf',
      processingJobId: '0199f80f-3bf3-7ed1-b5f8-060591413968',
      processingStatus: 'QUEUED',
    })
    const router = renderWorkspace()

    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    fireEvent.change(screen.getByLabelText('Name Shown on Your Vitae'), { target: { value: 'Test A. User' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toHaveFocus()
    expect(onboardFaculty).toHaveBeenCalledOnce()
    expect(onboardFaculty).toHaveBeenCalledWith(expect.objectContaining({
      displayName: 'Test A. User',
      applyNameChanges: true,
    }))
    expect(screen.queryByRole('heading', { name: 'Information on File' })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Paste CV Text' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paste CV Text' })).toHaveAccessibleDescription('Coming soon.')
    expect(screen.getByRole('link', { name: 'Build Manually' })).toHaveAttribute('href', '/build-vitae')

    const importCard = screen.getByRole('button', { name: 'Import CV' })
    fireEvent.click(within(importCard).getByText('Upload a PDF or Word document to create draft entries.'))
    const dialog = await screen.findByRole('dialog', { name: 'Import CV' })
    const file = new File(['sample'], 'vitae.pdf', { type: 'application/pdf' })
    fireEvent.change(within(dialog).getByLabelText(/choose a file/i), { target: { files: [file] } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import CV' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Continue to My Vitae' }))

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    expect(screen.getByText('vitae.pdf · Queued')).toBeInTheDocument()
  })

  it('explains why import is unavailable when the new profile has no cycle record', async () => {
    const { loadHome, initial } = mockWorkspace(['FACULTY'], { onboardingNeeded: true })
    loadHome.mockResolvedValue({ ...initial, onboardingNeeded: false })
    renderWorkspace()

    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Import CV' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import CV' })).toBeDisabled()
    expect(screen.getByText(/ask your review-cycle administrator/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Build Manually' })).toHaveAttribute('href', '/build-vitae')
  })

  it('takes the user to the manual builder after saving the profile, even without a current cycle', async () => {
    const { loadHome, onboardFaculty, initial } = mockWorkspace(['FACULTY'], {
      onboardingNeeded: true,
      cycle: null,
      vitaeStarted: false,
    })
    loadHome.mockResolvedValue({ ...initial, onboardingNeeded: false })
    onboardFaculty.mockRejectedValueOnce(new Error('Save failed'))
    vi.mocked(loadFacultyVitae).mockResolvedValue(createInitialVitaeData('Test User'))
    const router = renderWorkspace('/build-vitae')

    expect(await screen.findByRole('heading', { name: 'About Vitae...' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/get-started')
    expect(loadFacultyVitae).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save your name')
    expect(screen.getByRole('heading', { name: 'Information on File' })).toBeInTheDocument()
    expect(loadFacultyVitae).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import CV' })).toBeDisabled()
    const manualCard = screen.getByRole('link', { name: 'Build Manually' })
    fireEvent.click(within(manualCard).getByText('Add your education, experience, and other entries yourself.'))
    expect(await screen.findByRole('heading', { name: 'Build Your Vitae' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/build-vitae')
    fireEvent.click(screen.getByRole('link', { name: 'Back to Start Options' }))
    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toHaveFocus()
    expect(saveFacultyVitae).not.toHaveBeenCalled()

    vi.mocked(saveFacultyVitae)
      .mockRejectedValueOnce(new Error('Save failed'))
      .mockImplementation((draft) => Promise.resolve(draft))
    fireEvent.click(screen.getByRole('link', { name: 'Build Manually' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Add Education' }))
    fireEvent.change(screen.getByPlaceholderText('e.g. Bachelor of Science'), { target: { value: 'PhD' } })
    fireEvent.change(screen.getByPlaceholderText('e.g. Computer Science'), { target: { value: 'Computer Science' } })
    fireEvent.change(screen.getByPlaceholderText('e.g. University of Virginia'), { target: { value: 'University of Virginia' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    fireEvent.click(screen.getByRole('link', { name: 'Back to Start Options' }))
    expect(await screen.findByText('Save failed')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/build-vitae')
    expect(screen.getAllByText('PhD in Computer Science').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('link', { name: 'Back to Start Options' }))
    expect(await screen.findByRole('heading', { name: 'How Would You Like to Start?' })).toBeInTheDocument()
    expect(saveFacultyVitae).toHaveBeenCalledTimes(2)
    await act(async () => { await router.navigate('/') })
    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
  })

  it('offers the same edit action and keeps the source CV details after import', async () => {
    mockWorkspace(['FACULTY'], {
      personalVitae: {
        ...draftVitae,
        sourceCv: {
          uploadId: '0199f80f-3bf3-7ed1-b5f8-060591413967',
          originalFilename: 'vitae.pdf',
          jobStatus: 'SUCCEEDED',
          processingStage: 'COMPLETE',
        },
      },
    })
    renderWorkspace('/my-vitae')

    expect(await screen.findByRole('link', { name: 'Edit My Vitae' })).toHaveAttribute('href', '/build-vitae')
    expect(screen.getByText('vitae.pdf')).toBeInTheDocument()
    expect(screen.getByText('Your Next Step')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Import CV' })).not.toBeInTheDocument()
  })

  it('opens the manual builder from My Vitae and returns to the same workspace', async () => {
    const { loadHome } = mockWorkspace(['FACULTY', 'ADMIN'])
    vi.mocked(loadFacultyVitae).mockResolvedValue(createInitialVitaeData('Test User'))
    const router = renderWorkspace()

    const edit = await screen.findByRole('link', { name: 'Edit My Vitae' })
    expect(screen.queryByRole('button', { name: 'Import CV' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Build Manually' })).not.toBeInTheDocument()
    fireEvent.click(edit)

    expect(await screen.findByRole('heading', { name: 'Build Your Vitae' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/build-vitae')
    expect(loadFacultyVitae).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('link', { name: 'Back to My Vitae' }))

    expect(await screen.findByRole('heading', { name: 'Your faculty vitae.' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my-vitae')
    expect(loadHome).toHaveBeenCalledTimes(1)
  })
})
