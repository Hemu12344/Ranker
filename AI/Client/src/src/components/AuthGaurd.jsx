import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/authState'

export default function AuthGuard() {
const { isAuthenticated, loading } = useAuth()
const location = useLocation()

if (loading) {
return (
<div className="flex min-h-screen items-center justify-center bg-[#080b14] text-white">
<div className="text-center">
<div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
<p className="text-sm text-slate-400">Loading your workspace...</p>
</div>
</div>
)
}

if (!isAuthenticated) {
return <Navigate to="/login" replace state={{ from: location }} />
}

return <Outlet />
}