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
    <section className="vitae-step-enter w-full max-w-2xl text-center" aria-labelledby="vitae-introduction-title">
      <h1
        id="vitae-introduction-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title text-4xl font-semibold tracking-[-0.05em] sm:text-5xl"
      >
        About Vitae
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-lg leading-7 text-slate-600 dark:text-slate-300">
        Vitae was developed for the University of Virginia to help faculty prepare a concise, consistent vitae for ABET accreditation reviews.
      </p>
      <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300">
        Use your existing CV or enter your education, experience, and contributions directly.
      </p>
      <button type="button" className="text-button vitae-action mt-6 underline-offset-4 hover:underline" onClick={onContinue}>
        Continue
      </button>
    </section>
  )
}
