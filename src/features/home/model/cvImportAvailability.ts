import type { HomeData } from './homeSchemas'

export function cvImportUnavailableReason({ cycle, personalVitae }: HomeData): string | null {
  if (cycle === null) {
    return 'CV importing will be available when a review cycle is current.'
  }

  if (personalVitae === null) {
    return 'Ask your review-cycle administrator to add you to the current cycle before importing a CV.'
  }

  return null
}
