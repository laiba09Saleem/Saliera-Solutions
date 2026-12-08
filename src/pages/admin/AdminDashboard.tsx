import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { LoadingState } from '@/components/common/LoadingState'
import { EmptyState } from '@/components/common/EmptyState'
import { Modal } from '@/components/common/Modal'
import { DashboardBanner2D } from '@/components/common/DashboardBanner2D'
import { Home, Users, Heart, Package, Truck, TrendingUp, AlertTriangle, CheckCircle, XCircle, RefreshCw, AlertCircle, ShieldCheck } from 'lucide-react'
import { getAllDonations } from '@/services/donation.service'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatDateTime } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const NAV_ITEMS = [
  { label: 'Overview', href: '/admin/dashboard', icon: Home },
  { label: 'Donors', href: '/admin/donors', icon: Users },
  { label: 'NGOs', href: '/admin/ngos', icon: Heart },
  { label: 'Donations', href: '/admin/donations', icon: Package },
  { label: 'Assignments', href: '/admin/assignments', icon: Truck },
  { label: 'Failed Rescues', href: '/admin/failed', icon: AlertTriangle },
  { label: 'Safety Checks', href: '/admin/safety', icon: ShieldCheck },
  { label: 'Impact', href: '/admin/impact', icon: TrendingUp },
]

