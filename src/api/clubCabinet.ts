import { frappeFetch } from './frappe'

type FrappeResponse<T> = { message: T }

export type ClubVerificationStatus =
  | 'Pending'
  | 'Submitted'
  | 'Under Review'
  | 'Changes Requested'
  | 'Approved'
  | 'Rejected'

export type ClubVerificationDocument = {
  document_type: string
  file: string
  document_number?: string
  expiry_date?: string | null
}

export type ClubApplicantData = {
  name: string
  full_name: string
  phone: string
  email: string
  photo: string | null
  city: string | null
}

export type ClubData = {
  name: string
  club_name: string
  title: string
  legal_name?: string | null
  registration_number?: string | null
  applicant?: string | null
  applicant_data?: ClubApplicantData | null
  country?: string | null
  city: string
  address?: string | null
  coordinates?: string | null
  logo?: string | null
  phone: string
  email?: string | null
  website?: string | null
  description?: string | null
  active: boolean
  verification_status: ClubVerificationStatus
  submitted_at?: string | null
  reviewed_by?: string | null
  reviewed_at?: string | null
  review_comment?: string | null
  verification_documents: ClubVerificationDocument[]
}

export type ClubStatusResponse = {
  has_approved_club: boolean
  club: ClubData | null
  my_role: 'Owner' | 'Administrator' | null
  verification_status: ClubVerificationStatus | null
  is_admin: boolean
}

export type SubmitClubApplicationPayload = {
  club_id?: string
  club_name: string
  legal_name?: string
  registration_number?: string
  country?: string
  city: string
  address?: string
  coordinates?: string
  phone: string
  email?: string
  website?: string
  description?: string
  logo?: string
  verification_documents?: ClubVerificationDocument[]
}

export type ClubMemberItem = {
  membership_id: string
  person_id: string
  full_name: string
  photo?: string | null
  phone?: string | null
  city?: string | null
  date_of_birth?: string | null
  membership_type: 'Athlete' | 'Trainer' | 'Administrator' | 'Owner'
  status: string
  joined_at?: string | null
  creation?: string | null
  standard_class?: string
  latin_class?: string
  dance_class?: string
  qualification?: string
  experience?: string
}

export type ClubTournamentActivityItem = {
  registration_id: string
  event_title: string
  event_date?: string | null
  city?: string
  athlete_name: string
  status: string
}

export type ClubCabinetData = {
  has_approved_club: boolean
  status?: ClubStatusResponse
  my_role?: 'Owner' | 'Administrator'
  club?: ClubData
  managed_clubs?: { club_id: string; role: string }[]
  stats?: {
    active_athletes_count: number
    active_trainers_count: number
    pending_requests_count: number
    upcoming_entries_count: number
  }
  pending_requests?: ClubMemberItem[]
  outgoing_invites?: ClubMemberItem[]
  members?: {
    athletes: ClubMemberItem[]
    trainers: ClubMemberItem[]
    admins: ClubMemberItem[]
  }
  tournament_activity?: ClubTournamentActivityItem[]
  linked_host_organization?: {
    exists: boolean
    id?: string | null
    display_name?: string | null
    status?: string | null
  }
}

export type SearchCandidateItem = {
  person_id: string
  full_name: string
  photo?: string | null
  phone?: string | null
  city?: string | null
  date_of_birth?: string | null
  info?: string
}

export type AdminClubApplicationsResponse = {
  applications: ClubData[]
  counts: {
    all: number
    submitted: number
    under_review: number
    changes_requested: number
    approved: number
    rejected: number
  }
}

export async function getMyClubStatus(): Promise<ClubStatusResponse> {
  const res = await frappeFetch<FrappeResponse<ClubStatusResponse>>(
    '/api/method/dance_platform.api.club_cabinet.get_my_club_status'
  )
  return res.message
}

export async function submitClubApplication(
  payload: SubmitClubApplicationPayload
): Promise<{ success: boolean; club: ClubData; message: string }> {
  const res = await frappeFetch<FrappeResponse<{ success: boolean; club: ClubData; message: string }>>(
    '/api/method/dance_platform.api.club_cabinet.submit_club_application',
    {
      method: 'POST',
      body: JSON.stringify({ payload }),
    }
  )
  return res.message
}

export async function getClubCabinetData(clubId?: string): Promise<ClubCabinetData> {
  const qs = clubId ? `?club_id=${encodeURIComponent(clubId)}` : ''
  const res = await frappeFetch<FrappeResponse<ClubCabinetData>>(
    `/api/method/dance_platform.api.club_cabinet.get_club_cabinet_data${qs}`
  )
  return res.message
}

