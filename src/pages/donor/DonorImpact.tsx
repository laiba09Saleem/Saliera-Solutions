import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { StatCard } from '@/components/common/StatCard'
import { LoadingState } from '@/components/common/LoadingState'
import { Home, Plus, Package, TrendingUp, Heart, CheckCircle, Clock } from 'lucide-react'
import { getDonorProfile, getDonorDonations } from '@/services/donation.service'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const NAV_ITEMS = [
  { label: 'Overview', href: '/donor/dashboard', icon: Home },
  { label: 'Create Donation', href: '/donor/create', icon: Plus },
  { label: 'My Donations', href: '/donor/donations', icon: Package },
  { label: 'Impact', href: '/donor/impact', icon: TrendingUp },
]

export function DonorImpact() {
  const { profile } = useAuth()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, completed: 0, active: 0, cancelled: 0, totalMeals: 0, rescuedMeals: 0 })
  const [chartData, setChartData] = useState<any[]>([])

  const loadData = useCallback(async () => {
    if (!profile) return
    try {
      setLoading(true)
      const dp = await getDonorProfile(profile.id)
      if (!dp) return
      const donations = await getDonorDonations(dp.id)

      const completed = donations.filter(d => d.status === 'completed')
      const active = donations.filter(d => ['available', 'partially_allocated', 'fully_allocated', 'in_rescue'].includes(d.status))

      setStats({
        total: donations.length,
        completed: completed.length,
        active: active.length,
        cancelled: donations.filter(d => d.status === 'cancelled').length,
        totalMeals: donations.reduce((s, d) => s + d.quantity, 0),
        rescuedMeals: completed.reduce((s, d) => s + d.quantity, 0),
      })

      // Category breakdown
      const categories: Record<string, number> = {}
      donations.forEach(d => {
        categories[d.food_category] = (categories[d.food_category] || 0) + d.quantity
      })
      setChartData(Object.entries(categories).map(([name, value]) => ({
        name: name.replace('_', ' '),
        value,
      })))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => { loadData() }, [loadData])

  const COLORS = ['#2E8B68', '#143C36', '#E9A23B', '#D96B61', '#DCEFE6']

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="Food Donor">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-heading font-bold text-darktext">Your Impact</h1>
          <p className="text-gray-600 mt-1">Track your contribution to the food rescue ecosystem</p>
        </div>

        {loading ? <LoadingState /> : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Donations" value={stats.total} icon={Package} />
              <StatCard title="Completed" value={stats.completed} icon={CheckCircle} iconColor="text-green-600" iconBgColor="bg-green-50" />
              <StatCard title="Active" value={stats.active} icon={Clock} iconColor="text-amber" iconBgColor="bg-amber/10" />
              <StatCard title="Meals Rescued" value={stats.rescuedMeals} icon={Heart} iconColor="text-fresh" />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card">
                <h2 className="text-lg font-heading font-semibold text-darktext mb-4">Meals by Category</h2>
                {chartData.length === 0 ? (
                  <p className="text-gray-500 text-sm">No data yet</p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={chartData}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {chartData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="card">
                <h2 className="text-lg font-heading font-semibold text-darktext mb-4">Summary</h2>
                <div className="space-y-3">
                  <div className="flex justify-between p-3 bg-mint/30 rounded-lg">
                    <span className="text-sm text-gray-600">Total meals listed</span>
                    <span className="font-semibold">{stats.totalMeals}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-green-50 rounded-lg">
                    <span className="text-sm text-gray-600">Meals successfully rescued</span>
                    <span className="font-semibold text-green-600">{stats.rescuedMeals}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Rescue success rate</span>
                    <span className="font-semibold">
                      {stats.totalMeals > 0 ? Math.round((stats.rescuedMeals / stats.totalMeals) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}