export function AdminDashboard() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [donors, setDonors] = useState<any[]>([])
  const [ngos, setNgos] = useState<any[]>([])
  const [donations, setDonations] = useState<any[]>([])
  const [assignments, setAssignments] = useState<any[]>([])
  const [volunteers, setVolunteers] = useState<any[]>([])
  const [safetyChecks, setSafetyChecks] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [showReassignModal, setShowReassignModal] = useState(false)
  const [selectedFailedAssignment, setSelectedFailedAssignment] = useState<any>(null)
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string>('')

  const path = location.pathname
  const activeTab = path.startsWith('/admin/donors')
    ? 'donors'
    : path.startsWith('/admin/ngos')
    ? 'ngos'
    : path.startsWith('/admin/donations')
    ? 'donations'
    : path.startsWith('/admin/assignments')
    ? 'assignments'
    : path.startsWith('/admin/failed')
    ? 'failed'
    : path.startsWith('/admin/safety')
    ? 'safety'
    : path.startsWith('/admin/impact')
    ? 'impact'
    : 'overview'

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [donorsRes, ngosRes, donationsData, assignmentsRes, volunteersRes, safetyRes, eventsRes] = await Promise.all([
        supabase.from('donor_profiles').select('*, profiles(full_name, email, phone)').order('created_at', { ascending: false }),
        supabase.from('ngo_profiles').select('*, profiles(full_name, email, phone)').order('created_at', { ascending: false }),
        getAllDonations(),
        supabase.from('assignments').select(`
          *,
          donations(food_name, quantity, unit, city, pickup_address),
          matches(allocated_quantity, ngo_profiles(organization_name)),
          volunteer_profiles(id, profiles(full_name))
        `).order('assigned_at', { ascending: false }),
        supabase.from('volunteer_profiles').select('*, profiles(full_name, email)'),
        supabase.from('safety_checks').select('*, donations(food_name), profiles:checked_by(full_name)').order('created_at', { ascending: false }),
        supabase.from('rescue_events').select('*, profiles(full_name, role)').order('created_at', { ascending: false }).limit(20),
      ])

      if (donorsRes.error) throw donorsRes.error
      if (ngosRes.error) throw ngosRes.error
      if (assignmentsRes.error) throw assignmentsRes.error

      setDonors(donorsRes.data || [])
      setNgos(ngosRes.data || [])
      setDonations(donationsData || [])
      setAssignments(assignmentsRes.data || [])
      setVolunteers(volunteersRes.data || [])
      setSafetyChecks(safetyRes.data || [])
      setEvents(eventsRes.data || [])
    } catch (err: any) {
      console.error(err)
      setActionError(err.message || 'Failed to load admin data. Make sure database migrations are applied.')
    } finally {
      setLoading(false)
    }
  }

  const handleNgoVerification = async (ngoId: string, status: 'verified' | 'rejected') => {
    setActionLoading(true)
    setActionError(null)
    try {
      const { error } = await supabase
        .from('ngo_profiles')
        .update({ verification_status: status })
        .eq('id', ngoId)
      if (error) throw error
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to update NGO status')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDonorVerification = async (donorId: string, status: 'verified' | 'rejected') => {
    setActionLoading(true)
    setActionError(null)
    try {
      const { error } = await supabase
        .from('donor_profiles')
        .update({ verification_status: status })
        .eq('id', donorId)
      if (error) throw error
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to update donor status')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReassign = async () => {
    if (!selectedFailedAssignment) return
    setActionLoading(true)
    setActionError(null)
    try {
      const { data: newAssign, error } = await supabase
        .from('assignments')
        .insert({
          match_id: selectedFailedAssignment.match_id,
          donation_id: selectedFailedAssignment.donation_id,
          volunteer_id: selectedVolunteerId || null,
          pickup_status: 'pending',
          delivery_status: 'pending',
          reassigned_from: selectedFailedAssignment.id,
        })
        .select()
        .single()

      if (error) throw error

      await supabase.from('rescue_events').insert({
        donation_id: selectedFailedAssignment.donation_id,
        match_id: selectedFailedAssignment.match_id,
        assignment_id: newAssign.id,
        actor_id: profile?.id || null,
        event_type: 'assignment_reassigned',
        description: selectedVolunteerId
          ? 'Admin reassigned failed pickup to a volunteer'
          : 'Admin reopened failed pickup as an open volunteer task',
      })

      setShowReassignModal(false)
      setSelectedVolunteerId('')
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to reassign pickup')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSafetyReview = async (checkId: string, status: 'approved' | 'flagged') => {
    setActionLoading(true)
    setActionError(null)
    try {
      const { error } = await supabase
        .from('safety_checks')
        .update({ review_status: status })
        .eq('id', checkId)
      if (error) throw error
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to update safety check')
    } finally {
      setActionLoading(false)
    }
  }

  const failedAssignments = assignments.filter(
    (a) =>
      ['cancelled', 'failed', 'rejected'].includes(a.pickup_status) &&
      !assignments.some((other) => other.reassigned_from === a.id)
  )
  const stats = {
    totalDonors: donors.length,
    verifiedNgos: ngos.filter((n) => n.verification_status === 'verified').length,
    totalDonations: donations.length,
    activeRescues: donations.filter((d) => ['available', 'partially_allocated', 'fully_allocated', 'in_rescue'].includes(d.status)).length,
    completedRescues: donations.filter((d) => d.status === 'completed').length,
    failedPickups: failedAssignments.length,
    totalMealsRescued: donations.filter((d) => d.status === 'completed').reduce((sum, d) => sum + d.quantity, 0),
  }

  const categoryChartData = Object.entries(
    donations.reduce((acc: Record<string, number>, d: any) => {
      acc[d.food_category] = (acc[d.food_category] || 0) + d.quantity
      return acc
    }, {})
  ).map(([name, value]) => ({ name: name.replace('_', ' '), value }))

  const COLORS = ['#2E8B68', '#143C36', '#E9A23B', '#D96B61', '#DCEFE6']

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="Administrator">
      <div className="max-w-7xl mx-auto space-y-6">
        <DashboardBanner2D
          role="admin"
          title="Admin Command Center"
          subtitle="Verify organizations, recover failed pickups, and monitor live rescue impact."
          badge={<span className="text-xs bg-white/15 px-2.5 py-0.5 rounded-full">System Active</span>}
        />

        {actionError && (
          <div className="p-4 bg-coral/10 border border-coral/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" />
            <p className="text-sm text-coral">{actionError}</p>
          </div>
        )}

        {loading ? (
          <LoadingState message="Loading admin dashboard..." />
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Total Donors" value={stats.totalDonors} icon={Users} iconColor="text-fresh" delayClass="stagger-1" />
                  <StatCard title="Verified NGOs" value={stats.verifiedNgos} icon={Heart} iconColor="text-forest" iconBgColor="bg-forest/10" delayClass="stagger-2" />
                  <StatCard title="Total Donations" value={stats.totalDonations} icon={Package} iconColor="text-amber" iconBgColor="bg-amber/10" delayClass="stagger-3" />
                  <StatCard title="Active Rescues" value={stats.activeRescues} icon={Truck} iconColor="text-blue-500" iconBgColor="bg-blue-50" delayClass="stagger-4" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard title="Completed" value={stats.completedRescues} icon={TrendingUp} iconColor="text-green-600" iconBgColor="bg-green-50" delayClass="stagger-1" />
                  <StatCard title="Failed Pickups" value={stats.failedPickups} icon={AlertTriangle} iconColor="text-coral" iconBgColor="bg-coral/10" delayClass="stagger-2" />
                  <StatCard title="Total Meals Rescued" value={stats.totalMealsRescued.toLocaleString()} icon={Heart} iconColor="text-fresh" delayClass="stagger-3" />
                </div>

                {/* Visual Analytics Row directly on Admin Overview */}
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="card-2d animate-fade-in">
                    <h2 className="text-base font-heading font-semibold text-darktext mb-3">Meals by Category</h2>
                    {categoryChartData.length === 0 ? (
                      <div className="h-44 flex items-center justify-center text-xs text-gray-400">No donation data yet</div>
                    ) : (
                      <ResponsiveContainer width="100%" height={185}>
                        <BarChart data={categoryChartData}>
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                            {categoryChartData.map((_, i) => (
                              <Cell key={i} fill={COLORS[i % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="card-2d animate-fade-in stagger-2">
                    <h2 className="text-base font-heading font-semibold text-darktext mb-3">Platform Rescue Status</h2>
                    <ResponsiveContainer width="100%" height={185}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Active', value: stats.activeRescues },
                            { name: 'Completed', value: stats.completedRescues },
                            { name: 'Failed', value: stats.failedPickups },
                          ].filter((x) => x.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={44}
                          outerRadius={70}
                          paddingAngle={4}
                        >
                          <Cell fill="#2E8B68" />
                          <Cell fill="#143C36" />
                          <Cell fill="#D96B61" />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-2d">
                  <h2 className="text-base font-heading font-semibold text-darktext mb-3">Quick Actions</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      onClick={() => navigate('/admin/ngos')}
                      className="p-3.5 bg-offwhite/70 rounded-xl border border-gray-100 hover:border-fresh/40 hover:-translate-y-0.5 transition-all text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-fresh/10"><Heart className="w-5 h-5 text-fresh" /></div>
                      <div>
                        <div className="font-semibold text-darktext text-sm">Verify NGOs</div>
                        <div className="text-xs text-gray-500">{ngos.filter((n) => n.verification_status === 'pending').length} pending</div>
                      </div>
                    </button>
                    <button
                      onClick={() => navigate('/admin/failed')}
                      className="p-3.5 bg-offwhite/70 rounded-xl border border-gray-100 hover:border-coral/40 hover:-translate-y-0.5 transition-all text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-coral/10"><AlertTriangle className="w-5 h-5 text-coral" /></div>
                      <div>
                        <div className="font-semibold text-darktext text-sm">Failed Rescues</div>
                        <div className="text-xs text-gray-500">{stats.failedPickups} to review</div>
                      </div>
                    </button>
                    <button
                      onClick={() => navigate('/admin/safety')}
                      className="p-3.5 bg-offwhite/70 rounded-xl border border-gray-100 hover:border-fresh/40 hover:-translate-y-0.5 transition-all text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-forest/10"><ShieldCheck className="w-5 h-5 text-forest" /></div>
                      <div>
                        <div className="font-semibold text-darktext text-sm">Safety Checks</div>
                        <div className="text-xs text-gray-500">{safetyChecks.filter((s) => s.review_status === 'pending').length} pending</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Pending NGO Verifications directly on Overview */}
                {ngos.filter((n) => n.verification_status === 'pending').length > 0 && (
                  <div className="card border-l-4 border-amber">
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="text-xl font-heading font-semibold text-darktext">
                        Pending NGO Verifications ({ngos.filter((n) => n.verification_status === 'pending').length})
                      </h2>
                      <button onClick={() => navigate('/admin/ngos')} className="text-fresh hover:text-fresh-dark text-sm font-medium">
                        Manage All →
                      </button>
                    </div>
                    <div className="space-y-3">
                      {ngos.filter((n) => n.verification_status === 'pending').map((n) => (
                        <div key={n.id} className="p-4 border border-gray-100 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                          <div>
                            <h3 className="font-semibold text-darktext">{n.organization_name}</h3>
                            <p className="text-sm text-gray-600">{n.profiles?.email} • {n.city}</p>
                            <p className="text-xs text-gray-400">Capacity: {n.receiving_capacity || 'N/A'}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="primary" isLoading={actionLoading} onClick={() => handleNgoVerification(n.id, 'verified')}>
                              <CheckCircle className="w-4 h-4" /> Verify
                            </Button>
                            <Button size="sm" variant="danger" isLoading={actionLoading} onClick={() => handleNgoVerification(n.id, 'rejected')}>
                              <XCircle className="w-4 h-4" /> Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="card-2d flex items-center justify-between py-3.5 px-4">
                    <span className="text-xs font-medium text-gray-600">Supabase Connection</span>
                    <StatusBadge status={actionError ? 'failed' : 'active'} />
                  </div>
                  <div className="card-2d flex items-center justify-between py-3.5 px-4">
                    <span className="text-xs font-medium text-gray-600">Authenticated Admin Session</span>
                    <StatusBadge status={profile ? 'verified' : 'pending'} />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'donors' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Registered Donors ({donors.length})</h2>
                {donors.length === 0 ? (
                  <EmptyState icon={Users} title="No donors registered" description="Registered donors will appear here" />
                ) : (
                  <div className="space-y-3">
                    {donors.map((d) => (
                      <div key={d.id} className="p-4 border border-gray-100 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-darktext">{d.organization_name || d.profiles?.full_name}</h3>
                            <StatusBadge status={d.verification_status} />
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{d.profiles?.email} • {d.city}</p>
                        </div>
                        <div className="flex gap-2">
                          {d.verification_status !== 'verified' && (
                            <Button size="sm" variant="primary" isLoading={actionLoading} onClick={() => handleDonorVerification(d.id, 'verified')}>
                              <CheckCircle className="w-4 h-4" /> Verify
                            </Button>
                          )}
                          {d.verification_status !== 'rejected' && (
                            <Button size="sm" variant="danger" isLoading={actionLoading} onClick={() => handleDonorVerification(d.id, 'rejected')}>
                              <XCircle className="w-4 h-4" /> Reject
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'ngos' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">NGO Organizations ({ngos.length})</h2>
                {ngos.length === 0 ? (
                  <EmptyState icon={Heart} title="No NGOs registered" description="Registered NGOs will appear here" />
                ) : (
                  <div className="space-y-3">
                    {ngos.map((n) => (
                      <div key={n.id} className="p-4 border border-gray-100 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-darktext">{n.organization_name}</h3>
                            <StatusBadge status={n.verification_status} />
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{n.profiles?.email} • {n.city}</p>
                          <p className="text-xs text-gray-400 mt-0.5">Capacity: {n.receiving_capacity || 'N/A'}</p>
                        </div>
                        <div className="flex gap-2">
                          {n.verification_status !== 'verified' && (
                            <Button size="sm" variant="primary" isLoading={actionLoading} onClick={() => handleNgoVerification(n.id, 'verified')}>
                              <CheckCircle className="w-4 h-4" /> Verify
                            </Button>
                          )}
                          {n.verification_status !== 'rejected' && (
                            <Button size="sm" variant="danger" isLoading={actionLoading} onClick={() => handleNgoVerification(n.id, 'rejected')}>
                              <XCircle className="w-4 h-4" /> Reject
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'donations' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">All Donations ({donations.length})</h2>
                {donations.length === 0 ? (
                  <EmptyState icon={Package} title="No donations" description="Food donations will appear here" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left py-3 px-2 text-gray-500 font-medium">Food Item</th>
                          <th className="text-left py-3 px-2 text-gray-500 font-medium">Donor</th>
                          <th className="text-left py-3 px-2 text-gray-500 font-medium">Quantity</th>
                          <th className="text-left py-3 px-2 text-gray-500 font-medium hidden sm:table-cell">City</th>
                          <th className="text-left py-3 px-2 text-gray-500 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {donations.map((d) => (
                          <tr key={d.id} className="border-b border-gray-50">
                            <td className="py-3 px-2 font-medium text-darktext">{d.food_name}</td>
                            <td className="py-3 px-2 text-gray-600">{d.donor_profiles?.organization_name || '—'}</td>
                            <td className="py-3 px-2">{d.quantity} {d.unit}</td>
                            <td className="py-3 px-2 hidden sm:table-cell text-gray-600">{d.city}</td>
                            <td className="py-3 px-2"><StatusBadge status={d.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'assignments' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">All Assignments ({assignments.length})</h2>
                {assignments.length === 0 ? (
                  <EmptyState icon={Truck} title="No assignments" description="Volunteer pickup assignments will appear here" />
                ) : (
                  <div className="space-y-3">
                    {assignments.map((a) => (
                      <div key={a.id} className="p-4 border border-gray-100 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                        <div>
                          <h3 className="font-semibold text-darktext">{a.donations?.food_name}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            Volunteer: {a.volunteer_profiles?.profiles?.full_name || 'Unassigned'} → {a.matches?.ngo_profiles?.organization_name}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">{formatDateTime(a.assigned_at)}</p>
                        </div>
                        <div className="flex gap-2">
                          <StatusBadge status={a.pickup_status} />
                          <StatusBadge status={a.delivery_status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'failed' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Failed & Cancelled Pickups ({failedAssignments.length})</h2>
                {failedAssignments.length === 0 ? (
                  <EmptyState icon={CheckCircle} title="No failed pickups" description="All rescue assignments are running smoothly" />
                ) : (
                  <div className="space-y-3">
                    {failedAssignments.map((a) => (
                      <div key={a.id} className="p-4 border border-coral/20 bg-coral/5 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-darktext">{a.donations?.food_name}</h3>
                            <StatusBadge status={a.pickup_status} />
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            NGO: {a.matches?.ngo_profiles?.organization_name} • {a.matches?.allocated_quantity} {a.donations?.unit}
                          </p>
                          {a.cancellation_reason && (
                            <p className="text-xs text-coral mt-1">Reason: {a.cancellation_reason}</p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setSelectedFailedAssignment(a)
                            setShowReassignModal(true)
                          }}
                        >
                          <RefreshCw className="w-4 h-4" />
                          Reassign
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'safety' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Food Safety Checks ({safetyChecks.length})</h2>
                {safetyChecks.length === 0 ? (
                  <EmptyState icon={ShieldCheck} title="No safety checks yet" description="Safety checklists submitted by volunteers at pickup will appear here" />
                ) : (
                  <div className="space-y-3">
                    {safetyChecks.map((sc) => (
                      <div key={sc.id} className="p-4 border border-gray-100 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-darktext">{sc.donations?.food_name || 'Donation'}</h3>
                            <StatusBadge status={sc.review_status} />
                          </div>
                          <p className="text-xs text-gray-500">Checked by: {sc.profiles?.full_name || 'Volunteer'} • {formatDateTime(sc.created_at)}</p>
                          <div className="flex flex-wrap gap-2 text-xs pt-1">
                            <span className={`px-2 py-0.5 rounded ${sc.preparation_time_confirmed ? 'bg-green-50 text-green-700' : 'bg-coral/10 text-coral'}`}>
                              Prep Time: {sc.preparation_time_confirmed ? 'OK' : 'Failed'}
                            </span>
                            <span className={`px-2 py-0.5 rounded ${sc.storage_confirmed ? 'bg-green-50 text-green-700' : 'bg-coral/10 text-coral'}`}>
                              Storage: {sc.storage_confirmed ? 'OK' : 'Failed'}
                            </span>
                            <span className={`px-2 py-0.5 rounded ${sc.packaging_confirmed ? 'bg-green-50 text-green-700' : 'bg-coral/10 text-coral'}`}>
                              Packaging: {sc.packaging_confirmed ? 'OK' : 'Failed'}
                            </span>
                            <span className={`px-2 py-0.5 rounded ${sc.contamination_check_passed ? 'bg-green-50 text-green-700' : 'bg-coral/10 text-coral'}`}>
                              Contamination: {sc.contamination_check_passed ? 'Passed' : 'Failed'}
                            </span>
                          </div>
                          {sc.notes && <p className="text-xs text-gray-600 mt-1">Notes: {sc.notes}</p>}
                        </div>
                        <div className="flex gap-2">
                          {sc.review_status !== 'approved' && (
                            <Button size="sm" variant="primary" isLoading={actionLoading} onClick={() => handleSafetyReview(sc.id, 'approved')}>
                              <CheckCircle className="w-4 h-4" /> Approve
                            </Button>
                          )}
                          {sc.review_status !== 'flagged' && (
                            <Button size="sm" variant="danger" isLoading={actionLoading} onClick={() => handleSafetyReview(sc.id, 'flagged')}>
                              <AlertTriangle className="w-4 h-4" /> Flag
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'impact' && (
              <div className="space-y-6">
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="card">
                    <h2 className="text-lg font-heading font-semibold text-darktext mb-4">Meals by Category</h2>
                    {categoryChartData.length === 0 ? (
                      <p className="text-gray-500 text-sm">No data yet</p>
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={categoryChartData}>
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                            {categoryChartData.map((_, i) => (
                              <Cell key={i} fill={COLORS[i % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="card">
                    <h2 className="text-lg font-heading font-semibold text-darktext mb-4">Recent Rescue Events</h2>
                    {events.length === 0 ? (
                      <p className="text-gray-500 text-sm">No events yet</p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {events.map((ev) => (
                          <div key={ev.id} className="p-2.5 border border-gray-100 rounded-lg text-sm">
                            <div className="flex justify-between">
                              <span className="font-medium capitalize">{ev.event_type.replace(/_/g, ' ')}</span>
                              <span className="text-xs text-gray-400">{formatDateTime(ev.created_at)}</span>
                            </div>
                            <p className="text-xs text-gray-600 mt-0.5">{ev.description}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Reassign Failed Pickup Modal */}
      <Modal isOpen={showReassignModal} onClose={() => setShowReassignModal(false)} title="Reassign Failed Pickup">
        {selectedFailedAssignment && (
          <div className="space-y-4">
            <div className="p-3 bg-mint/30 rounded-lg text-sm">
              <p className="font-semibold text-darktext">{selectedFailedAssignment.donations?.food_name}</p>
              <p className="text-xs text-gray-600 mt-1">
                Deliver to: {selectedFailedAssignment.matches?.ngo_profiles?.organization_name}
              </p>
            </div>
            <div>
              <label className="label">Assign to Volunteer (Optional — leave blank for open task)</label>
              <select
                className="input"
                value={selectedVolunteerId}
                onChange={(e) => setSelectedVolunteerId(e.target.value)}
              >
                <option value="">Open to all available volunteers</option>
                {volunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.profiles?.full_name} ({v.city} — {v.availability_status})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowReassignModal(false)}>Cancel</Button>
              <Button variant="primary" className="flex-1" isLoading={actionLoading} onClick={handleReassign}>
                Confirm Reassign
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  )
}
