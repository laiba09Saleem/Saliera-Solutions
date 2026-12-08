export type UserRole = 'donor' | 'ngo' | 'volunteer' | 'admin'
export type AccountStatus = 'active' | 'suspended' | 'pending'
export type VerificationStatus = 'pending' | 'verified' | 'rejected'
export type AvailabilityStatus = 'available' | 'unavailable' | 'assigned'
export type DonorType = 'restaurant' | 'bakery' | 'wedding_hall' | 'caterer' | 'other'

export type DonationStatus =
  | 'draft'
  | 'available'
  | 'partially_allocated'
  | 'fully_allocated'
  | 'in_rescue'
  | 'completed'
  | 'cancelled'
  | 'expired'

export type MatchStatus =
  | 'suggested'
  | 'offered'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'collected'
  | 'delivered'

export type AssignmentPickupStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'pickup_in_progress'
  | 'picked_up'
  | 'cancelled'
  | 'failed'

export type AssignmentDeliveryStatus =
  | 'pending'
  | 'delivery_in_progress'
  | 'delivered'
  | 'failed'

export type DemandStatus = 'active' | 'partially_fulfilled' | 'fulfilled' | 'expired' | 'cancelled'

export interface Profile {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  role: UserRole
  avatar_url: string | null
  account_status: AccountStatus
  created_at: string
  updated_at: string
}

export interface DonorProfile {
  id: string
  user_id: string
  organization_name: string | null
  donor_type: DonorType | null
  address: string | null
  city: string | null
  latitude: number | null
  longitude: number | null
  verification_status: VerificationStatus
  created_at: string
}

export interface NgoProfile {
  id: string
  user_id: string
  organization_name: string
  registration_number: string | null
  description: string | null
  address: string | null
  city: string | null
  latitude: number | null
  longitude: number | null
  receiving_capacity: number | null
  preferred_food_categories: string[] | null
  verification_status: VerificationStatus
  created_at: string
}

export interface VolunteerProfile {
  id: string
  user_id: string
  city: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  availability_status: AvailabilityStatus
  transport_type: string | null
  created_at: string
}

export interface NgoDemand {
  id: string
  ngo_id: string
  food_category: string
  requested_quantity: number
  remaining_quantity: number
  required_by: string | null
  preferred_pickup_window: { start: string; end: string } | null
  demand_status: DemandStatus
  created_at: string
}

export interface Donation {
  id: string
  donor_id: string
  food_name: string
  description: string | null
  food_category: string
  quantity: number
  unit: string
  preparation_time: string | null
  pickup_deadline: string
  storage_conditions: string | null
  packaging_status: string | null
  pickup_address: string
  city: string
  latitude: number | null
  longitude: number | null
  image_url: string | null
  status: DonationStatus
  created_at: string
  updated_at: string
}

export interface Match {
  id: string
  donation_id: string
  ngo_id: string
  demand_id: string | null
  allocated_quantity: number
  matching_score: number | null
  match_reason: Record<string, unknown> | null
  status: MatchStatus
  rejection_reason: string | null
  accepted_at: string | null
  created_at: string
}

export interface Assignment {
  id: string
  match_id: string
  donation_id: string
  volunteer_id: string
  pickup_status: AssignmentPickupStatus
  delivery_status: AssignmentDeliveryStatus
  assigned_at: string
  accepted_at: string | null
  pickup_at: string | null
  delivered_at: string | null
  cancellation_reason: string | null
  reassigned_from: string | null
  created_at: string
}

export interface SafetyCheck {
  id: string
  donation_id: string
  checked_by: string
  preparation_time_confirmed: boolean
  storage_confirmed: boolean
  packaging_confirmed: boolean
  contamination_check_passed: boolean
  notes: string | null
  review_status: 'pending' | 'approved' | 'flagged'
  created_at: string
}

export interface DeliveryConfirmation {
  id: string
  assignment_id: string
  confirmation_code_hash: string
  verified_at: string | null
  verified_by: string | null
  delivered_quantity: number
  recipient_organization: string | null
  notes: string | null
  created_at: string
}

export interface RescueEvent {
  id: string
  donation_id: string | null
  match_id: string | null
  assignment_id: string | null
  actor_id: string | null
  event_type: string
  description: string
  metadata: Record<string, unknown> | null
  created_at: string
}
