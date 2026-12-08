import { supabase } from '@/lib/supabase'
import { Donation, DonationStatus } from '@/types/database.types'

export interface CreateDonationInput {
  food_name: string
  description?: string
  food_category: string
  quantity: number
  unit: string
  preparation_time?: string
  pickup_deadline: string
  storage_conditions?: string
  packaging_status?: string
  pickup_address: string
  city: string
  latitude?: number
  longitude?: number
  image_url?: string
}

// Valid transitions from each status
const VALID_TRANSITIONS: Partial<Record<DonationStatus, DonationStatus[]>> = {
  draft: ['available', 'cancelled'],
  available: ['partially_allocated', 'fully_allocated', 'cancelled', 'expired'],
  partially_allocated: ['fully_allocated', 'in_rescue', 'available', 'expired'],
  fully_allocated: ['in_rescue', 'cancelled'],
  in_rescue: ['completed', 'partially_allocated'],
  completed: [],
  cancelled: [],
  expired: [],
}

export function canTransition(from: DonationStatus, to: DonationStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export async function getDonorProfile(userId: string) {
  const { data, error } = await supabase
    .from('donor_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function createDonation(donorProfileId: string, input: CreateDonationInput): Promise<Donation> {
  const { data, error } = await supabase
    .from('donations')
    .insert({
      donor_id: donorProfileId,
      ...input,
      status: 'available',
    })
    .select()
    .single()

  if (error) throw error

  // Log event
  await supabase.from('rescue_events').insert({
    donation_id: data.id,
    event_type: 'donation_created',
    description: `New donation created: ${input.food_name} - ${input.quantity} ${input.unit}`,
    metadata: { quantity: input.quantity, category: input.food_category },
  })

  return data
}

export async function getDonorDonations(donorProfileId: string): Promise<Donation[]> {
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .eq('donor_id', donorProfileId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getDonationById(id: string): Promise<Donation> {
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export async function getAvailableDonations(): Promise<Donation[]> {
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .in('status', ['available', 'partially_allocated'])
    .gt('pickup_deadline', new Date().toISOString())
    .order('pickup_deadline', { ascending: true })

  if (error) throw error
  return data || []
}

export async function getAllDonations(): Promise<Donation[]> {
  const { data, error } = await supabase
    .from('donations')
    .select(`
      *,
      donor_profiles(organization_name, donor_type)
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function updateDonationStatus(
  donationId: string,
  newStatus: DonationStatus,
  actorId?: string
): Promise<void> {
  const { data: donation, error: fetchError } = await supabase
    .from('donations')
    .select('status')
    .eq('id', donationId)
    .single()

  if (fetchError) throw fetchError

  if (!canTransition(donation.status as DonationStatus, newStatus)) {
    throw new Error(`Cannot transition donation from ${donation.status} to ${newStatus}`)
  }

  const { error } = await supabase
    .from('donations')
    .update({ status: newStatus })
    .eq('id', donationId)

  if (error) throw error

  // Log event
  await supabase.from('rescue_events').insert({
    donation_id: donationId,
    actor_id: actorId || null,
    event_type: 'status_changed',
    description: `Donation status changed to ${newStatus}`,
    metadata: { from: donation.status, to: newStatus },
  })
}

export async function getDonationAllocationSummary(donationId: string) {
  const { data, error } = await supabase.rpc('get_donation_allocation', {
    p_donation_id: donationId,
  })
  if (error) throw error
  return data
}

export async function getDonationDetailBundle(donationId: string) {
  const { data, error } = await supabase.rpc('get_donation_detail_bundle', {
    p_donation_id: donationId,
  })
  if (error) throw error
  if (!data?.success) {
    throw new Error(data?.error || 'Failed to load donation details')
  }
  return {
    donation: data.donation as Donation,
    matches: (data.matches || []) as any[],
    events: (data.events || []) as any[],
  }
}

export async function getDonationMatches(donationId: string) {
  const { data, error } = await supabase
    .from('matches')
    .select(`
      *,
      ngo_profiles(organization_name, city),
      assignments(id, volunteer_id, pickup_status, delivery_status, pickup_at, delivered_at)
    `)
    .eq('donation_id', donationId)
    .order('matching_score', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getDonationEvents(donationId: string) {
  const { data, error } = await supabase
    .from('rescue_events')
    .select(`
      *,
      profiles(full_name, role)
    `)
    .eq('donation_id', donationId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function checkAndExpireDonations(): Promise<void> {
  const { error } = await supabase
    .from('donations')
    .update({ status: 'expired' })
    .in('status', ['available', 'partially_allocated'])
    .lt('pickup_deadline', new Date().toISOString())

  if (error) throw error
}
