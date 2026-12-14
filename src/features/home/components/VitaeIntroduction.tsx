import { useEffect, useRef } from 'react'

interface VitaeIntroductionProps {
  onContinue: () => void
}

export function VitaeIntroduction({ onContinue }: VitaeIntroductionProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section
      className="vitae-introduction grid w-full max-w-5xl items-center gap-7 text-left md:grid-cols-2 md:gap-16"
      aria-labelledby="vitae-introduction-title"
    >
      <h1
        id="vitae-introduction-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title vitae-cinematic-title"
      >
        About Vitae...
      </h1>
      <div className="vitae-introduction-copy max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
        <p>
          Developed for the University of Virginia, Vitae helps faculty prepare a concise, consistent record for ABET accreditation reviews.
        </p>
        <p className="mt-3">Start with your CV or build your vitae one section at a time.</p>
        <button type="button" className="text-button vitae-action mt-5 underline-offset-4 hover:underline" onClick={onContinue}>
          Continue
        </button>
      </div>
    </section>
  )
}
