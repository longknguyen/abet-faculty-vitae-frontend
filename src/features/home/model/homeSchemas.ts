import { z } from 'zod'

export const roleNameSchema = z.enum(['ADMIN', 'FACULTY'])
export const facultyCycleStatusSchema = z.enum(['DRAFT', 'SUBMITTED', 'VERIFIED'])
export const processingJobStatusSchema = z.enum(['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED'])
export const processingStageSchema = z.enum([
  'QUEUED',
  'VALIDATING',
  'EXTRACTING_TEXT',
  'STRUCTURING_WITH_AI',
  'CREATING_REVIEW',
  'COMPLETE',
])
export const reviewSectionTypeSchema = z.enum([
  'PROFILE',
  'EDUCATION',
  'EXPERIENCE',
  'CREDENTIAL',
  'PROFESSIONAL_DEVELOPMENT',
  'SERVICE',
  'PUBLICATION_PRESENTATION',
])

const nonBlankName = z.string().trim().min(1)
const nonBlankText = nonBlankName.max(255)
const nullableIsoInstant = z.iso.datetime({ offset: true }).nullable()

const facultyNameSchema = z.object({
  givenName: z.string(),
  middleName: z.string().nullable(),
  familyName: z.string(),
  suffix: z.string().nullable(),
  displayNameOverride: z.string().nullable(),
})

export const homeDataSchema = z.object({
  currentUser: z.object({
    id: z.uuid(),
    displayName: nonBlankName,
    surname: nonBlankText.nullable(),
    roles: z.array(roleNameSchema).min(1),
    facultyName: facultyNameSchema.nullish(),
  }),
  cycle: z
    .object({
      id: z.uuid(),
      label: nonBlankText,
      departmentName: nonBlankText,
    })
    .nullable(),
  personalVitae: z
    .object({
      facultyCycleRecordId: z.uuid(),
      status: facultyCycleStatusSchema,
      contentRevision: z.number().int().nonnegative(),
      sourceCv: z
        .object({
          uploadId: z.uuid(),
          originalFilename: nonBlankText,
          jobStatus: processingJobStatusSchema,
          processingStage: processingStageSchema,
        processingJobId: z.uuid().nullish(),
        errorMessage: z.string().nullish(),
        })
        .nullable(),
      nextReviewItem: z
        .object({
          reviewId: z.uuid(),
          reviewItemId: z.uuid(),
          section: reviewSectionTypeSchema,
          title: nonBlankText,
          detail: nonBlankText,
        })
        .nullable(),
      previewSections: z
        .array(
          z.object({
            heading: nonBlankText,
            lines: z.array(nonBlankText).max(8),
          }),
        )
        .max(8),
    })
    .nullable(),
  facultyRecords: z.array(
    z.object({
      professorId: z.uuid(),
      facultyCycleRecordId: z.uuid().nullable(),
      displayName: nonBlankName,
      status: facultyCycleStatusSchema.nullable(),
      updatedAt: nullableIsoInstant,
      version: z.number().int().nonnegative().nullable(),
    }),
  ),
  onboardingNeeded: z.boolean(),
  vitaeStarted: z.boolean().optional(),
})

export type HomeData = z.infer<typeof homeDataSchema>
export type FacultyName = z.infer<typeof facultyNameSchema>
export type RoleName = z.infer<typeof roleNameSchema>
export type FacultyCycleStatus = z.infer<typeof facultyCycleStatusSchema>
export type FacultyRecord = HomeData['facultyRecords'][number]
