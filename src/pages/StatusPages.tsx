export function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-offwhite flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-4xl font-heading font-bold text-coral mb-4">Unauthorized</h1>
        <p className="text-gray-600 mb-6">You don&apos;t have permission to access this page.</p>
        <a href="/" className="btn btn-primary">Go to Home</a>
      </div>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-offwhite flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-4xl font-heading font-bold text-darktext mb-4">Page Not Found</h1>
        <p className="text-gray-600 mb-6">The page you&apos;re looking for doesn&apos;t exist.</p>
        <a href="/" className="btn btn-primary">Go to Home</a>
      </div>
    </div>
  )
}
