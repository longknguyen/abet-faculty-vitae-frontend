import { useEffect, useRef } from 'react'

interface WelcomeToVitaeProps {
  onContinue: () => void
}

export function WelcomeToVitae({ onContinue }: WelcomeToVitaeProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section className="vitae-welcome w-full max-w-2xl text-center" aria-labelledby="vitae-welcome-title">
      <h1
        id="vitae-welcome-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title text-5xl font-semibold tracking-[-0.06em] sm:text-7xl"
      >
        Welcome to Vitae.
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-lg leading-7 text-slate-600 dark:text-slate-300">
        Vitae was developed for the University of Virginia to help faculty prepare a concise, consistent vitae for ABET accreditation reviews.
      </p>
      <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300">
        Use your existing CV or enter your education, experience, and contributions directly.
      </p>
      <button type="button" className="primary-button mt-8" onClick={onContinue}>
        Get Started
      </button>
    </section>
  )
}
