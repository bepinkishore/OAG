import { useState } from 'react'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { Box, Card, CardContent, Typography, TextField, Button, Alert, Stack } from '@mui/material'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data: token } = await api.post('/auth/login', { email, password })
      const { data: me } = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token.access_token}` },
      })
      setAuth(me, token.access_token)
      if (me.role === 'admin') navigate('/admin')
      else if (me.role === 'artist') navigate('/artist')
      else navigate('/')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', mt: 4 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" fontWeight={700} gutterBottom>Sign In</Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom mb={3}>
            Welcome back to the Online Arts Gallery
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth />
              <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth />
              <Button type="submit" variant="contained" size="large" fullWidth disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </Stack>
          </form>
          <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
            Don't have an account?{' '}
            <RouterLink to="/register" style={{ color: 'inherit', fontWeight: 600 }}>Register</RouterLink>
          </Typography>

          {/* Demo credentials */}
          <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>Demo Accounts</Typography>
            <Typography variant="caption" display="block" color="text.secondary">
              Admin: admin@oag.com / admin123
            </Typography>
            <Typography variant="caption" display="block" color="text.secondary">
              Artist: artist@oag.com / artist123
            </Typography>
            <Typography variant="caption" display="block" color="text.secondary">
              Collector: collector@oag.com / collector123
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