export async function updateClubProfile(
  payload: Partial<ClubData> & { club_id: string }
): Promise<{ success: boolean; club: ClubData; message: string }> {
  const res = await frappeFetch<FrappeResponse<{ success: boolean; club: ClubData; message: string }>>(
    '/api/method/dance_platform.api.club_cabinet.update_club_profile',
    {
      method: 'POST',
      body: JSON.stringify({ payload }),
    }
  )
  return res.message
}

export async function respondClubMemberRequest(
  membershipId: string,
  action: 'approve' | 'reject' | 'cancel_invite' | 'remove'
): Promise<{ success: boolean; message: string }> {
  const res = await frappeFetch<FrappeResponse<{ success: boolean; message: string }>>(
    '/api/method/dance_platform.api.club_cabinet.respond_club_member_request',
    {
      method: 'POST',
      body: JSON.stringify({
        membership_id: membershipId,
        action,
      }),
    }
  )
  return res.message
}

export async function invitePersonToClub(
  clubId: string,
  personId: string,
  membershipType: 'Athlete' | 'Trainer' | 'Administrator' = 'Athlete'
): Promise<{ success: boolean; message: string }> {
  const res = await frappeFetch<FrappeResponse<{ success: boolean; message: string }>>(
    '/api/method/dance_platform.api.club_cabinet.invite_person_to_club',
    {
      method: 'POST',
      body: JSON.stringify({
        club_id: clubId,
        person_id: personId,
        membership_type: membershipType,
      }),
    }
  )
  return res.message
}

export async function searchPeopleForClubInvite(
  clubId: string,
  query: string,
  membershipType: 'Athlete' | 'Trainer' = 'Athlete'
): Promise<{ results: SearchCandidateItem[] }> {
  const params = new URLSearchParams()
  params.set('club_id', clubId)
  if (query) params.set('query', query)
  params.set('membership_type', membershipType)
  const res = await frappeFetch<FrappeResponse<{ results: SearchCandidateItem[] }>>(
    `/api/method/dance_platform.api.club_cabinet.search_people_for_club_invite?${params.toString()}`
  )
  return res.message
}

export async function adminGetClubApplications(
  statusFilter?: string,
  searchQuery?: string
): Promise<AdminClubApplicationsResponse> {
  const params = new URLSearchParams()
  if (statusFilter) params.set('status_filter', statusFilter)
  if (searchQuery) params.set('search_query', searchQuery)
  const qs = params.toString()
  const res = await frappeFetch<FrappeResponse<AdminClubApplicationsResponse>>(
    `/api/method/dance_platform.api.club_cabinet.admin_get_club_applications${qs ? `?${qs}` : ''}`
  )
  return res.message
}

export async function adminReviewClubApplication(
  clubId: string,
  action: 'approve' | 'request_changes' | 'reject' | 'under_review',
  reviewComment?: string
): Promise<{
  success: boolean
  club: ClubData
  message: string
}> {
  const res = await frappeFetch<
    FrappeResponse<{
      success: boolean
      club: ClubData
      message: string
    }>
  >('/api/method/dance_platform.api.club_cabinet.admin_review_club_application', {
    method: 'POST',
    body: JSON.stringify({
      club_id: clubId,
      action,
      review_comment: reviewComment,
    }),
  })
  return res.message
}

// ============================================================================
// Club Tournament Creation & Import Types and APIs
// ============================================================================

export type TournamentSectionType =
  | 'Single Dance'
  | '2 Dance Challenge'
  | '3 Dance Challenge'
  | '4 Dance Challenge'
  | '5 Dance Challenge'
  | 'Championship'
  | '10 Dance'
  | 'Show Dance'

export type TournamentAgeGroupItem = {
  group_code: string
  title: string
  age_from: number | null
  age_to: number | null
}

export type TournamentFeeTierItem = {
  tier_code: string
  title: string
  section_type: TournamentSectionType
  pricing_unit: 'Per Category' | 'Per Dance'
  solo_early_price: number
  solo_final_price: number
  couple_early_price: number
  couple_final_price: number
}

export type TournamentCategoryDraftItem = {
  id?: string
  section_type: TournamentSectionType
  program: string
  category_title: string
  age_group_label: string
  age_from: number | null
  age_to: number | null
  participation_type: 'Solo' | 'Couple' | 'Team' | 'Formation'
  skill_level_label: string
  class?: string
  dances_list: string
  pricing_unit: 'Per Category' | 'Per Dance'
  fee_tier_code?: string
  early_bird_price: number
  regular_price: number
  capacity: number
}

