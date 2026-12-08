import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/common/Button'
import { Home, Plus, Package, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react'
import { getDonorProfile, createDonation } from '@/services/donation.service'

const NAV_ITEMS = [
  { label: 'Overview', href: '/donor/dashboard', icon: Home },
  { label: 'Create Donation', href: '/donor/create', icon: Plus },
  { label: 'My Donations', href: '/donor/donations', icon: Package },
  { label: 'Impact', href: '/donor/impact', icon: TrendingUp },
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

export function CreateDonation() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    food_name: '',
    description: '',
    food_category: 'cooked_meals',
    quantity: '',
    unit: 'meals',
    preparation_time: '',
    pickup_deadline: '',
    storage_conditions: '',
    packaging_status: '',
    pickup_address: '',
    city: '',
  })

  const set = (field: string, value: string) =>
    setForm(f => ({ ...f, [field]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setError('')
    setLoading(true)
    try {
      const qty = parseInt(form.quantity, 10)
      if (!qty || qty <= 0) {
        throw new Error('Quantity must be greater than 0')
      }
      const deadlineDate = new Date(form.pickup_deadline)
      if (isNaN(deadlineDate.getTime()) || deadlineDate.getTime() <= Date.now()) {
        throw new Error('Pickup deadline must be in the future')
      }

      const donorProfile = await getDonorProfile(profile.id)
      if (!donorProfile) throw new Error('Donor profile not found')

      const created = await createDonation(donorProfile.id, {
        food_name: form.food_name,
        description: form.description || undefined,
        food_category: form.food_category,
        quantity: qty,
        unit: form.unit,
        preparation_time: form.preparation_time ? new Date(form.preparation_time).toISOString() : undefined,
        pickup_deadline: deadlineDate.toISOString(),
        storage_conditions: form.storage_conditions || undefined,
        packaging_status: form.packaging_status || undefined,
        pickup_address: form.pickup_address,
        city: form.city.trim(),
      })
      setSuccess(true)
      setTimeout(() => navigate(`/donor/donation/${created.id}`), 1200)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AppLayout navItems={NAV_ITEMS} roleName="Food Donor">
        <div className="max-w-2xl mx-auto">
          <div className="card text-center py-12">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-heading font-bold text-darktext mb-2">Donation Listed!</h2>
            <p className="text-gray-600">Opening NGO recommendations so you can offer this food...</p>
            <p className="text-sm text-gray-400 mt-2">Redirecting to Donation Detail...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout navItems={NAV_ITEMS} roleName="Food Donor">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-heading font-bold text-darktext">Create Donation</h1>
          <p className="text-gray-600 mt-1">List surplus food for rescue coordination</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-coral/10 border border-coral/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" />
            <p className="text-sm text-coral">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="card space-y-5">
          {/* Food Name */}
          <div>
            <label className="label">Food Name *</label>
            <input className="input" placeholder="e.g. Wedding Biryani, Fresh Bread" value={form.food_name}
              onChange={e => set('food_name', e.target.value)} required />
          </div>

          {/* Category + Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Food Category *</label>
              <select className="input" value={form.food_category}
                onChange={e => set('food_category', e.target.value)}>
                {FOOD_CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quantity *</label>
              <div className="flex gap-2">
                <input className="input" type="number" min="1" placeholder="120"
                  value={form.quantity} onChange={e => set('quantity', e.target.value)} required />
                <select className="input w-28" value={form.unit} onChange={e => set('unit', e.target.value)}>
                  <option value="meals">meals</option>
                  <option value="kg">kg</option>
                  <option value="items">items</option>
                  <option value="liters">liters</option>
                  <option value="boxes">boxes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={2}
              placeholder="Brief description of the food items..."
              value={form.description} onChange={e => set('description', e.target.value)} />
          </div>

          {/* Preparation Time + Pickup Deadline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Preparation Time</label>
              <input className="input" type="datetime-local" value={form.preparation_time}
                onChange={e => set('preparation_time', e.target.value)} />
            </div>
            <div>
              <label className="label">Pickup Deadline *</label>
              <input className="input" type="datetime-local" value={form.pickup_deadline}
                onChange={e => set('pickup_deadline', e.target.value)} required />
            </div>
          </div>

          {/* Storage + Packaging */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Storage Conditions</label>
              <select className="input" value={form.storage_conditions}
                onChange={e => set('storage_conditions', e.target.value)}>
                <option value="">Select...</option>
                <option value="Refrigerated">Refrigerated</option>
                <option value="Room temperature">Room temperature</option>
                <option value="Frozen">Frozen</option>
                <option value="Keep warm">Keep warm</option>
              </select>
            </div>
            <div>
              <label className="label">Packaging Status</label>
              <select className="input" value={form.packaging_status}
                onChange={e => set('packaging_status', e.target.value)}>
                <option value="">Select...</option>
                <option value="Sealed containers">Sealed containers</option>
                <option value="Paper bags">Paper bags</option>
                <option value="Boxes">Boxes</option>
                <option value="Loose / unpackaged">Loose / unpackaged</option>
              </select>
            </div>
          </div>

          {/* Pickup Address */}
          <div>
            <label className="label">Pickup Address *</label>
            <input className="input" placeholder="Full address where food can be collected"
              value={form.pickup_address} onChange={e => set('pickup_address', e.target.value)} required />
          </div>

          {/* City */}
          <div>
            <label className="label">City *</label>
            <input
              type="text"
              className="input"
              placeholder="Enter pickup city"
              value={form.city}
              onChange={e => set('city', e.target.value)}
              required
            />
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1"
              onClick={() => navigate('/donor/dashboard')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1" isLoading={loading}>
              {loading ? 'Creating...' : 'Create Donation'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
