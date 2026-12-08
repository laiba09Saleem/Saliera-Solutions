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
import { Home, Truck, CheckCircle, Package, TrendingUp, AlertCircle, ShieldCheck } from 'lucide-react'
import {
  getVolunteerProfile,
  getVolunteerAssignments,
  getAvailableAssignments,
  acceptAssignment,
  cancelAssignment,
  confirmPickup,
  verifyDelivery,
  regenerateDeliveryCode,
  updateVolunteerAvailability,
  submitSafetyCheck,
} from '@/services/volunteer.service'
import { formatDateTime } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const NAV_ITEMS = [
  { label: 'Overview', href: '/volunteer/dashboard', icon: Home },
  { label: 'Available Tasks', href: '/volunteer/tasks', icon: Package },
  { label: 'My Assignments', href: '/volunteer/assignments', icon: Truck },
  { label: 'History', href: '/volunteer/history', icon: TrendingUp },
]

export function VolunteerDashboard() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [assignments, setAssignments] = useState<any[]>([])
  const [availableTasks, setAvailableTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [volunteerProfile, setVolunteerProfile] = useState<any>(null)

  // Modals
  const [generatedCode, setGeneratedCode] = useState<string | null>(null)
  const [showCodeModal, setShowCodeModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [showSafetyModal, setShowSafetyModal] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [verifyCode, setVerifyCode] = useState('')
  const [deliveredQty, setDeliveredQty] = useState(0)
  const [safetyChecks, setSafetyChecks] = useState({
    preparation_time_confirmed: true,
    storage_confirmed: true,
    packaging_confirmed: true,
    contamination_check_passed: true,
    notes: '',
  })

  const path = location.pathname
  const activeTab = path.startsWith('/volunteer/tasks')
    ? 'tasks'
    : path.startsWith('/volunteer/assignments')
    ? 'assignments'
    : path.startsWith('/volunteer/history')
    ? 'history'
    : 'overview'

  const loadData = useCallback(async () => {
    if (!profile) return
    try {
      setLoading(true)
      const [vp, tasksData, assignmentsData] = await Promise.all([
        getVolunteerProfile(profile.id),
        getAvailableAssignments(),
        getVolunteerAssignments(''),
      ])
      if (!vp) {
        setActionError('Volunteer profile not found. Please complete your profile registration.')
      }
      setVolunteerProfile(vp)
      setAvailableTasks(tasksData)
      setAssignments(assignmentsData)
    } catch (err: any) {
      console.error(err)
      setActionError(err.message || 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleToggleAvailability = async () => {
    if (!volunteerProfile || volunteerProfile.availability_status === 'assigned') return
    const nextStatus = volunteerProfile.availability_status === 'available' ? 'unavailable' : 'available'
    setActionLoading(true)
    setActionError(null)
    try {
      await updateVolunteerAvailability(volunteerProfile.id, nextStatus)
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to update availability')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAcceptTask = async (assignmentId: string) => {
    if (!profile) return
    setActionLoading(true)
    setActionError(null)
    try {
      const { code } = await acceptAssignment(assignmentId, profile.id)
      localStorage.setItem(`saliera_code_${assignmentId}`, code)
      setGeneratedCode(code)
      setShowCodeModal(true)
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to accept task')
    } finally {
      setActionLoading(false)
    }
  }

  const handleConfirmPickup = async (assignment: any) => {
    if (!profile) return
    setSelectedAssignment(assignment)
    setShowSafetyModal(true)
  }

  const handleSubmitSafetyAndPickup = async () => {
    if (!profile || !selectedAssignment) return
    setActionLoading(true)
    setActionError(null)
    try {
      await submitSafetyCheck(selectedAssignment.donation_id, profile.id, safetyChecks)
      await confirmPickup(selectedAssignment.id, profile.id)
      setShowSafetyModal(false)
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to confirm pickup')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancelAssignment = async () => {
    if (!profile || !selectedAssignment || !cancelReason.trim()) return
    setActionLoading(true)
    setActionError(null)
    try {
      await cancelAssignment(selectedAssignment.id, cancelReason, profile.id)
      setShowCancelModal(false)
      setCancelReason('')
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to cancel assignment')
    } finally {
      setActionLoading(false)
    }
  }

  const handleVerifyDelivery = async () => {
    if (!profile || !selectedAssignment || !verifyCode.trim()) return
    setActionLoading(true)
    setActionError(null)
    try {
      const res = await verifyDelivery(
        selectedAssignment.id,
        verifyCode.trim().toUpperCase(),
        deliveredQty,
        profile.id
      )
      if (res && res.success === false) {
        throw new Error(res.error || 'Verification failed')
      }
      setShowVerifyModal(false)
      setVerifyCode('')
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to verify delivery')
    } finally {
      setActionLoading(false)
    }
  }

  const activeAssignments = assignments.filter(
    (a) =>
      ['pending', 'accepted', 'pickup_in_progress', 'picked_up'].includes(a.pickup_status) &&
      a.delivery_status !== 'delivered'
  )
  const historyAssignments = assignments.filter(
    (a) => a.delivery_status === 'delivered' || ['cancelled', 'rejected', 'failed'].includes(a.pickup_status)
  )

  const stats = {
    availableTasks: availableTasks.length,
    active: activeAssignments.length,
    completed: assignments.filter((a) => a.delivery_status === 'delivered').length,
  }

  const renderAssignmentCard = (assignment: any, isAvailableTask = false) => (
    <div key={assignment.id} className="p-4 border border-gray-100 rounded-lg space-y-3">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-darktext">{assignment.donations?.food_name}</h3>
          <p className="text-sm text-gray-600 mt-1">
            Quantity: <strong>{assignment.matches?.allocated_quantity} {assignment.donations?.unit}</strong>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Pickup: {assignment.donations?.pickup_address}
          </p>
          <p className="text-xs text-gray-500">
            Deliver to: {assignment.matches?.ngo_profiles?.organization_name}
            {assignment.matches?.ngo_profiles?.address ? ` (${assignment.matches.ngo_profiles.address})` : ''}
          </p>
          {assignment.donations?.pickup_deadline && (
            <p className="text-xs text-gray-400 mt-1">
              Deadline: {formatDateTime(assignment.donations.pickup_deadline)}
            </p>
          )}
          {!isAvailableTask && (assignment.handover_code || localStorage.getItem(`saliera_code_${assignment.id}`)) && assignment.delivery_status !== 'delivered' && (
            <p className="text-xs text-forest mt-1.5 font-mono bg-mint/40 inline-block px-2 py-0.5 rounded">
              Handover Code: <strong>{assignment.handover_code || localStorage.getItem(`saliera_code_${assignment.id}`)}</strong>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={assignment.pickup_status} />
          {!isAvailableTask && <StatusBadge status={assignment.delivery_status} />}
        </div>
      </div>

      {/* 2D Live Rescue Flow */}
      {!isAvailableTask && (
        <RescueFlow2D
          donationStatus={assignment.donations?.status}
          pickupStatus={assignment.pickup_status}
          deliveryStatus={assignment.delivery_status}
        />
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-50">
        {isAvailableTask && (
          <Button size="sm" variant="primary" isLoading={actionLoading} onClick={() => handleAcceptTask(assignment.id)}>
            Accept Task
          </Button>
        )}

        {!isAvailableTask && ['accepted', 'pickup_in_progress'].includes(assignment.pickup_status) && (
          <>
            <Button size="sm" variant="primary" isLoading={actionLoading} onClick={() => handleConfirmPickup(assignment)}>
              <ShieldCheck className="w-4 h-4" />
              Confirm Pickup
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => { setSelectedAssignment(assignment); setShowCancelModal(true) }}
            >
              Cancel
            </Button>
          </>
        )}

        {!isAvailableTask && assignment.pickup_status === 'picked_up' && assignment.delivery_status !== 'delivered' && (
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setSelectedAssignment(assignment)
              setDeliveredQty(assignment.matches?.allocated_quantity || 0)
              setVerifyCode(assignment.handover_code || localStorage.getItem(`saliera_code_${assignment.id}`) || '')
              setShowVerifyModal(true)
            }}
          >
            <CheckCircle className="w-4 h-4" />
            Verify Delivery
          </Button>
        )}
      </div>
    </div>
  )

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="Volunteer">
      <div className="max-w-7xl mx-auto space-y-6">
        <DashboardBanner2D
          role="volunteer"
          title="Volunteer Rescue Hub"
          subtitle="Pick up surplus meals and deliver them safely to verified NGOs."
          badge={
            <>
              <StatusBadge status={volunteerProfile?.availability_status || 'available'} />
              <span className="text-xs bg-white/15 px-2.5 py-0.5 rounded-full capitalize">
                {(volunteerProfile?.transport_type || 'N/A').replace('_', ' ')}
              </span>
            </>
          }
          action={
            volunteerProfile && volunteerProfile.availability_status !== 'assigned' ? (
              <Button
                variant="secondary"
                size="sm"
                className="bg-white text-forest hover:bg-mint"
                isLoading={actionLoading}
                onClick={handleToggleAvailability}
              >
                {volunteerProfile.availability_status === 'available' ? 'Set Unavailable' : 'Set Available'}
              </Button>
            ) : undefined
          }
        />

        {actionError && (
          <div className="p-4 bg-coral/10 border border-coral/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" />
            <p className="text-sm text-coral">{actionError}</p>
          </div>
        )}

        {loading ? (
          <LoadingState message="Loading assignments..." />
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard title="Available Tasks" value={stats.availableTasks} icon={Package} iconColor="text-amber" iconBgColor="bg-amber/10" delayClass="stagger-1" />
                  <StatCard title="Active" value={stats.active} icon={Truck} iconColor="text-fresh" delayClass="stagger-2" />
                  <StatCard title="Completed" value={stats.completed} icon={CheckCircle} iconColor="text-green-600" iconBgColor="bg-green-50" delayClass="stagger-3" />
                </div>

                {/* Visual Task Overview Chart */}
                <div className="card-2d animate-fade-in">
                  <h2 className="text-base font-heading font-semibold text-darktext mb-3">Task Breakdown</h2>
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart
                      data={[
                        { name: 'Available', count: stats.availableTasks, color: '#E9A23B' },
                        { name: 'Active', count: stats.active, color: '#2E8B68' },
                        { name: 'Completed', count: stats.completed, color: '#143C36' },
                      ]}
                    >
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        <Cell fill="#E9A23B" />
                        <Cell fill="#2E8B68" />
                        <Cell fill="#143C36" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Available Tasks Preview */}
                <div className="card">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-heading font-semibold text-darktext">Available Pickup Tasks</h2>
                    <button onClick={() => navigate('/volunteer/tasks')} className="text-fresh hover:text-fresh-dark text-sm font-medium">
                      View All →
                    </button>
                  </div>
                  {availableTasks.length === 0 ? (
                    <EmptyState icon={Package} title="No available tasks right now" description="New pickup tasks appear here when NGOs accept donations" />
                  ) : (
                    <div className="space-y-3">
                      {availableTasks.slice(0, 3).map((t) => renderAssignmentCard(t, true))}
                    </div>
                  )}
                </div>

                {/* Active Assignments Preview */}
                <div className="card">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-heading font-semibold text-darktext">My Active Assignments</h2>
                    <button onClick={() => navigate('/volunteer/assignments')} className="text-fresh hover:text-fresh-dark text-sm font-medium">
                      View All →
                    </button>
                  </div>
                  {activeAssignments.length === 0 ? (
                    <EmptyState icon={Truck} title="No active assignments" description="Accept an available task to begin a rescue" />
                  ) : (
                    <div className="space-y-3">
                      {activeAssignments.map((a) => renderAssignmentCard(a, false))}
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'tasks' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Available Pickup Tasks</h2>
                {availableTasks.length === 0 ? (
                  <EmptyState icon={Package} title="No available tasks" description="Check back soon for new pickup assignments" />
                ) : (
                  <div className="space-y-3">
                    {availableTasks.map((t) => renderAssignmentCard(t, true))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'assignments' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">My Active Assignments</h2>
                {activeAssignments.length === 0 ? (
                  <EmptyState
                    icon={Truck}
                    title="No active assignments"
                    description="Accept an available task to start a delivery"
                    action={{ label: 'Browse Available Tasks', onClick: () => navigate('/volunteer/tasks') }}
                  />
                ) : (
                  <div className="space-y-3">
                    {activeAssignments.map((a) => renderAssignmentCard(a, false))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="card">
                <h2 className="text-xl font-heading font-semibold text-darktext mb-4">Rescue History</h2>
                {historyAssignments.length === 0 ? (
                  <EmptyState icon={CheckCircle} title="No history yet" description="Completed and cancelled assignments will appear here" />
                ) : (
                  <div className="space-y-3">
                    {historyAssignments.map((a) => (
                      <div key={a.id} className="p-4 border border-gray-100 rounded-lg flex justify-between items-start gap-3">
                        <div>
                          <h3 className="font-medium text-darktext">{a.donations?.food_name}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {a.matches?.allocated_quantity} {a.donations?.unit} → {a.matches?.ngo_profiles?.organization_name}
                          </p>
                          {a.cancellation_reason && (
                            <p className="text-xs text-coral mt-1">Reason: {a.cancellation_reason}</p>
                          )}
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
          </>
        )}
      </div>

      {/* Confirmation Code Modal (shown when task accepted) */}
      <Modal isOpen={showCodeModal} onClose={() => setShowCodeModal(false)} title="Task Accepted — Confirmation Code">
        <div className="space-y-4 text-center">
          <p className="text-sm text-gray-600">
            Save this delivery verification code. You will need it to confirm handover at the NGO:
          </p>
          <div className="p-4 bg-mint/40 rounded-lg text-2xl font-mono font-bold tracking-widest text-forest">
            {generatedCode}
          </div>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setShowCodeModal(false)
              navigate('/volunteer/assignments')
            }}
          >
            Got It — Go to My Assignments
          </Button>
        </div>
      </Modal>

      {/* Safety Check + Confirm Pickup Modal */}
      <Modal isOpen={showSafetyModal} onClose={() => setShowSafetyModal(false)} title="Food Safety Check & Confirm Pickup">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Verify food handling conditions before confirming pickup:</p>
          <div className="space-y-2 text-sm">
            {[
              { key: 'preparation_time_confirmed', label: 'Preparation time is within safe window' },
              { key: 'storage_confirmed', label: 'Storage conditions are appropriate' },
              { key: 'packaging_confirmed', label: 'Packaging is sealed and intact' },
              { key: 'contamination_check_passed', label: 'No signs of spoilage or contamination' },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2 p-2 rounded border border-gray-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(safetyChecks as any)[item.key]}
                  onChange={(e) => setSafetyChecks({ ...safetyChecks, [item.key]: e.target.checked })}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
          <div>
            <label className="label">Notes (Optional)</label>
            <textarea
              className="input resize-none"
              rows={2}
              value={safetyChecks.notes}
              onChange={(e) => setSafetyChecks({ ...safetyChecks, notes: e.target.value })}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setShowSafetyModal(false)}>Cancel</Button>
            <Button variant="primary" className="flex-1" isLoading={actionLoading} onClick={handleSubmitSafetyAndPickup}>
              Confirm Pickup
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cancel Assignment Modal */}
      <Modal isOpen={showCancelModal} onClose={() => setShowCancelModal(false)} title="Cancel Assignment">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Please provide a reason for cancelling so admin can reassign this pickup:</p>
          <textarea
            className="input resize-none"
            rows={3}
            placeholder="e.g., Vehicle breakdown, traffic delay..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setShowCancelModal(false)}>Back</Button>
            <Button variant="danger" className="flex-1" isLoading={actionLoading} disabled={!cancelReason.trim()} onClick={handleCancelAssignment}>
              Confirm Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Verify Delivery Modal */}
      <Modal isOpen={showVerifyModal} onClose={() => setShowVerifyModal(false)} title="Verify Delivery">
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label mb-0">Confirmation Code</label>
              <button
                type="button"
                className="text-xs text-fresh hover:text-fresh-dark font-medium"
                onClick={async () => {
                  if (!selectedAssignment) return
                  try {
                    setActionLoading(true)
                    const { code } = await regenerateDeliveryCode(selectedAssignment.id)
                    setVerifyCode(code)
                    localStorage.setItem(`saliera_code_${selectedAssignment.id}`, code)
                    await loadData()
                  } catch (err: any) {
                    setActionError(err.message || 'Failed to generate new code')
                  } finally {
                    setActionLoading(false)
                  }
                }}
              >
                Forgot code? Generate New
              </button>
            </div>
            <input
              type="text"
              className="input uppercase font-mono"
              placeholder="e.g., ABC123"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Delivered Quantity</label>
            <input
              type="number"
              className="input"
              min="1"
              value={deliveredQty}
              onChange={(e) => setDeliveredQty(parseInt(e.target.value) || 0)}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setShowVerifyModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              className="flex-1"
              isLoading={actionLoading}
              disabled={!verifyCode.trim() || deliveredQty <= 0}
              onClick={handleVerifyDelivery}
            >
              Verify & Complete
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  )
}
