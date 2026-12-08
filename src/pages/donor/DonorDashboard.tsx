import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { LoadingState } from '@/components/common/LoadingState'
import { EmptyState } from '@/components/common/EmptyState'
import { DashboardBanner2D } from '@/components/common/DashboardBanner2D'
import { Home, Plus, Package, TrendingUp, Clock, CheckCircle } from 'lucide-react'
import { getDonorProfile, getDonorDonations } from '@/services/donation.service'
import { Donation } from '@/types/database.types'
import { formatDateTime } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const NAV_ITEMS = [
  { label: 'Overview', href: '/donor/dashboard', icon: Home },
  { label: 'Create Donation', href: '/donor/create', icon: Plus },
  { label: 'My Donations', href: '/donor/donations', icon: Package },
  { label: 'Impact', href: '/donor/impact', icon: TrendingUp },
]

export function DonorDashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [donations, setDonations] = useState<Donation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!profile) return

    try {
      setLoading(true)
      const donorProfile = await getDonorProfile(profile.id)
      if (!donorProfile) {
        setError('Donor profile not found')
        return
      }

      const donationsData = await getDonorDonations(donorProfile.id)
      setDonations(donationsData)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    loadData()
  }, [loadData])

  const stats = {
    totalDonations: donations.length,
    activeDonations: donations.filter(d => ['available', 'partially_allocated', 'fully_allocated', 'in_rescue'].includes(d.status)).length,
    completedDonations: donations.filter(d => d.status === 'completed').length,
    totalMeals: donations.reduce((sum, d) => sum + d.quantity, 0),
  }

  const recentDonations = donations.slice(0, 6)
  const COLORS = ['#2E8B68', '#E9A23B', '#143C36', '#D96B61']

  const categoryChart = Object.entries(
    donations.reduce((acc: Record<string, number>, d) => {
      acc[d.food_category] = (acc[d.food_category] || 0) + d.quantity
      return acc
    }, {})
  ).map(([name, value]) => ({ name: name.replace('_', ' '), value }))

  const statusChart = [
    { name: 'Active', value: stats.activeDonations },
    { name: 'Completed', value: stats.completedDonations },
    { name: 'Other', value: Math.max(0, stats.totalDonations - stats.activeDonations - stats.completedDonations) },
  ].filter((x) => x.value > 0)

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="Food Donor">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 2D Animated Banner */}
        <DashboardBanner2D
          role="donor"
          title={`Welcome back${profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}!`}
          subtitle="Turn surplus meals into verified community impact."
          action={
            <Button
              variant="secondary"
              className="bg-white text-forest hover:bg-mint"
              onClick={() => navigate('/donor/create')}
            >
              <Plus className="w-5 h-5" />
              New Donation
            </Button>
          }
        />

        {loading ? (
          <LoadingState message="Loading your dashboard..." />
        ) : error ? (
          <div className="card">
            <p className="text-coral">{error}</p>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Total Donations"
                value={stats.totalDonations}
                icon={Package}
                iconBgColor="bg-fresh/10"
                iconColor="text-fresh"
                delayClass="stagger-1"
              />
              <StatCard
                title="Active Donations"
                value={stats.activeDonations}
                icon={Clock}
                iconBgColor="bg-amber/10"
                iconColor="text-amber"
                delayClass="stagger-2"
              />
              <StatCard
                title="Completed"
                value={stats.completedDonations}
                icon={CheckCircle}
                iconBgColor="bg-green-100"
                iconColor="text-green-600"
                delayClass="stagger-3"
              />
              <StatCard
                title="Total Meals"
                value={stats.totalMeals}
                icon={TrendingUp}
                iconBgColor="bg-forest/10"
                iconColor="text-forest"
                delayClass="stagger-4"
              />
            </div>

            {/* Visual Charts Row */}
            {donations.length > 0 && (
              <div className="grid lg:grid-cols-2 gap-4">
                <div className="card-2d animate-fade-in">
                  <h2 className="text-base font-heading font-semibold text-darktext mb-3">Meals by Category</h2>
                  <ResponsiveContainer width="100%" height={190}>
                    <BarChart data={categoryChart}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {categoryChart.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card-2d animate-fade-in stagger-2">
                  <h2 className="text-base font-heading font-semibold text-darktext mb-3">Rescue Status Mix</h2>
                  <ResponsiveContainer width="100%" height={190}>
                    <PieChart>
                      <Pie data={statusChart} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={4}>
                        {statusChart.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Recent Donations — Compact 2D Mini-Cards */}
            <div className="card-2d">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-heading font-semibold text-darktext">Recent Donations</h2>
                <a href="/donor/donations" className="text-fresh hover:text-fresh-dark text-xs font-semibold"
                  onClick={e => { e.preventDefault(); navigate('/donor/donations') }}>
                  View All →
                </a>
              </div>

              {recentDonations.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No donations yet"
                  description="Create your first donation to get started rescuing food"
                  action={{
                    label: 'Create Donation',
                    onClick: () => navigate('/donor/create'),
                  }}
                />
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {recentDonations.map((donation) => (
                    <div
                      key={donation.id}
                      className="p-3.5 bg-offwhite/60 border border-gray-100 rounded-xl hover:border-fresh/40 hover:-translate-y-0.5 hover:shadow-sm transition-all cursor-pointer"
                      onClick={() => navigate(`/donor/donation/${donation.id}`)}
                    >
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h3 className="font-semibold text-sm text-darktext truncate">{donation.food_name}</h3>
                        <StatusBadge status={donation.status} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="bg-mint/50 text-forest px-2 py-0.5 rounded-full font-medium">
                          {donation.quantity} {donation.unit}
                        </span>
                        <span>{formatDateTime(donation.pickup_deadline)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}
