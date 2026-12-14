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
    <section className="vitae-introduction w-full max-w-5xl text-center" aria-labelledby="vitae-introduction-title">
      <h1
        id="vitae-introduction-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title vitae-cinematic-title"
      >
        A vitae for ABET review.
      </h1>
      <div className="vitae-introduction-copy mx-auto mt-6 max-w-lg space-y-3 text-balance text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
        <p>
          Developed for the University of Virginia, Vitae helps faculty prepare a concise, consistent record for ABET accreditation reviews.
        </p>
        <p>Start with your CV or build your vitae one section at a time.</p>
      </div>
      <button type="button" className="text-button vitae-action mt-7 underline-offset-4 hover:underline" onClick={onContinue}>
        Continue
      </button>
    </section>
  )
}
