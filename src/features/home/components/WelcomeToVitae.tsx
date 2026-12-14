import { useEffect, useRef } from 'react'

export type VitaeStartAction = 'import' | 'manual'

interface WelcomeToVitaeProps {
  importAvailable: boolean
  onChoose: (action: VitaeStartAction) => void
}

export function WelcomeToVitae({ importAvailable, onChoose }: WelcomeToVitaeProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section className="vitae-welcome py-12 sm:py-20" aria-labelledby="vitae-welcome-title">
      <h1
        id="vitae-welcome-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title text-5xl font-semibold tracking-[-0.06em] sm:text-7xl"
      >
        Welcome to Vitae.
      </h1>
      <p className="mt-5 max-w-xl text-lg leading-7 text-slate-600 dark:text-slate-300">
        Create your faculty vitae for ABET review. Start with an existing CV or add your information one section at a time.
      </p>

      <ul className="mt-9 grid gap-4 md:grid-cols-3">
        <li className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 p-5 dark:border-white/15">
          <button
            type="button"
            className="primary-button"
            disabled={!importAvailable}
            aria-describedby="welcome-import-description"
            onClick={() => { onChoose('import') }}
          >
            Import CV
          </button>
          <p id="welcome-import-description" className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            {importAvailable
              ? 'Upload a PDF or Word document to create draft entries.'
              : 'CV importing will be available when a review cycle is current.'}
          </p>
        </li>
        <li className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 p-5 dark:border-white/15">
          <button
            type="button"
            className="text-button"
            disabled
            aria-describedby="welcome-paste-description"
          >
            Paste CV Text
          </button>
          <p id="welcome-paste-description" className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Coming soon.
          </p>
        </li>
        <li className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 p-5 dark:border-white/15">
          <button type="button" className="text-button" onClick={() => { onChoose('manual') }}>
            Build Manually
          </button>
          <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Add your education, experience, and other entries yourself.
          </p>
        </li>
      </ul>
    </section>
  )
}
