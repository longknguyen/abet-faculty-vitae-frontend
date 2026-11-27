import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useWorkspace } from '../../../app/workspaceContext'
import { FacultyRecordDialog } from '../components/FacultyRecordDialog'
import { FacultyTable } from '../components/FacultyTable'
import type { FacultyRecord } from '../model/homeSchemas'

export function FacultyReviewsPage() {
  const { data } = useWorkspace()
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyRecord>()

  if (!data.currentUser.roles.includes('ADMIN')) {
    return <Navigate to="/" replace />
  }

  const waiting = data.facultyRecords.filter((record) => record.status === 'SUBMITTED')
  const nextRecord = waiting.at(0)

  return (
    <main className="pb-12" aria-labelledby="faculty-reviews-title">
      <header className="flex flex-wrap items-end justify-between gap-5 py-8 sm:py-10">
        <div>
          <h1 id="faculty-reviews-title" className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Faculty Reviews
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
            {data.cycle?.label ?? 'No active review cycle'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-sm text-slate-500 dark:text-slate-300">
            {nextRecord === undefined ? 'No vitae awaiting review' : <>{waiting.length} awaiting review</>}
          </p>
          {nextRecord !== undefined && (
            <button type="button" className="primary-button" onClick={() => { setSelectedFaculty(nextRecord) }}>
              Review Next Vitae
            </button>
          )}
        </div>
      </header>
      <FacultyTable records={data.facultyRecords} onSelect={setSelectedFaculty} />
      <FacultyRecordDialog onClose={() => { setSelectedFaculty(undefined) }} record={selectedFaculty} />
    </main>
  )
}
