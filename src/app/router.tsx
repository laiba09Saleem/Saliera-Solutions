import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'

// Public pages
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'

// Donor pages
import { DonorDashboard } from '@/pages/donor/DonorDashboard'
import { CreateDonation } from '@/pages/donor/CreateDonation'
import { MyDonations } from '@/pages/donor/MyDonations'
import { DonationDetail } from '@/pages/donor/DonationDetail'
import { DonorImpact } from '@/pages/donor/DonorImpact'

// NGO pages
import { NgoDashboard } from '@/pages/ngo/NgoDashboard'

// Volunteer pages
import { VolunteerDashboard } from '@/pages/volunteer/VolunteerDashboard'

// Admin pages
import { AdminDashboard } from '@/pages/admin/AdminDashboard'

// Status pages
import { UnauthorizedPage, NotFoundPage } from '@/pages/StatusPages'

export const router = createBrowserRouter([
  // ── Public ──────────────────────────────────────────────
  { path: '/',           element: <LandingPage /> },
  { path: '/login',      element: <LoginPage /> },
  { path: '/register',   element: <RegisterPage /> },
  { path: '/unauthorized', element: <UnauthorizedPage /> },

  // ── Donor ───────────────────────────────────────────────
  {
    path: '/donor/dashboard',
    element: <ProtectedRoute allowedRoles={['donor']}><DonorDashboard /></ProtectedRoute>,
  },
  {
    path: '/donor/create',
    element: <ProtectedRoute allowedRoles={['donor']}><CreateDonation /></ProtectedRoute>,
  },
  {
    path: '/donor/donations',
    element: <ProtectedRoute allowedRoles={['donor']}><MyDonations /></ProtectedRoute>,
  },
  {
    path: '/donor/donation/:id',
    element: <ProtectedRoute allowedRoles={['donor']}><DonationDetail /></ProtectedRoute>,
  },
  {
    path: '/donor/impact',
    element: <ProtectedRoute allowedRoles={['donor']}><DonorImpact /></ProtectedRoute>,
  },

  // ── NGO ─────────────────────────────────────────────────
  {
    path: '/ngo/dashboard',
    element: <ProtectedRoute allowedRoles={['ngo']}><NgoDashboard /></ProtectedRoute>,
  },
  {
    path: '/ngo/donations',
    element: <ProtectedRoute allowedRoles={['ngo']}><NgoDashboard /></ProtectedRoute>,
  },
  {
    path: '/ngo/demands',
    element: <ProtectedRoute allowedRoles={['ngo']}><NgoDashboard /></ProtectedRoute>,
  },
  {
    path: '/ngo/accepted',
    element: <ProtectedRoute allowedRoles={['ngo']}><NgoDashboard /></ProtectedRoute>,
  },
  {
    path: '/ngo/history',
    element: <ProtectedRoute allowedRoles={['ngo']}><NgoDashboard /></ProtectedRoute>,
  },

  // ── Volunteer ────────────────────────────────────────────
  {
    path: '/volunteer/dashboard',
    element: <ProtectedRoute allowedRoles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>,
  },
  {
    path: '/volunteer/tasks',
    element: <ProtectedRoute allowedRoles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>,
  },
  {
    path: '/volunteer/assignments',
    element: <ProtectedRoute allowedRoles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>,
  },
  {
    path: '/volunteer/history',
    element: <ProtectedRoute allowedRoles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>,
  },

  // ── Admin ────────────────────────────────────────────────
  {
    path: '/admin/dashboard',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/donors',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/ngos',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/donations',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/assignments',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/failed',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/safety',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },
  {
    path: '/admin/impact',
    element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>,
  },

  // ── Fallback ─────────────────────────────────────────────
  { path: '/404', element: <NotFoundPage /> },
  { path: '*',    element: <Navigate to="/404" replace /> },
])
