import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/common/Button'
import { AlertCircle, CheckCircle, Eye, EyeOff, X, Utensils, Building2, Truck } from 'lucide-react'
import { UserRole } from '@/types/database.types'

export function RegisterPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'account' | 'profile'>('account')
  const [role, setRole] = useState<UserRole>('donor')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [address, setAddress] = useState('')
  const [donorType, setDonorType] = useState('restaurant')
  const [receivingCapacity, setReceivingCapacity] = useState('100')
  const [transportType, setTransportType] = useState('motorcycle')
  const [city, setCity] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  const handleAccountSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: role,
          },
        },
      })

      if (authError) throw authError
      if (!data.user) throw new Error('User creation failed')

      setUserId(data.user.id)

      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          full_name: fullName,
          email: email,
          phone: phone || null,
          role: role,
          account_status: 'active',
        })

      if (profileError) throw profileError

      setStep('profile')
    } catch (err: any) {
      setError(err.message || 'Failed to create account')
    } finally {
      setLoading(false)
    }
  }

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!userId) {
      setError('User ID not found')
      setLoading(false)
      return
    }

    try {
      if (role === 'donor') {
        const { error } = await supabase.from('donor_profiles').insert({
          user_id: userId,
          organization_name: organizationName || null,
          donor_type: donorType,
          address: address || null,
          city: city.trim(),
          verification_status: 'pending',
        })
        if (error) throw error
      } else if (role === 'ngo') {
        const { error } = await supabase.from('ngo_profiles').insert({
          user_id: userId,
          organization_name: organizationName,
          address: address || null,
          receiving_capacity: parseInt(receivingCapacity) || 100,
          city: city.trim(),
          verification_status: 'pending',
        })
        if (error) throw error
      } else if (role === 'volunteer') {
        const { error } = await supabase.from('volunteer_profiles').insert({
          user_id: userId,
          transport_type: transportType,
          city: city.trim(),
          availability_status: 'available',
        })
        if (error) throw error
      }

      switch (role) {
        case 'donor':
          navigate('/donor/dashboard')
          break
        case 'ngo':
          navigate('/ngo/dashboard')
          break
        case 'volunteer':
          navigate('/volunteer/dashboard')
          break
        default:
          navigate('/')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create profile')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0f2e29] via-[#143C36] to-[#0a1f1c] flex flex-col overflow-hidden">
      {/* 2D Atmospheric Background Silhouette + Floating Orbs */}
      <div className="pointer-events-none absolute top-20 left-12 w-3 h-3 rounded-full bg-mint/40 animate-ping" />
      <div className="pointer-events-none absolute top-36 right-20 w-2 h-2 rounded-full bg-amber/60 animate-pulse" />
      <div className="pointer-events-none absolute bottom-44 left-1/4 w-2.5 h-2.5 rounded-full bg-fresh/50 animate-float-slow" />
      <svg
        className="pointer-events-none absolute bottom-0 left-0 w-full h-64 opacity-30"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        <path
          fill="#071614"
          d="M0,224L120,192C240,160,480,96,720,117.3C960,139,1200,245,1320,266.7L1440,288L1440,320L0,320Z"
        />
        <path
          fill="#0B231F"
          d="M0,288L180,224C360,160,720,192,1080,181.3C1260,176,1350,213,1440,224L1440,320L0,320Z"
        />
      </svg>

      {/* Top Navbar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="Saliera Solutions" className="h-9 w-9" />
          <span className="text-xl font-heading font-bold text-white">Saliera Solutions</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-mint/90">
          <Link to="/" className="hover:text-white transition">Home</Link>
          <a href="/#how-it-works" className="hover:text-white transition">How It Works</a>
          <a href="/#impact" className="hover:text-white transition">Impact</a>
        </nav>
        <Link
          to="/login"
          className="px-4 py-1.5 rounded bg-white text-forest font-semibold text-xs uppercase tracking-wider hover:bg-mint transition shadow"
        >
          Log In
        </Link>
      </header>

      {/* Centered Split Signup Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden grid md:grid-cols-5 border border-white/20 animate-fade-in">
          {/* Left Visual Panel */}
          <div className="md:col-span-2 relative bg-gradient-to-br from-forest via-[#143C36] to-[#0b2622] text-white p-8 flex flex-col items-center justify-center text-center">
            <svg viewBox="0 0 180 120" fill="none" className="w-36 h-24 mb-4 animate-float-slow">
              <ellipse cx="90" cy="102" rx="60" ry="7" fill="#071614" fillOpacity="0.45" />
              <rect x="46" y="42" width="88" height="52" rx="10" fill="#DCEFE6" />
              <path d="M38 46L90 16L142 46H38Z" fill="#FFFFFF" />
              <rect x="78" y="64" width="24" height="30" rx="5" fill="#143C36" />
              <circle cx="136" cy="34" r="13" fill="#E9A23B" className="animate-pulse" />
              <path d="M136 40s-5.5-3.5-5.5-6.8a3 3 0 0 1 5.5-1.6 3 3 0 0 1 5.5 1.6c0 3.3-5.5 6.8-5.5 6.8z" fill="#FFFFFF" />
            </svg>
            <h2 className="text-2xl font-heading font-bold mb-2">Join Saliera Solutions</h2>
            <p className="text-sm text-mint/85 max-w-xs leading-relaxed">
              {step === 'account'
                ? 'Create your account as a Donor, NGO, or Volunteer to start rescuing food.'
                : 'Almost done! Complete your profile details to activate your dashboard.'}
            </p>
            <div className="mt-6 flex items-center gap-2 text-xs text-mint/80">
              <span className={`px-2.5 py-0.5 rounded-full ${step === 'account' ? 'bg-fresh text-white' : 'bg-white/15'}`}>1. Account</span>
              <span>→</span>
              <span className={`px-2.5 py-0.5 rounded-full ${step === 'profile' ? 'bg-fresh text-white' : 'bg-white/15'}`}>2. Profile</span>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="md:col-span-3 relative p-8 flex flex-col justify-center bg-white">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Back to Home"
              className="absolute top-4 right-4 text-gray-400 hover:text-darktext transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h1 className="text-xl font-heading font-bold text-darktext text-center tracking-wide uppercase mb-1">
              {step === 'account' ? 'Signup' : 'Complete Profile'}
            </h1>
            <p className="text-xs text-gray-500 text-center mb-5">
              {step === 'account' ? 'Step 1 of 2: Account Details' : 'Step 2 of 2: Organization / Role Details'}
            </p>

            {error && (
              <div className="mb-4 p-3 bg-coral/10 border border-coral/20 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-coral flex-shrink-0 mt-0.5" />
                <p className="text-xs text-coral">{error}</p>
              </div>
            )}

            {step === 'account' ? (
              <form onSubmit={handleAccountSubmit} className="space-y-3.5">
                <div>
                  <label className="label text-xs">I am a...</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'donor', label: 'Donor', icon: Utensils },
                      { id: 'ngo', label: 'NGO', icon: Building2 },
                      { id: 'volunteer', label: 'Volunteer', icon: Truck },
                    ].map((item) => {
                      const Icon = item.icon
                      const active = role === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setRole(item.id as UserRole)}
                          className={`p-2.5 rounded-xl border-2 transition-all flex flex-col items-center gap-1 text-xs font-semibold ${
                            active
                              ? 'border-fresh bg-fresh/10 text-fresh scale-[1.02] shadow-sm'
                              : 'border-gray-200 text-gray-600 hover:border-fresh/40'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    className="input rounded-md py-2 text-sm"
                    placeholder="Full Name *"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                  <input
                    type="tel"
                    className="input rounded-md py-2 text-sm"
                    placeholder="Phone (Optional)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <input
                  type="email"
                  className="input rounded-md py-2 text-sm"
                  placeholder="Email *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input rounded-md py-2 pr-10 text-sm"
                    placeholder="Password (min 6 characters) *"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full py-2.5 rounded-md font-semibold"
                  isLoading={loading}
                >
                  {loading ? 'Creating Account...' : 'Continue'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleProfileSubmit} className="space-y-3.5">
                <div className="p-3 bg-mint/40 rounded-lg flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />
                  <p className="text-xs text-darktext font-medium">Account created! Complete your profile below.</p>
                </div>

                {(role === 'donor' || role === 'ngo') && (
                  <>
                    <input
                      type="text"
                      className="input rounded-md py-2 text-sm"
                      placeholder={
                        role === 'donor' ? 'Organization Name (Optional)' : 'Organization Name *'
                      }
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      required={role === 'ngo'}
                    />
                    <input
                      type="text"
                      className="input rounded-md py-2 text-sm"
                      placeholder={role === 'ngo' ? 'Organization Address *' : 'Pickup Address (Optional)'}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required={role === 'ngo'}
                    />
                  </>
                )}

                {role === 'donor' && (
                  <div>
                    <label className="label text-xs">Donor Type</label>
                    <select className="input rounded-md py-2 text-sm" value={donorType} onChange={(e) => setDonorType(e.target.value)}>
                      <option value="restaurant">Restaurant</option>
                      <option value="bakery">Bakery</option>
                      <option value="wedding_hall">Wedding Hall</option>
                      <option value="caterer">Caterer</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                )}

                {role === 'ngo' && (
                  <div>
                    <label className="label text-xs">Daily Receiving Capacity (Meals) *</label>
                    <input
                      type="number"
                      className="input rounded-md py-2 text-sm"
                      min="1"
                      value={receivingCapacity}
                      onChange={(e) => setReceivingCapacity(e.target.value)}
                      required
                    />
                  </div>
                )}

                {role === 'volunteer' && (
                  <div>
                    <label className="label text-xs">Transport Type *</label>
                    <select className="input rounded-md py-2 text-sm" value={transportType} onChange={(e) => setTransportType(e.target.value)}>
                      <option value="motorcycle">Motorcycle</option>
                      <option value="car">Car</option>
                      <option value="van">Van</option>
                      <option value="bicycle">Bicycle</option>
                      <option value="on_foot">On Foot</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="label text-xs">City *</label>
                  <input
                    type="text"
                    className="input rounded-md py-2 text-sm"
                    placeholder="Enter your city *"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full py-2.5 rounded-md font-semibold"
                  isLoading={loading}
                >
                  {loading ? 'Creating Profile...' : 'Complete Registration'}
                </Button>
              </form>
            )}

            <div className="mt-5 text-center text-xs text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-fresh font-semibold hover:text-fresh-dark">
                Login
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