export type TournamentTicketDraftItem = {
  name?: string
  title: string
  type: 'Standard' | 'VIP' | 'Child' | 'Day' | 'Full Pass' | 'Competitor Entrance' | 'Free Child'
  price: number
  currency?: string
  includes_food: boolean
  age_from?: number | null
  age_to?: number | null
  capacity: number
  description?: string
}

export type TournamentOrganizerContactItem = {
  full_name: string
  role: string
  email: string
  phone: string
}

export type TournamentPartnerDraftItem = {
  partner_name: string
  partner_type: 'Co-Organizer' | 'Federation' | 'Sponsor' | 'Partner'
  logo?: string
  website?: string
}

export type TournamentDraftPayload = {
  title: string
  subtitle?: string
  description?: string
  federation?: string
  city: string
  country?: string
  venue?: string
  start_date: string
  end_date: string
  start_datetime?: string
  end_datetime?: string
  early_bird_deadline?: string | null
  currency: string
  cover?: string
  source_document?: string
  registration_rules?: string
  allow_solo?: boolean
  allow_couple?: boolean
  allow_team?: boolean
  organizer_contacts: TournamentOrganizerContactItem[]
  partners: TournamentPartnerDraftItem[]
  age_groups: TournamentAgeGroupItem[]
  fee_tiers: TournamentFeeTierItem[]
  categories: TournamentCategoryDraftItem[]
  tickets: TournamentTicketDraftItem[]
}

export type ClubTournamentListItem = {
  event_id: string
  tournament_id: string | null
  title: string
  subtitle: string
  federation: string
  start_datetime: string | null
  end_datetime: string | null
  early_bird_deadline: string | null
  city: string
  venue: string
  venue_title: string
  currency: string
  publication_status: string
  registration_status: string
  event_status: string
  cover: string
  categories_count: number
  tickets_count: number
  registrations_count: number
  paid_registrations_count: number
  revenue: number
}

export type VenueItem = {
  name: string
  title: string
  city: string
  address?: string
}

export async function parseTournamentDocument(
  clubId: string,
  file: File
): Promise<{
  success: boolean
  parser_engine: string
  warnings: string[]
  draft: TournamentDraftPayload
}> {
  const formData = new FormData()
  formData.append('club_id', clubId)
  formData.append('file', file)

  const res = await frappeFetch<
    FrappeResponse<{
      success: boolean
      parser_engine: string
      warnings: string[]
      draft: TournamentDraftPayload
    }>
  >('/api/method/dance_platform.api.tournament_import.parse_tournament_document', {
    method: 'POST',
    body: formData,
  })
  return res.message
}

export async function getClubTournaments(
  clubId: string
): Promise<{ tournaments: ClubTournamentListItem[]; venues: VenueItem[] }> {
  const res = await frappeFetch<
    FrappeResponse<{ tournaments: ClubTournamentListItem[]; venues: VenueItem[] }>
  >(`/api/method/dance_platform.api.club_cabinet.get_club_tournaments?club_id=${encodeURIComponent(clubId)}`)
  return res.message
}

export async function getClubTournamentDetails(
  clubId: string,
  eventId: string
): Promise<{
  event_id: string
  tournament_id: string | null
  publication_status: string
  draft: TournamentDraftPayload
}> {
  const params = new URLSearchParams({ club_id: clubId, event_id: eventId })
  const res = await frappeFetch<
    FrappeResponse<{
      event_id: string
      tournament_id: string | null
      publication_status: string
      draft: TournamentDraftPayload
    }>
  >(`/api/method/dance_platform.api.club_cabinet.get_club_tournament_details?${params.toString()}`)
  return res.message
}

export async function saveClubTournament(
  clubId: string,
  payload: TournamentDraftPayload,
  publish: boolean,
  eventId?: string
): Promise<{
  success: boolean
  event_id: string
  tournament_id: string
  categories_count: number
  tickets_count: number
  message: string
}> {
  const res = await frappeFetch<
    FrappeResponse<{
      success: boolean
      event_id: string
      tournament_id: string
      categories_count: number
      tickets_count: number
      message: string
    }>
  >('/api/method/dance_platform.api.club_cabinet.save_club_tournament', {
    method: 'POST',
    body: JSON.stringify({
      club_id: clubId,
      payload,
      publish: publish ? 1 : 0,
      event_id: eventId || undefined,
    }),
  })
  return res.message
}
