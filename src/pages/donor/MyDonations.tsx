import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { LoadingState } from '@/components/common/LoadingState'
import { EmptyState } from '@/components/common/EmptyState'
import { Home, Plus, Package, TrendingUp } from 'lucide-react'
import { getDonorProfile, getDonorDonations } from '@/services/donation.service'
import { Donation } from '@/types/database.types'
import { formatDateTime } from '@/lib/utils'

const NAV_ITEMS = [
  { label: 'Overview', href: '/donor/dashboard', icon: Home },
  { label: 'Create Donation', href: '/donor/create', icon: Plus },
  { label: 'My Donations', href: '/donor/donations', icon: Package },
  { label: 'Impact', href: '/donor/impact', icon: TrendingUp },
]

export function MyDonations() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [donations, setDonations] = useState<Donation[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const loadData = useCallback(async () => {
    if (!profile) return
    try {
      setLoading(true)
      const dp = await getDonorProfile(profile.id)
      if (!dp) return
      const data = await getDonorDonations(dp.id)
      setDonations(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => { loadData() }, [loadData])

  const filtered = filter === 'all'
    ? donations
    : donations.filter(d => d.status === filter)

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="Food Donor">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-darktext">My Donations</h1>
            <p className="text-gray-600 mt-1">{donations.length} total donations</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/donor/create')}>
            <Plus className="w-4 h-4" /> New Donation
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 flex-wrap">
          {['all', 'available', 'partially_allocated', 'fully_allocated', 'in_rescue', 'completed'].map(s => (
            <button key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                filter === s
                  ? 'bg-fresh text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-fresh/40'
              }`}>
              {s === 'all' ? 'All' : s.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Loading donations..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No donations found"
            description={filter === 'all' ? 'Create your first donation to get started' : `No donations with status "${filter}"`}
            action={filter === 'all' ? { label: 'Create Donation', onClick: () => navigate('/donor/create') } : undefined}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map(donation => (
              <div key={donation.id}
                className="card hover:shadow-md transition cursor-pointer"
                onClick={() => navigate(`/donor/donation/${donation.id}`)}>
                <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-darktext">{donation.food_name}</h3>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                      <span className="bg-mint/50 px-2 py-0.5 rounded font-medium">
                        {donation.quantity} {donation.unit}
                      </span>
                      <span className="capitalize">{donation.food_category.replace('_', ' ')}</span>
                      <span>{donation.city}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Pickup deadline: {formatDateTime(donation.pickup_deadline)}
                    </p>
                    {donation.pickup_address && (
                      <p className="text-xs text-gray-500 mt-1 truncate">{donation.pickup_address}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={donation.status} />
                    <span className="text-xs text-gray-400">
                      {formatDateTime(donation.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
