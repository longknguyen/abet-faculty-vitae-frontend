import { useEffect, useRef, useState, type SyntheticEvent } from 'react'

import type { FacultyOnboardingRequest } from '../api/HomeApi'
import type { FacultyName } from '../model/homeSchemas'

interface FacultyOnboardingProps {
  displayName: string
  surname: string | null
  facultyName?: FacultyName | null
  submitting: boolean
  error: string | null
  onBack: () => void
  onSubmit: (name: FacultyOnboardingRequest, hasChanges: boolean) => void
}

const nameFields = ['givenName', 'middleName', 'familyName', 'suffix', 'displayName'] as const

function inferredGivenName(displayName: string, surname: string | null): string {
  const normalisedDisplayName = displayName.trim()
  const normalisedSurname = surname?.trim()

  if (normalisedSurname !== undefined && normalisedSurname !== '') {
    const surnameStart = normalisedDisplayName.length - normalisedSurname.length
    if (
      surnameStart > 0
      && normalisedDisplayName.slice(surnameStart).toLocaleLowerCase()
        === normalisedSurname.toLocaleLowerCase()
    ) {
      const withoutSurname = normalisedDisplayName.slice(0, surnameStart).trim()
      if (withoutSurname !== '') {
        return withoutSurname
      }
    }
  }

  return normalisedDisplayName.split(/\s+/u)[0] ?? ''
}

export function FacultyOnboardingForm({
  displayName: identityDisplayName,
  surname,
  facultyName,
  submitting,
  onBack,
  onSubmit,
  error,
}: FacultyOnboardingProps) {
  const [initialName] = useState(() => ({
    givenName: facultyName?.givenName ?? inferredGivenName(identityDisplayName, surname),
    middleName: facultyName?.middleName ?? '',
    familyName: facultyName?.familyName ?? surname ?? '',
    suffix: facultyName?.suffix ?? '',
    displayName: facultyName ? facultyName.displayNameOverride ?? '' : identityDisplayName,
  }))
  const [submitted, setSubmitted] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    const data = new FormData(event.currentTarget)
    const readName = (field: typeof nameFields[number]) => {
      const value = data.get(field)
      return typeof value === 'string' ? value.trim() : ''
    }
    const request = {
      givenName: readName('givenName'),
      middleName: readName('middleName') || undefined,
      familyName: readName('familyName'),
      suffix: readName('suffix'),
      displayName: readName('displayName'),
    }
    const hasChanges = nameFields.some((field) => (request[field] ?? '') !== initialName[field].trim())
    onSubmit(request, hasChanges)
  }

  const inputClass = 'mt-2 w-full rounded-lg border border-[#24103e30] bg-white px-4 py-3 text-sm text-[#1c1730] outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 dark:border-[#eee1ff27] dark:bg-[#1c1a22] dark:text-[#f9f5ff] dark:focus:ring-blue-950'

  return (
    <section
      id="faculty-onboarding"
      aria-labelledby="onboarding-title"
      className="w-full max-w-2xl"
    >
      <h1
        id="onboarding-title"
        ref={heading}
        tabIndex={-1}
        className="onboarding-step-title vitae-pop-in origin-left text-4xl font-semibold tracking-[-0.05em] sm:text-5xl"
      >
        Information on File
      </h1>
      <p className="vitae-pop-in mt-3 origin-left text-sm leading-6 text-slate-600 [--vitae-pop-order:1] dark:text-slate-300">
        Review these details and make any changes needed for your faculty vitae.
      </p>

      <form className="mt-7 border-t border-[#24103e20] pt-7 dark:border-[#eee1ff27]" onSubmit={handleSubmit}>
        <fieldset className="grid gap-5 sm:grid-cols-2" disabled={submitting}>
          <div className="vitae-pop-in [--vitae-pop-order:2]">
            <label htmlFor="givenName" className="text-sm font-medium">Given Name *</label>
            <input
              id="givenName"
              name="givenName"
              autoComplete="given-name"
              required
              maxLength={100}
              defaultValue={initialName.givenName}
              className={inputClass}
            />
          </div>

          <div className="vitae-pop-in [--vitae-pop-order:3]">
            <label htmlFor="middleName" className="text-sm font-medium">Middle Name</label>
            <input
              id="middleName"
              name="middleName"
              autoComplete="additional-name"
              maxLength={100}
              defaultValue={initialName.middleName}
              className={inputClass}
            />
          </div>

          <div className="vitae-pop-in [--vitae-pop-order:4]">
            <label htmlFor="familyName" className="text-sm font-medium">Family Name *</label>
            <input
              id="familyName"
              name="familyName"
              autoComplete="family-name"
              required
              maxLength={100}
              defaultValue={initialName.familyName}
              className={inputClass}
            />
          </div>

          <div className="vitae-pop-in [--vitae-pop-order:5]">
            <label htmlFor="suffix" className="text-sm font-medium">Suffix</label>
            <input
              id="suffix"
              name="suffix"
              maxLength={50}
              placeholder="e.g. Jr."
              defaultValue={initialName.suffix}
              className={inputClass}
            />
          </div>
          <div className="vitae-pop-in [--vitae-pop-order:6] sm:col-span-2">
            <label htmlFor="displayName" className="text-sm font-medium">Name Shown on Your Vitae</label>
            <input
              id="displayName"
              name="displayName"
              autoComplete="name"
              maxLength={255}
              defaultValue={initialName.displayName}
              className={inputClass}
            />
          </div>
        </fieldset>

        {submitted && error !== null && (
          <p role="alert" className="mt-5 text-sm text-red-600 dark:text-red-300">{error}</p>
        )}

        <div className="mt-6 flex items-center justify-between gap-4 [--vitae-pop-order:7]">
          <button
            type="button"
            className="text-button vitae-action vitae-pop-in underline-offset-4 enabled:hover:underline"
            onClick={onBack}
            disabled={submitting}
          >
            Back
          </button>
          <button type="submit" disabled={submitting} className="primary-button vitae-action vitae-pop-in">
            {submitting ? 'Continuing…' : 'Continue'}
          </button>
        </div>
      </form>
    </section>
  )
}
