import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

interface VitaeStartOptionsProps {
  importUnavailable: string | null
  onImport: () => void
}

export function VitaeStartOptions({ importUnavailable, onImport }: VitaeStartOptionsProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section className="w-full max-w-5xl text-center" aria-labelledby="vitae-start-title">
      <h1
        id="vitae-start-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title vitae-step-enter text-4xl font-semibold tracking-[-0.05em] sm:text-5xl"
      >
        How Would You Like to Start?
      </h1>

      <ul className="vitae-step-enter mt-8 grid gap-4 md:grid-cols-3">
        <li className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 p-5 dark:border-white/15">
          <button
            type="button"
            className="primary-button vitae-action"
            disabled={importUnavailable !== null}
            aria-describedby="start-import-description"
            onClick={onImport}
          >
            Import CV
          </button>
          <p id="start-import-description" className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            {importUnavailable ?? 'Upload a PDF or Word document to create draft entries.'}
          </p>
        </li>
        <li className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 p-5 dark:border-white/15">
          <button type="button" className="text-button" disabled aria-describedby="start-paste-description">
            Paste CV Text
          </button>
          <p id="start-paste-description" className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Coming soon.
          </p>
        </li>
        <li className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 p-5 dark:border-white/15">
          <Link to="/build-vitae" replace className="text-button vitae-action" aria-describedby="start-manual-description">
            Build Manually
          </Link>
          <p id="start-manual-description" className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Add your education, experience, and other entries yourself.
          </p>
        </li>
      </ul>
    </section>
  )
}
