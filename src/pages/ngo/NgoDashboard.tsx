import { useState, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { LoadingState } from '@/components/common/LoadingState'
import { EmptyState } from '@/components/common/EmptyState'
import { Modal } from '@/components/common/Modal'
import { RescueFlow2D } from '@/components/common/RescueFlow2D'
import { DashboardBanner2D } from '@/components/common/DashboardBanner2D'
import { Home, Heart, Package, TrendingUp, Clock, AlertCircle, XCircle, CheckCircle } from 'lucide-react'
import {
  getNgoProfile,
  createNgoDemand,
  closeNgoDemand,
  getNgoDemands,
  getNgoAcceptedMatches,
  getNgoOfferedMatches,
  getNgoMatchHistory,
  acceptMatch,
  rejectMatch,
  claimDonation,
} from '@/services/ngo.service'
import { getAvailableDonations, getDonationAllocationSummary } from '@/services/donation.service'
import { Donation, NgoDemand } from '@/types/database.types'
import { formatDateTime } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const NAV_ITEMS = [
  { label: 'Overview', href: '/ngo/dashboard', icon: Home },
  { label: 'Available Donations', href: '/ngo/donations', icon: Package },
  { label: 'My Demands', href: '/ngo/demands', icon: Heart },
  { label: 'Accepted Donations', href: '/ngo/accepted', icon: TrendingUp },
  { label: 'History', href: '/ngo/history', icon: Clock },
]

const FOOD_CATEGORIES = [
  { value: 'cooked_meals', label: 'Cooked Meals' },
  { value: 'bread', label: 'Bread & Bakery' },
  { value: 'rice', label: 'Rice & Grains' },
  { value: 'vegetables', label: 'Vegetables' },
  { value: 'fruit', label: 'Fruit' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'desserts', label: 'Desserts' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'other', label: 'Other' },
]

export function NgoDashboard() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [ngoProfile, setNgoProfile] = useState<any>(null)
  const [demands, setDemands] = useState<NgoDemand[]>([])
  const [availableDonations, setAvailableDonations] = useState<Donation[]>([])
  const [offeredMatches, setOfferedMatches] = useState<any[]>([])
  const [acceptedMatches, setAcceptedMatches] = useState<any[]>([])
  const [historyMatches, setHistoryMatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)
  const [showDemandModal, setShowDemandModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showClaimModal, setShowClaimModal] = useState(false)
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null)
  const [claimMaxQty, setClaimMaxQty] = useState(0)
  const [claimQty, setClaimQty] = useState(0)
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [demandForm, setDemandForm] = useState({
    food_category: 'cooked_meals',
    requested_quantity: 100,
    required_by: '',
  })
  const [actionLoading, setActionLoading] = useState(false)

  const path = location.pathname
  const activeTab = path.startsWith('/ngo/donations')
    ? 'donations'
    : path.startsWith('/ngo/demands')
    ? 'demands'
    : path.startsWith('/ngo/accepted')
    ? 'accepted'
    : path.startsWith('/ngo/history')
    ? 'history'
    : 'overview'

  const loadData = useCallback(async () => {
    if (!profile) return
    try {
      setLoading(true)
      const ngo = await getNgoProfile(profile.id)
      if (!ngo) return
      setNgoProfile(ngo)

      const [d, av, om, am, hm] = await Promise.all([
        getNgoDemands(ngo.id),
        getAvailableDonations(),
        getNgoOfferedMatches(ngo.id),
        getNgoAcceptedMatches(ngo.id),
        getNgoMatchHistory(ngo.id),
      ])
      setDemands(d)
      setAvailableDonations(av)
      setOfferedMatches(om)
      setAcceptedMatches(am)
      setHistoryMatches(hm)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCreateDemand = async () => {
    if (!ngoProfile) {
      setActionError('NGO profile not found. Please complete your organization profile first.')
      return
    }
    if (demandForm.requested_quantity <= 0) {
      setActionError('Requested quantity must be greater than 0.')
      return
    }
    setActionLoading(true)
    setActionError(null)
    try {
      await createNgoDemand(ngoProfile.id, demandForm)
      await loadData()
      setShowDemandModal(false)
      setDemandForm({ food_category: 'cooked_meals', requested_quantity: 100, required_by: '' })
    } catch (err: any) {
      setActionError(err.message || 'Failed to create demand')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCloseDemand = async (demandId: string) => {
    setActionLoading(true)
    setActionError(null)
    try {
      await closeNgoDemand(demandId)
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to close demand')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAcceptMatch = async (matchId: string) => {
    if (!profile) return
    setActionLoading(true)
    setActionError(null)
    try {
      const result = await acceptMatch(matchId, profile.id)
      if (!result.success) throw new Error(result.error)
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to accept match')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRejectMatch = async () => {
    if (!profile || !selectedMatchId || !rejectReason.trim()) return
    setActionLoading(true)
    setActionError(null)
    try {
      await rejectMatch(selectedMatchId, rejectReason, profile.id)
      await loadData()
      setShowRejectModal(false)
      setRejectReason('')
    } catch (err: any) {
      setActionError(err.message || 'Failed to reject match')
    } finally {
      setActionLoading(false)
    }
  }

  const openClaimModal = async (donation: Donation) => {
    setActionError(null)
    setSelectedDonation(donation)
    try {
      const summary = await getDonationAllocationSummary(donation.id)
      const remaining = summary?.remaining_quantity ?? donation.quantity
      setClaimMaxQty(remaining)
      setClaimQty(remaining)
      setShowClaimModal(true)
    } catch {
      setClaimMaxQty(donation.quantity)
      setClaimQty(donation.quantity)
      setShowClaimModal(true)
    }
  }

  const handleClaimDonation = async () => {
    if (!ngoProfile || !profile || !selectedDonation || claimQty <= 0) return
    setActionLoading(true)
    setActionError(null)
    try {
      await claimDonation(selectedDonation.id, ngoProfile.id, claimQty, profile.id)
      setShowClaimModal(false)
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to claim donation')
    } finally {
      setActionLoading(false)
    }
  }

  const activeDemandTotal = demands
    .filter((d) => d.demand_status === 'active')
    .reduce((sum, d) => sum + d.remaining_quantity, 0)

  const activeAccepted = acceptedMatches.filter((m) => ['accepted', 'collected'].includes(m.status))

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="NGO Organization">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 2D Animated Banner */}
        <DashboardBanner2D
          role="ngo"
          title={ngoProfile?.organization_name || 'NGO Dashboard'}
          subtitle={
            ngoProfile?.verification_status === 'pending'
              ? 'Pending Admin verification — you can still publish demands & browse food.'
              : 'Publish food demands, accept offers, and track incoming deliveries.'
          }
          badge={
            <>
              <StatusBadge status={ngoProfile?.verification_status || 'pending'} />
              {ngoProfile?.city && (
                <span className="text-xs bg-white/15 px-2.5 py-0.5 rounded-full">{ngoProfile.city}</span>
              )}
            </>
          }
          action={
            <Button
              variant="secondary"
              className="bg-white text-forest hover:bg-mint"
              onClick={() => setShowDemandModal(true)}
            >
              <Heart className="w-4 h-4" />
              Publish Demand
            </Button>
          }
        />

        {actionError && (
          <div className="p-4 bg-coral/10 border border-coral/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" />
            <p className="text-sm text-coral">{actionError}</p>
          </div>
        )}

        {loading ? (
          <LoadingState message="Loading NGO dashboard..." />
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Active Demand" value={`${activeDemandTotal}`} icon={Heart} iconColor="text-fresh" delayClass="stagger-1" />
                  <StatCard title="Available" value={availableDonations.length} icon={Package} iconColor="text-amber" iconBgColor="bg-amber/10" delayClass="stagger-2" />
                  <StatCard title="Offers" value={offeredMatches.length} icon={Clock} iconColor="text-blue-500" iconBgColor="bg-blue-50" delayClass="stagger-3" />
                  <StatCard title="Accepted" value={acceptedMatches.length} icon={TrendingUp} iconColor="text-green-600" iconBgColor="bg-green-50" delayClass="stagger-4" />
                </div>

                {/* Visual Charts Row */}
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="card-2d animate-fade-in">
                    <h2 className="text-base font-heading font-semibold text-darktext mb-3">Demand by Category</h2>
                    {demands.filter((d) => d.demand_status === 'active').length === 0 ? (
                      <div className="h-44 flex items-center justify-center text-xs text-gray-400">No active demands yet</div>
                    ) : (
                      <ResponsiveContainer width="100%" height={180}>
                        <BarChart
                          data={demands
                            .filter((d) => d.demand_status === 'active')
                            .map((d) => ({
                              name: d.food_category.replace('_', ' '),
                              remaining: d.remaining_quantity,
                            }))}
                        >
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="remaining" fill="#2E8B68" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="card-2d animate-fade-in stagger-2">
                    <h2 className="text-base font-heading font-semibold text-darktext mb-3">Match Activity</h2>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Available', value: availableDonations.length || 0 },
                            { name: 'Pending Offers', value: offeredMatches.length || 0 },
                            { name: 'Accepted', value: acceptedMatches.length || 0 },
                          ].filter((x) => x.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={68}
                          paddingAngle={4}
                        >
                          <Cell fill="#E9A23B" />
                          <Cell fill="#3B82F6" />
                          <Cell fill="#2E8B68" />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Pending Offers */}
                {offeredMatches.length > 0 && (
                  <div className="card">
                    <h2 className="text-xl font-heading font-semibold text-darktext mb-4">
                      Pending Donation Offers
                      <span className="ml-2 text-sm bg-amber/20 text-amber px-2 py-0.5 rounded-full">{offeredMatches.length}</span>
                    </h2>
                    <div className="space-y-3">
                      {offeredMatches.map((match: any) => (
                        <div key={match.id} className="p-4 border border-gray-100 rounded-lg">
                          <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                            <div className="flex-1">
                              <h3 className="font-medium text-darktext">{match.donations?.food_name}</h3>
                              <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-600">
                                <span className="bg-mint/50 px-2 py-0.5 rounded">
                                  {match.allocated_quantity} {match.donations?.unit}
                                </span>
                                <span>Pickup by: {formatDateTime(match.donations?.pickup_deadline)}</span>
                              </div>
                              <p className="text-xs text-gray-500 mt-1">{match.donations?.pickup_address}</p>
                              {match.donations?.storage_conditions && (
                                <p className="text-xs text-gray-500 mt-1">Storage: {match.donations.storage_conditions}</p>
                              )}
                            </div>
                            <div className="flex gap-2 w-full sm:w-auto">
                              <Button
                                variant="primary"
                                size="sm"
                                isLoading={actionLoading}
                                onClick={() => handleAcceptMatch(match.id)}
                                className="flex-1 sm:flex-none"
                              >
                                Accept
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => { setSelectedMatchId(match.id); setShowRejectModal(true) }}
                                className="flex-1 sm:flex-none"
                              >
                                Reject
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Available Donations Preview */}
                <div className="card">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-heading font-semibold text-darktext">Available Donations Nearby</h2>
                    <button
                      onClick={() => navigate('/ngo/donations')}
                      className="text-fresh hover:text-fresh-dark text-sm font-medium"
                    >
                      View All →
                    </button>
                  </div>
                  {availableDonations.length === 0 ? (
                    <EmptyState icon={Package} title="No donations available" description="Check back soon for new donation listings" />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-100">
                            <th className="text-left py-3 px-2 text-gray-500 font-medium">Food Item</th>
                            <th className="text-left py-3 px-2 text-gray-500 font-medium">Quantity</th>
                            <th className="text-left py-3 px-2 text-gray-500 font-medium hidden sm:table-cell">Deadline</th>
                            <th className="text-left py-3 px-2 text-gray-500 font-medium">Status</th>
                            <th className="text-right py-3 px-2 text-gray-500 font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {availableDonations.slice(0, 6).map((donation) => (
                            <tr key={donation.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                              <td className="py-3 px-2">
                                <div className="font-medium text-darktext">{donation.food_name}</div>
                                <div className="text-xs text-gray-500 capitalize">{donation.food_category.replace('_', ' ')}</div>
                              </td>
                              <td className="py-3 px-2">{donation.quantity} {donation.unit}</td>
                              <td className="py-3 px-2 hidden sm:table-cell text-gray-600">{formatDateTime(donation.pickup_deadline)}</td>
                              <td className="py-3 px-2"><StatusBadge status={donation.status} /></td>
                              <td className="py-3 px-2 text-right">
                                <Button size="sm" variant="primary" onClick={() => openClaimModal(donation)}>
                                  Claim
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Active Demands Preview */}
                <div className="card">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-heading font-semibold text-darktext">Active Demands</h2>
                    <Button variant="outline" size="sm" onClick={() => setShowDemandModal(true)}>
                      Add Demand
                    </Button>
                  </div>
                  {demands.filter((d) => d.demand_status === 'active').length === 0 ? (
                    <EmptyState
                      icon={Heart}
                      title="No active demands"
                      description="Publish your food requirements to receive matching donations"
                      action={{ label: 'Publish Demand', onClick: () => setShowDemandModal(true) }}
                    />
                  ) : (
                    <div className="space-y-2">
                      {demands.filter((d) => d.demand_status === 'active').map((demand) => (
                        <div key={demand.id} className="p-3 border border-gray-100 rounded-lg flex justify-between items-center gap-3">
                          <div>
                            <span className="font-medium text-darktext text-sm capitalize">{demand.food_category.replace('_', ' ')}</span>
                            <div className="text-xs text-gray-500 mt-0.5">
                              Remaining: {demand.remaining_quantity} / {demand.requested_quantity}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-fresh rounded-full"
                                style={{ width: `${((demand.requested_quantity - demand.remaining_quantity) / demand.requested_quantity) * 100}%` }}
                              />
                            </div>
                            <button
                              onClick={() => handleCloseDemand(demand.id)}
                              className="text-gray-400 hover:text-coral transition"
                              title="Close demand"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'donations' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Available Donations</h2>
                {availableDonations.length === 0 ? (
                  <EmptyState icon={Package} title="No donations available" description="Check back soon for new donation listings" />
                ) : (
                  <div className="space-y-3">
                    {availableDonations.map((donation) => (
                      <div key={donation.id} className="p-4 border border-gray-100 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-darktext">{donation.food_name}</h3>
                            <StatusBadge status={donation.status} />
                          </div>
                          <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-600">
                            <span className="bg-mint/50 px-2 py-0.5 rounded font-medium">{donation.quantity} {donation.unit}</span>
                            <span className="capitalize">{donation.food_category.replace('_', ' ')}</span>
                            <span>{donation.city}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{donation.pickup_address}</p>
                          <p className="text-xs text-gray-400 mt-1">Deadline: {formatDateTime(donation.pickup_deadline)}</p>
                        </div>
                        <Button variant="primary" size="sm" onClick={() => openClaimModal(donation)}>
                          Claim Donation
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'demands' && (
              <div className="card">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-heading font-semibold text-darktext">My Demands</h2>
                  <Button variant="primary" size="sm" onClick={() => setShowDemandModal(true)}>
                    Publish Demand
                  </Button>
                </div>
                {demands.length === 0 ? (
                  <EmptyState
                    icon={Heart}
                    title="No demands published"
                    description="Publish your food requirements to receive matching donations"
                    action={{ label: 'Publish Demand', onClick: () => setShowDemandModal(true) }}
                  />
                ) : (
                  <div className="space-y-3">
                    {demands.map((demand) => (
                      <div key={demand.id} className="p-4 border border-gray-100 rounded-lg flex justify-between items-center gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-darktext capitalize">{demand.food_category.replace('_', ' ')}</span>
                            <StatusBadge status={demand.demand_status} />
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            Remaining: {demand.remaining_quantity} / {demand.requested_quantity}
                          </p>
                          {demand.required_by && (
                            <p className="text-xs text-gray-400 mt-1">Required by: {formatDateTime(demand.required_by)}</p>
                          )}
                        </div>
                        {demand.demand_status === 'active' && (
                          <Button variant="outline" size="sm" isLoading={actionLoading} onClick={() => handleCloseDemand(demand.id)}>
                            Close
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'accepted' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Accepted Donations</h2>
                {activeAccepted.length === 0 ? (
                  <EmptyState
                    icon={TrendingUp}
                    title="No active accepted donations"
                    description="Accepted donations awaiting pickup or in delivery will appear here"
                    action={{ label: 'Browse Donations', onClick: () => navigate('/ngo/donations') }}
                  />
                ) : (
                  <div className="space-y-3">
                    {activeAccepted.map((match: any) => {
                      const activeAssignment = (match.assignments || []).find((a: any) => !['cancelled', 'rejected', 'failed'].includes(a.pickup_status))
                      return (
                        <div key={match.id} className="p-4 border border-gray-100 rounded-lg space-y-3">
                          <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-darktext">{match.donations?.food_name}</h3>
                                <StatusBadge status={match.status} />
                              </div>
                              <p className="text-sm text-gray-600 mt-1">
                                Allocated: <strong>{match.allocated_quantity} {match.donations?.unit}</strong>
                              </p>
                              <p className="text-xs text-gray-500 mt-1">Pickup: {match.donations?.pickup_address}</p>
                              <p className="text-xs text-gray-400 mt-1">Deadline: {formatDateTime(match.donations?.pickup_deadline)}</p>
                              {activeAssignment && (
                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                  <span className="text-xs text-gray-600 font-medium">
                                    {activeAssignment.volunteer_name
                                      ? `Volunteer: ${activeAssignment.volunteer_name}`
                                      : activeAssignment.volunteer_id
                                      ? 'Volunteer Assigned'
                                      : 'Awaiting Volunteer'}
                                  </span>
                                  <StatusBadge status={activeAssignment.pickup_status} />
                                  <StatusBadge status={activeAssignment.delivery_status} />
                                  {activeAssignment.handover_code && activeAssignment.delivery_status !== 'delivered' && (
                                    <span className="text-xs font-mono bg-mint/40 text-forest px-2 py-0.5 rounded">
                                      Code: <strong>{activeAssignment.handover_code}</strong>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <RescueFlow2D
                            donationStatus={match.donations?.status}
                            pickupStatus={activeAssignment?.pickup_status}
                            deliveryStatus={activeAssignment?.delivery_status}
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Distribution History</h2>
                {historyMatches.length === 0 ? (
                  <EmptyState icon={CheckCircle} title="No history yet" description="Completed, rejected, and cancelled matches will appear here" />
                ) : (
                  <div className="space-y-3">
                    {historyMatches.map((match: any) => (
                      <div key={match.id} className="p-4 border border-gray-100 rounded-lg flex justify-between items-start gap-3">
                        <div>
                          <h3 className="font-medium text-darktext">{match.donations?.food_name}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            Quantity: {match.allocated_quantity} {match.donations?.unit}
                          </p>
                          {match.rejection_reason && (
                            <p className="text-xs text-coral mt-1">Reason: {match.rejection_reason}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-1">{formatDateTime(match.created_at)}</p>
                        </div>
                        <StatusBadge status={match.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Demand Modal */}
      <Modal isOpen={showDemandModal} onClose={() => setShowDemandModal(false)} title="Publish Food Demand">
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 bg-coral/10 border border-coral/20 rounded-lg text-xs text-coral">
              {actionError}
            </div>
          )}
          <div>
            <label className="label">Food Category</label>
            <select
              className="input"
              value={demandForm.food_category}
              onChange={(e) => setDemandForm({ ...demandForm, food_category: e.target.value })}
            >
              {FOOD_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Requested Quantity</label>
            <input
              type="number"
              className="input"
              min="1"
              value={demandForm.requested_quantity}
              onChange={(e) => setDemandForm({ ...demandForm, requested_quantity: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="label">Required By (Optional)</label>
            <input
              type="datetime-local"
              className="input"
              value={demandForm.required_by}
              onChange={(e) => setDemandForm({ ...demandForm, required_by: e.target.value })}
            />
          </div>
          <div className="flex gap-3 mt-6">
            <Button variant="outline" className="flex-1" onClick={() => setShowDemandModal(false)}>Cancel</Button>
            <Button variant="primary" className="flex-1" isLoading={actionLoading} onClick={handleCreateDemand}>Publish Demand</Button>
          </div>
        </div>
      </Modal>

      {/* Claim Donation Modal */}
      <Modal isOpen={showClaimModal} onClose={() => setShowClaimModal(false)} title="Claim Donation">
        {selectedDonation && (
          <div className="space-y-4">
            <div className="p-4 bg-mint/30 rounded-lg">
              <p className="font-semibold text-darktext">{selectedDonation.food_name}</p>
              <p className="text-xs text-gray-500 mt-1">{selectedDonation.pickup_address}</p>
            </div>
            <div>
              <label className="label">Quantity to claim ({selectedDonation.unit})</label>
              <input
                type="number"
                className="input"
                min="1"
                max={claimMaxQty}
                value={claimQty}
                onChange={(e) => setClaimQty(parseInt(e.target.value) || 0)}
              />
              <p className="text-xs text-gray-400 mt-1">Available: {claimMaxQty} {selectedDonation.unit}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowClaimModal(false)}>Cancel</Button>
              <Button
                variant="primary"
                className="flex-1"
                isLoading={actionLoading}
                disabled={claimQty <= 0 || claimQty > claimMaxQty}
                onClick={handleClaimDonation}
              >
                Confirm Claim
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={showRejectModal} onClose={() => setShowRejectModal(false)} title="Reject Donation Offer">
        <div className="space-y-4">
          <div className="p-3 bg-amber/10 rounded-lg flex gap-2">
            <AlertCircle className="w-5 h-5 text-amber flex-shrink-0" />
            <p className="text-sm text-darktext">Please provide a reason for rejecting this offer. This helps donors understand your decision.</p>
          </div>
          <div>
            <label className="label">Reason for Rejection</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="e.g., Already have sufficient supply, cannot receive at this time..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setShowRejectModal(false)}>Cancel</Button>
            <Button variant="danger" className="flex-1" isLoading={actionLoading} disabled={!rejectReason.trim()} onClick={handleRejectMatch}>Confirm Rejection</Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  )
}
