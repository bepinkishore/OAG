import { useState } from 'react'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import {
  Box, Card, CardContent, Typography, TextField, Button, Alert,
  Stack, ToggleButton, ToggleButtonGroup
} from '@mui/material'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<'collector' | 'artist'>('collector')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/auth/register', { email, password, full_name: fullName, role })
      const { data: token } = await api.post('/auth/login', { email, password })
      const { data: me } = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token.access_token}` },
      })
      setAuth(me, token.access_token)
      navigate(role === 'artist' ? '/artist' : '/')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', mt: 4 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" fontWeight={700} gutterBottom>Create Account</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Join the Online Arts Gallery community
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="body2" fontWeight={600} gutterBottom>I am a...</Typography>
                <ToggleButtonGroup value={role} exclusive onChange={(_, v) => v && setRole(v)} fullWidth>
                  <ToggleButton value="collector">Art Collector</ToggleButton>
                  <ToggleButton value="artist">Artist</ToggleButton>
                </ToggleButtonGroup>
              </Box>
              <TextField label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required fullWidth />
              <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth />
              <TextField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
                helperText="Minimum 8 characters"
              />
              <Button type="submit" variant="contained" size="large" fullWidth disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </Button>
            </Stack>
          </form>
          <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
            Already have an account?{' '}
            <RouterLink to="/login" style={{ color: 'inherit', fontWeight: 600 }}>Sign in</RouterLink>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  )
}
