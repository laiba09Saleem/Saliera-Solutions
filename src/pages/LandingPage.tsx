import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Leaf, Users, TrendingUp, CheckCircle, ArrowRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export function LandingPage() {
  const [impactStats, setImpactStats] = useState({
    meals_rescued: 0,
    active_donors: 0,
    verified_ngos: 0,
    active_volunteers: 0,
  })

  useEffect(() => {
    supabase.rpc('get_public_impact_stats').then(({ data }) => {
      if (data) setImpactStats(data)
    })
  }, [])

  return (
    <div className="min-h-screen bg-offwhite">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="Saliera Solutions" className="h-10 w-10" />
              <span className="text-xl font-heading font-bold text-forest">Saliera Solutions</span>
            </div>
            <nav className="flex items-center gap-4 md:gap-8">
              <a href="#how-it-works" className="hidden md:inline text-darktext hover:text-fresh transition">How It Works</a>
              <a href="#impact" className="hidden md:inline text-darktext hover:text-fresh transition">Impact</a>
              <Link to="/login" className="text-fresh font-medium hover:text-fresh-dark transition text-sm md:text-base">Login</Link>
              <Link to="/register" className="btn btn-primary text-sm md:text-base px-3 py-1.5 md:px-4 md:py-2">Get Started</Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section with 2D Animated Ecosystem */}
      <section className="relative py-16 lg:py-24 bg-gradient-to-br from-forest via-forest to-fresh overflow-hidden">
        <div className="absolute inset-0 opacity-15 pointer-events-none">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-mint rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left animate-fade-in">
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-mint text-xs font-semibold tracking-wide uppercase mb-4">
                Live Food Rescue Network
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-bold text-white mb-5 leading-tight">
                Rescue More.<br />Waste Less.<br />Feed More.
              </h1>
              <p className="text-lg md:text-xl text-mint/90 mb-8 max-w-xl mx-auto lg:mx-0">
                Smart matching, volunteer pickup, and verified NGO delivery — all in real time.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link
                  to="/register"
                  className="btn bg-white text-forest hover:bg-mint inline-flex items-center justify-center gap-2 text-base font-semibold px-7 py-3 shadow-lg"
                >
                  Start Rescuing Food <ArrowRight className="w-5 h-5" />
                </Link>
                <a
                  href="#how-it-works"
                  className="btn border-2 border-white/70 text-white hover:bg-white hover:text-forest inline-flex items-center justify-center text-base px-7 py-3"
                >
                  How It Works
                </a>
              </div>
            </div>

            {/* 2D Animated Food Rescue Illustration */}
            <div className="flex justify-center animate-fade-in stagger-2">
              <div className="relative w-full max-w-md bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-2xl">
                <svg viewBox="0 0 360 220" fill="none" className="w-full h-auto">
                  {/* Road / Connection Path */}
                  <path
                    d="M58 152 C 130 110, 230 110, 302 152"
                    stroke="#DCEFE6"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className="animate-dash-flow"
                  />

                  {/* Donor Meal Box (Left) */}
                  <g className="animate-float-slow">
                    <rect x="24" y="128" width="68" height="44" rx="10" fill="#DCEFE6" />
                    <rect x="24" y="128" width="68" height="12" rx="6" fill="#FFFFFF" />
                    <circle cx="58" cy="154" r="10" fill="#2E8B68" />
                    <path d="M53 154l3.5 3.5 6.5-6.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M46 118c0-5 5-5 5-10" stroke="#DCEFE6" strokeWidth="2" strokeLinecap="round" className="animate-steam" />
                    <path d="M64 114c0-5 5-5 5-10" stroke="#E9A23B" strokeWidth="2" strokeLinecap="round" className="animate-steam" />
                    <text x="58" y="192" textAnchor="middle" fill="#DCEFE6" fontSize="11" fontWeight="600">Donor</text>
                  </g>

                  {/* Volunteer Delivery Van (Center Moving) */}
                  <g className="animate-drive-2d">
                    <rect x="136" y="72" width="58" height="34" rx="8" fill="#FFFFFF" />
                    <path d="M194 78h16l10 12v16h-26V78z" fill="#DCEFE6" />
                    <rect x="198" y="82" width="12" height="9" rx="2" fill="#2E8B68" fillOpacity="0.4" />
                    <circle cx="154" cy="108" r="7.5" fill="#143C36" stroke="#FFFFFF" strokeWidth="2.5" />
                    <circle cx="204" cy="108" r="7.5" fill="#143C36" stroke="#FFFFFF" strokeWidth="2.5" />
                    <circle cx="164" cy="89" r="8" fill="#E9A23B" />
                    <text x="180" y="56" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">Volunteer Pickup</text>
                  </g>

                  {/* NGO Hub (Right) */}
                  <g className="animate-float-slow">
                    <rect x="268" y="128" width="68" height="44" rx="10" fill="#FFFFFF" />
                    <path d="M262 132L302 108L342 132H262Z" fill="#DCEFE6" />
                    <rect x="292" y="148" width="20" height="24" rx="4" fill="#143C36" />
                    <circle cx="332" cy="116" r="11" fill="#E9A23B" className="animate-pulse" />
                    <path d="M332 121s-4.5-3-4.5-5.6a2.4 2.4 0 0 1 4.5-1.3 2.4 2.4 0 0 1 4.5 1.3c0 2.6-4.5 5.6-4.5 5.6z" fill="#FFFFFF" />
                    <text x="302" y="192" textAnchor="middle" fill="#DCEFE6" fontSize="11" fontWeight="600">Verified NGO</text>
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-mint/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-darktext mb-3">
              How It Works
            </h2>
            <p className="text-gray-600">4 simple steps from surplus to community impact</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card-2d text-center animate-fade-in stagger-1 group">
              <div className="w-14 h-14 bg-fresh/10 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-transform group-hover:scale-110 group-hover:rotate-3">
                <Heart className="w-7 h-7 text-fresh" />
              </div>
              <h3 className="text-lg font-heading font-semibold text-darktext mb-1">1. List Surplus</h3>
              <p className="text-sm text-gray-600">Donors post meals with pickup deadline</p>
            </div>

            <div className="card-2d text-center animate-fade-in stagger-2 group">
              <div className="w-14 h-14 bg-fresh/10 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-transform group-hover:scale-110 group-hover:rotate-3">
                <Leaf className="w-7 h-7 text-fresh" />
              </div>
              <h3 className="text-lg font-heading font-semibold text-darktext mb-1">2. Smart Match</h3>
              <p className="text-sm text-gray-600">Ranked NGOs receive partial or full offers</p>
            </div>

            <div className="card-2d text-center animate-fade-in stagger-3 group">
              <div className="w-14 h-14 bg-amber/10 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-transform group-hover:scale-110 group-hover:rotate-3">
                <Users className="w-7 h-7 text-amber" />
              </div>
              <h3 className="text-lg font-heading font-semibold text-darktext mb-1">3. Volunteer Pickup</h3>
              <p className="text-sm text-gray-600">Safety check & live pickup confirmation</p>
            </div>

            <div className="card-2d text-center animate-fade-in stagger-4 group">
              <div className="w-14 h-14 bg-forest/10 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-transform group-hover:scale-110 group-hover:rotate-3">
                <TrendingUp className="w-7 h-7 text-forest" />
              </div>
              <h3 className="text-lg font-heading font-semibold text-darktext mb-1">4. Verified Impact</h3>
              <p className="text-sm text-gray-600">Code-verified handover & audit trail</p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Stakeholders */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-darktext mb-3">
              Built for Every Role
            </h2>
            <p className="text-gray-600">Dedicated 2D dashboards for all 4 stakeholders</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card-2d border-t-4 border-fresh">
              <h3 className="text-lg font-heading font-semibold text-darktext mb-3">🍽️ Donors</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />List surplus food</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Offer to matched NGOs</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Track live impact</li>
              </ul>
            </div>

            <div className="card-2d border-t-4 border-forest">
              <h3 className="text-lg font-heading font-semibold text-darktext mb-3">🏢 NGOs</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Publish meal demands</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Claim partial/full food</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Track deliveries</li>
              </ul>
            </div>

            <div className="card-2d border-t-4 border-amber">
              <h3 className="text-lg font-heading font-semibold text-darktext mb-3">🚗 Volunteers</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Accept nearby tasks</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Log safety checks</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Verify with code</li>
              </ul>
            </div>

            <div className="card-2d border-t-4 border-coral">
              <h3 className="text-lg font-heading font-semibold text-darktext mb-3">⚙️ Admins</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Verify organizations</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Reassign failed pickups</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-fresh flex-shrink-0" />Audit safety & impact</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Statistics */}
      <section id="impact" className="py-16 bg-offwhite">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-darktext mb-2">
              Real-Time Impact
            </h2>
            <p className="text-gray-600">Live verified numbers from our platform</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="card-2d text-center animate-fade-in stagger-1">
              <div className="text-4xl md:text-5xl font-heading font-bold text-fresh mb-2">
                {impactStats.meals_rescued.toLocaleString()}
              </div>
              <div className="text-sm text-gray-600 font-medium">Meals Rescued</div>
            </div>
            <div className="card-2d text-center animate-fade-in stagger-2">
              <div className="text-4xl md:text-5xl font-heading font-bold text-forest mb-2">
                {impactStats.active_donors.toLocaleString()}
              </div>
              <div className="text-sm text-gray-600 font-medium">Active Donors</div>
            </div>
            <div className="card-2d text-center animate-fade-in stagger-3">
              <div className="text-4xl md:text-5xl font-heading font-bold text-amber mb-2">
                {impactStats.verified_ngos.toLocaleString()}
              </div>
              <div className="text-sm text-gray-600 font-medium">Verified NGOs</div>
            </div>
            <div className="card-2d text-center animate-fade-in stagger-4">
              <div className="text-4xl md:text-5xl font-heading font-bold text-coral mb-2">
                {impactStats.active_volunteers.toLocaleString()}
              </div>
              <div className="text-sm text-gray-600 font-medium">Active Volunteers</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-forest to-fresh">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
            Ready to Make an Impact?
          </h2>
          <p className="text-lg text-mint mb-8">
            Join Saliera Solutions and help turn surplus food into nourishment.
          </p>
          <Link to="/register" className="btn bg-white text-forest hover:bg-mint inline-flex items-center gap-2 text-lg px-8 py-3 font-semibold shadow-lg">
            Get Started Today <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-forest text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="Saliera Solutions" className="h-8 w-8" />
            <span className="text-lg font-heading font-bold">Saliera Solutions</span>
          </div>
          <p className="text-mint text-sm">Rescue More. Waste Less. Feed More.</p>
          <div className="flex gap-6 text-sm text-mint">
            <Link to="/login" className="hover:text-white transition">Login</Link>
            <Link to="/register" className="hover:text-white transition">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
