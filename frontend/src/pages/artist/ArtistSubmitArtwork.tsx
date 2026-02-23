import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert,
  Stack, Grid, MenuItem, Select, FormControl, InputLabel
} from '@mui/material'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import { useQuery, useMutation } from '@tanstack/react-query'
import api from '../../api/client'

export default function ArtistSubmitArtwork() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '', description: '', medium: '', year: new Date().getFullYear(),
    dimensions: '', category_id: '', starting_price: '', reserve_price: '',
    auction_window_hours: 48,
  })
  const [imageKeys, setImageKeys] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  })

  const submit = useMutation({
    mutationFn: (data: any) => api.post('/artists/me/artworks', data),
    onSuccess: () => navigate('/artist'),
    onError: (err: any) => setError(err.response?.data?.detail || 'Failed to submit'),
  })

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await api.post('/artworks/upload-image', fd)
      setImageKeys((prev) => [...prev, data.key])
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    submit.mutate({
      ...form,
      year: Number(form.year),
      starting_price: parseFloat(form.starting_price),
      reserve_price: form.reserve_price ? parseFloat(form.reserve_price) : undefined,
      category_id: form.category_id ? Number(form.category_id) : undefined,
      image_keys: imageKeys,
    })
  }

  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <Box maxWidth={700} mx="auto">
      <Typography variant="h5" fontWeight={700} gutterBottom>Submit New Artwork</Typography>
      <Card>
        <CardContent sx={{ p: 4 }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField label="Title *" value={form.title} onChange={set('title')} required fullWidth />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Description"
                  value={form.description}
                  onChange={set('description')}
                  fullWidth
                  multiline
                  rows={3}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Medium" value={form.medium} onChange={set('medium')} fullWidth placeholder="Oil on canvas" />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Year" type="number" value={form.year} onChange={set('year')} fullWidth />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Dimensions" value={form.dimensions} onChange={set('dimensions')} fullWidth placeholder='24" x 36"' />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Category</InputLabel>
                  <Select value={form.category_id} onChange={set('category_id')} label="Category">
                    <MenuItem value="">None</MenuItem>
                    {categories.map((c: any) => (
                      <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Starting Price ($) *"
                  type="number"
                  value={form.starting_price}
                  onChange={set('starting_price')}
                  required
                  fullWidth
                  inputProps={{ min: 1, step: 0.01 }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Reserve Price ($)"
                  type="number"
                  value={form.reserve_price}
                  onChange={set('reserve_price')}
                  fullWidth
                  inputProps={{ min: 1, step: 0.01 }}
                  helperText="Min price to sell (optional)"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Auction Window (hours)"
                  type="number"
                  value={form.auction_window_hours}
                  onChange={set('auction_window_hours')}
                  fullWidth
                  inputProps={{ min: 1, max: 168 }}
                />
              </Grid>
              <Grid item xs={12}>
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CloudUploadIcon />}
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload Images (JPG/PNG, max 10MB)'}
                  <input type="file" hidden accept="image/jpeg,image/png" onChange={handleImageUpload} />
                </Button>
                {imageKeys.length > 0 && (
                  <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {imageKeys.map((k) => (
                      <Box
                        key={k}
                        component="img"
                        src={`/uploads/${k}`}
                        sx={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 1 }}
                      />
                    ))}
                  </Box>
                )}
              </Grid>
              <Grid item xs={12}>
                <Stack direction="row" spacing={2} justifyContent="flex-end">
                  <Button onClick={() => navigate('/artist')}>Cancel</Button>
                  <Button type="submit" variant="contained" size="large" disabled={submit.isPending}>
                    {submit.isPending ? 'Submitting...' : 'Submit for Review'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>
    </Box>
  )
}
