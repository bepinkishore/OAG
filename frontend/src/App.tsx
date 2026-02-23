import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material'
import { useAuthStore } from './store/authStore'

// Pages
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ArtworksPage from './pages/ArtworksPage'
import ArtworkDetailPage from './pages/ArtworkDetailPage'
import LiveAuctionPage from './pages/LiveAuctionPage'

// Admin
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCategories from './pages/admin/AdminCategories'
import AdminApprovals from './pages/admin/AdminApprovals'
import AdminPolicies from './pages/admin/AdminPolicies'
import AdminAuditLog from './pages/admin/AdminAuditLog'

// Artist
import ArtistDashboard from './pages/artist/ArtistDashboard'
import ArtistSubmitArtwork from './pages/artist/ArtistSubmitArtwork'
import ArtistSales from './pages/artist/ArtistSales'

// Collector
import CollectorBids from './pages/collector/CollectorBids'
import CollectorOrders from './pages/collector/CollectorOrders'

import Layout from './components/common/Layout'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
})

const theme = createTheme({
  palette: {
    primary: { main: '#1a237e' },
    secondary: { main: '#c62828' },
    background: { default: '#f5f5f5' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
  },
  components: {
    MuiCard: {
      styleOverrides: { root: { borderRadius: 12, boxShadow: '0 2px 16px rgba(0,0,0,0.08)' } },
    },
    MuiButton: {
      styleOverrides: { root: { borderRadius: 8, textTransform: 'none', fontWeight: 600 } },
    },
  },
})

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user } = useAuthStore()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/artworks" element={<ArtworksPage />} />
              <Route path="/artworks/:id" element={<ArtworkDetailPage />} />
              <Route path="/live/:auctionId" element={<LiveAuctionPage />} />

              {/* Admin */}
              <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/categories" element={<ProtectedRoute roles={['admin']}><AdminCategories /></ProtectedRoute>} />
              <Route path="/admin/approvals" element={<ProtectedRoute roles={['admin']}><AdminApprovals /></ProtectedRoute>} />
              <Route path="/admin/policies" element={<ProtectedRoute roles={['admin']}><AdminPolicies /></ProtectedRoute>} />
              <Route path="/admin/audit" element={<ProtectedRoute roles={['admin']}><AdminAuditLog /></ProtectedRoute>} />

              {/* Artist */}
              <Route path="/artist" element={<ProtectedRoute roles={['artist']}><ArtistDashboard /></ProtectedRoute>} />
              <Route path="/artist/submit" element={<ProtectedRoute roles={['artist']}><ArtistSubmitArtwork /></ProtectedRoute>} />
              <Route path="/artist/sales" element={<ProtectedRoute roles={['artist']}><ArtistSales /></ProtectedRoute>} />

              {/* Collector */}
              <Route path="/me/bids" element={<ProtectedRoute roles={['collector', 'admin']}><CollectorBids /></ProtectedRoute>} />
              <Route path="/me/orders" element={<ProtectedRoute roles={['collector', 'admin']}><CollectorOrders /></ProtectedRoute>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
