import { ClipboardPaste, FilePenLine, FileUp } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

interface VitaeStartOptionsProps {
  importUnavailable: string | null
  onImport: () => void
  onBack: () => void
}

export function VitaeStartOptions({ importUnavailable, onImport, onBack }: VitaeStartOptionsProps) {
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
        className="onboarding-step-title vitae-pop-in text-4xl font-semibold tracking-[-0.05em] sm:text-5xl"
      >
        How Would You Like to Start?
      </h1>

      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        <li className="flex">
          <button
            type="button"
            className="vitae-option-card vitae-action vitae-pop-in [--vitae-pop-order:1]"
            disabled={importUnavailable !== null}
            aria-labelledby="start-import-title"
            aria-describedby="start-import-description"
            onClick={onImport}
          >
            <FileUp aria-hidden="true" className="vitae-option-icon" />
            <span id="start-import-title" className="font-semibold">Import CV</span>
            <span id="start-import-description" className="vitae-option-description">
              {importUnavailable ?? 'Upload a PDF or Word document to create draft entries.'}
            </span>
          </button>
        </li>
        <li className="flex">
          <button
            type="button"
            className="vitae-option-card vitae-pop-in [--vitae-pop-order:2]"
            disabled
            aria-labelledby="start-paste-title"
            aria-describedby="start-paste-description"
          >
            <ClipboardPaste aria-hidden="true" className="vitae-option-icon" />
            <span id="start-paste-title" className="font-semibold">Paste CV Text</span>
            <span id="start-paste-description" className="vitae-option-description">Coming soon.</span>
          </button>
        </li>
        <li className="flex">
          <Link
            to="/build-vitae"
            replace
            className="vitae-option-card vitae-action vitae-pop-in [--vitae-pop-order:3]"
            aria-labelledby="start-manual-title"
            aria-describedby="start-manual-description"
          >
            <FilePenLine aria-hidden="true" className="vitae-option-icon" />
            <span id="start-manual-title" className="font-semibold">Build Manually</span>
            <span id="start-manual-description" className="vitae-option-description">
              Add your education, experience, and other entries yourself.
            </span>
          </Link>
        </li>
      </ul>
      <div className="mt-6 text-left">
        <button
          type="button"
          className="text-button vitae-action vitae-pop-in underline-offset-4 enabled:hover:underline [--vitae-pop-order:4]"
          onClick={onBack}
        >
          Back
        </button>
      </div>
    </section>
  )
}
