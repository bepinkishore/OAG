import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom'
import { Box, Typography, Grid, Card, CardContent, Button, Chip, Stack, Divider, Alert } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function ArtworkDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const { data: artwork, isLoading, error } = useQuery({
    queryKey: ['artwork', id],
    queryFn: () => api.get(`/artworks/${id}`).then((r) => r.data),
  })

  if (isLoading) return <Typography>Loading...</Typography>
  if (error || !artwork) return <Alert severity="error">Artwork not found</Alert>

  const hasLiveAuction = artwork.auction && !artwork.auction.is_closed

  return (
    <Box>
      <Grid container spacing={4}>
        <Grid item xs={12} md={7}>
          <Box
            component="img"
            src={artwork.image_keys?.[0] ? `/uploads/${artwork.image_keys[0]}` : `https://picsum.photos/seed/${artwork.id}/800/600`}
            alt={artwork.title}
            sx={{ width: '100%', borderRadius: 3, objectFit: 'cover', maxHeight: 500 }}
          />
        </Grid>
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} mb={2}>
                {artwork.category && <Chip label={artwork.category.name} size="small" />}
                {hasLiveAuction && <Chip label="LIVE AUCTION" color="error" size="small" />}
              </Stack>

              <Typography variant="h4" fontWeight={700} gutterBottom>{artwork.title}</Typography>
              <Typography variant="subtitle1" color="text.secondary" gutterBottom>
                by {artwork.artist?.full_name}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2} sx={{ mb: 2 }}>
                {[
                  { label: 'Medium', val: artwork.medium },
                  { label: 'Year', val: artwork.year },
                  { label: 'Dimensions', val: artwork.dimensions },
                ].filter((f) => f.val).map((f) => (
                  <Grid item xs={6} key={f.label}>
                    <Typography variant="caption" color="text.secondary">{f.label}</Typography>
                    <Typography variant="body2" fontWeight={500}>{f.val}</Typography>
                  </Grid>
                ))}
              </Grid>

              {artwork.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {artwork.description}
                </Typography>
              )}

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 3 }}>
                <Typography variant="caption" color="text.secondary">Starting Price</Typography>
                <Typography variant="h5" color="primary.main" fontWeight={700}>
                  ${artwork.starting_price?.toLocaleString()}
                </Typography>
              </Box>

              {hasLiveAuction ? (
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  component={RouterLink}
                  to={`/live/${artwork.auction.id}`}
                >
                  Join Live Auction
                </Button>
              ) : !user ? (
                <Button variant="outlined" size="large" fullWidth component={RouterLink} to="/login">
                  Sign In to Bid
                </Button>
              ) : (
                <Alert severity="info">This artwork is not currently in auction.</Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
