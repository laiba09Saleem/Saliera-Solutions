import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { Providers } from './providers'
import { isSupabaseConfigured } from '@/lib/supabase'

function App() {
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-offwhite flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center space-y-4">
          <img src="/logo.svg" alt="Saliera Solutions" className="h-12 w-12 mx-auto" />
          <h1 className="text-xl font-heading font-bold text-darktext">Configuration Required</h1>
          <p className="text-sm text-gray-600">
            Supabase environment variables (<code className="bg-gray-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> and{' '}
            <code className="bg-gray-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code>) are missing.
          </p>
          <p className="text-xs text-gray-500">
            Add them in your Vercel Project Settings → Environment Variables, then redeploy.
          </p>
        </div>
      </div>
    )
  }

  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  )
}

export default App
