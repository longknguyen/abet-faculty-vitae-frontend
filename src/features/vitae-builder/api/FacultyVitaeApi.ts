import { apiFetch } from '../../../shared/http/apiFetch'
import type {
    ContributionEntry,
    VitaeData,
} from '../model/vitaeTypes'

type EducationResponse = {
    id: string
    degree: string
    discipline: string
    institution: string
    graduationYear: number | null
    displayOrder: number
}

type ExperienceResponse = {
    id: string
    experienceType: 'ACADEMIC' | 'INDUSTRY' | 'OTHER'
    organisation: string
    academicRank: string | null
    positionTitle: string
    startYear: number
    endYear: number | null
    isCurrent: boolean
    employmentType: 'FULL_TIME' | 'PART_TIME'
    displayOrder: number
}

type CredentialResponse = {
    id: string
    credentialType: 'LICENCE' | 'AWARD' | 'CERTIFICATION' | 'OTHER'
    name: string
    issuingOrganisation: string | null
    credentialNumber: string | null
    issueDate: string | null
    expirationDate: string | null
    displayOrder: number
}

type ProfessionalDevelopmentResponse = {
    id: string
    activityName: string
    provider: string | null
    startDate: string | null
    endDate: string | null
    description: string | null
    displayOrder: number
}

type ContributionResponse = {
    id: string
    title: string
    citation: string | null
    venueOrOrganisation: string | null
    contributionDate: string | null
    description: string | null
    displayOrder: number
}

type FacultyVitaeResponse = {
    name: string
    education: EducationResponse[]
    academicExperience: ExperienceResponse[]
    professionalExperience: ExperienceResponse[]
    credentials: CredentialResponse[]
    professionalDevelopment: ProfessionalDevelopmentResponse[]
    service: ContributionResponse[]
    publicationsPresentations: ContributionResponse[]
}

function toOptionalNumber(value: string): number | null {
    return value.trim() ? Number(value) : null
}

function mapContribution(
    entry: ContributionResponse,
    contributionType: ContributionEntry['contributionType'],
): ContributionEntry {
    return {
        ...entry,
        contributionType,
        citation: entry.citation ?? '',
        venueOrOrganisation: entry.venueOrOrganisation ?? '',
        contributionDate: entry.contributionDate ?? '',
        description: entry.description ?? '',
    }
}

function mapResponse(response: FacultyVitaeResponse): VitaeData {
    return {
        name: response.name,
        education: response.education.map((entry) => ({
            ...entry,
            graduationYear: entry.graduationYear?.toString() ?? '',
        })),
        academicExperience: response.academicExperience.map((entry) => ({
            ...entry,
            academicRank: entry.academicRank ?? '',
            startYear: String(entry.startYear),
            endYear: entry.endYear?.toString() ?? '',
        })),
        professionalExperience: response.professionalExperience.map((entry) => ({
            ...entry,
            academicRank: entry.academicRank ?? '',
            startYear: String(entry.startYear),
            endYear: entry.endYear?.toString() ?? '',
        })),
        credentials: response.credentials.map((entry) => ({
            ...entry,
            issuingOrganisation: entry.issuingOrganisation ?? '',
            credentialNumber: entry.credentialNumber ?? '',
            issueDate: entry.issueDate ?? '',
            expirationDate: entry.expirationDate ?? '',
        })),
        professionalDevelopment: response.professionalDevelopment.map((entry) => ({
            ...entry,
            provider: entry.provider ?? '',
            startDate: entry.startDate ?? '',
            endDate: entry.endDate ?? '',
            description: entry.description ?? '',
        })),
        service: response.service.map((entry) =>
            mapContribution(entry, 'SERVICE'),
        ),
        publicationsPresentations: response.publicationsPresentations.map(
            (entry) => mapContribution(entry, 'PUBLICATION_PRESENTATION'),
        ),
    }
}

function mapRequest(vitae: VitaeData) {
    return {
        name: vitae.name,
        education: vitae.education.map((entry) => ({
            degree: entry.degree,
            discipline: entry.discipline,
            institution: entry.institution,
            graduationYear: toOptionalNumber(entry.graduationYear),
            displayOrder: entry.displayOrder,
        })),
        academicExperience: vitae.academicExperience.map((entry) => ({
            experienceType: entry.experienceType,
            organisation: entry.organisation,
            academicRank: entry.academicRank || null,
            positionTitle: entry.positionTitle,
            startYear: Number(entry.startYear),
            endYear: toOptionalNumber(entry.endYear),
            isCurrent: entry.isCurrent,
            employmentType: entry.employmentType,
            displayOrder: entry.displayOrder,
        })),
        professionalExperience: vitae.professionalExperience.map((entry) => ({
            experienceType: entry.experienceType,
            organisation: entry.organisation,
            academicRank: entry.academicRank || null,
            positionTitle: entry.positionTitle,
            startYear: Number(entry.startYear),
            endYear: toOptionalNumber(entry.endYear),
            isCurrent: entry.isCurrent,
            employmentType: entry.employmentType,
            displayOrder: entry.displayOrder,
        })),
        credentials: vitae.credentials.map((entry) => ({
            credentialType: entry.credentialType,
            name: entry.name,
            issuingOrganisation: entry.issuingOrganisation || null,
            credentialNumber: entry.credentialNumber || null,
            issueDate: entry.issueDate || null,
            expirationDate: entry.expirationDate || null,
            displayOrder: entry.displayOrder,
        })),
        professionalDevelopment: vitae.professionalDevelopment.map((entry) => ({
            activityName: entry.activityName,
            provider: entry.provider || null,
            startDate: entry.startDate || null,
            endDate: entry.endDate || null,
            description: entry.description || null,
            displayOrder: entry.displayOrder,
        })),
        service: vitae.service.map((entry) => ({
            title: entry.title,
            citation: entry.citation || null,
            venueOrOrganisation: entry.venueOrOrganisation || null,
            contributionDate: entry.contributionDate || null,
            description: entry.description || null,
            displayOrder: entry.displayOrder,
        })),
        publicationsPresentations: vitae.publicationsPresentations.map((entry) => ({
            title: entry.title,
            citation: entry.citation || null,
            venueOrOrganisation: entry.venueOrOrganisation || null,
            contributionDate: entry.contributionDate || null,
            description: entry.description || null,
            displayOrder: entry.displayOrder,
        })),
    }
}

export async function loadFacultyVitae(): Promise<VitaeData> {
    const response = await apiFetch('/api/faculty/vitae')
    const data = await response.json() as FacultyVitaeResponse

    return mapResponse(data)
}

export async function saveFacultyVitae(
    vitae: VitaeData,
): Promise<VitaeData> {
    const response = await apiFetch('/api/faculty/vitae', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(mapRequest(vitae)),
    })

    const data = await response.json() as FacultyVitaeResponse

    return mapResponse(data)
}
