import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/common/Button'
import { AlertCircle, CheckCircle, Eye, EyeOff, X } from 'lucide-react'

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setResetSent('')
    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) throw authError

      let resolvedRole = data.user.user_metadata?.role as string | undefined

      if (!resolvedRole) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single()
        if (profileError) throw new Error('Profile not found. Please contact support.')
        resolvedRole = profile.role
      }

      switch (resolvedRole) {
        case 'donor':
          navigate('/donor/dashboard')
          break
        case 'ngo':
          navigate('/ngo/dashboard')
          break
        case 'volunteer':
          navigate('/volunteer/dashboard')
          break
        case 'admin':
          navigate('/admin/dashboard')
          break
        default:
          navigate('/')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to log in')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    setError('')
    setResetSent('')
    if (!email.trim()) {
      setError('Enter your email address first to receive a password reset link.')
      return
    }
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/login`,
      })
      if (resetError) throw resetError
      setResetSent('Password reset link sent! Check your email.')
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link')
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
          to="/register"
          className="px-4 py-1.5 rounded bg-white text-forest font-semibold text-xs uppercase tracking-wider hover:bg-mint transition shadow"
        >
          Sign Up
        </Link>
      </header>

      {/* Centered Split Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-3xl bg-white rounded-xl shadow-2xl overflow-hidden grid md:grid-cols-2 border border-white/20 animate-fade-in">
          {/* Left Visual Panel */}
          <div className="relative bg-gradient-to-br from-forest via-[#143C36] to-[#0b2622] text-white p-8 flex flex-col items-center justify-center text-center min-h-[260px]">
            <svg viewBox="0 0 180 120" fill="none" className="w-36 h-24 mb-4 animate-float-slow">
              <ellipse cx="90" cy="104" rx="64" ry="8" fill="#071614" fillOpacity="0.45" />
              <rect x="42" y="42" width="96" height="52" rx="12" fill="#DCEFE6" />
              <rect x="42" y="42" width="96" height="15" rx="7.5" fill="#FFFFFF" />
              <circle cx="90" cy="72" r="14" fill="#2E8B68" />
              <path d="M84 72l4 4 8-8" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M72 34c0-6 6-6 6-12" stroke="#DCEFE6" strokeWidth="2.4" strokeLinecap="round" className="animate-steam" />
              <path d="M90 30c0-6 6-6 6-12" stroke="#E9A23B" strokeWidth="2.4" strokeLinecap="round" className="animate-steam" />
              <path d="M108 34c0-6 6-6 6-12" stroke="#DCEFE6" strokeWidth="2.4" strokeLinecap="round" className="animate-steam" />
            </svg>
            <h2 className="text-2xl font-heading font-bold mb-2">Welcome Back</h2>
            <p className="text-sm text-mint/85 max-w-xs leading-relaxed">
              Please log in using your personal information to stay connected with us.
            </p>
          </div>

          {/* Right Form Panel */}
          <div className="relative p-8 flex flex-col justify-center bg-white">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Back to Home"
              className="absolute top-4 right-4 text-gray-400 hover:text-darktext transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h1 className="text-xl font-heading font-bold text-darktext text-center tracking-wide uppercase mb-6">
              Login
            </h1>

            {error && (
              <div className="mb-4 p-3 bg-coral/10 border border-coral/20 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-coral flex-shrink-0 mt-0.5" />
                <p className="text-xs text-coral">{error}</p>
              </div>
            )}

            {resetSent && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-green-700">{resetSent}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <input
                  type="email"
                  className="input rounded-md py-2.5 text-sm"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input rounded-md py-2.5 pr-10 text-sm"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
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

              <div className="text-left">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs text-fresh hover:text-fresh-dark font-medium"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full py-2.5 rounded-md font-semibold"
                isLoading={loading}
              >
                {loading ? 'Logging in...' : 'Log In'}
              </Button>
            </form>

            <div className="mt-6 text-center text-xs text-gray-600">
              Don't have an account?{' '}
              <Link to="/register" className="text-fresh font-semibold hover:text-fresh-dark">
                Signup
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
