import { Link as RouterLink } from 'react-router-dom'
import { Box, Typography, Button, Grid, Card, CardMedia, CardContent, Chip, Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import api from '../api/client'
import GavelIcon from '@mui/icons-material/Gavel'
import BrushIcon from '@mui/icons-material/Brush'
import SecurityIcon from '@mui/icons-material/Security'

export default function HomePage() {
  const { data: auctions } = useQuery({
    queryKey: ['auctions-live'],
    queryFn: () => api.get('/auctions').then((r) => r.data),
  })

  return (
    <Box>
      {/* Hero */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #1a237e 0%, #283593 60%, #3949ab 100%)',
          borderRadius: 4,
          p: { xs: 4, md: 8 },
          mb: 6,
          color: 'white',
          textAlign: 'center',
        }}
      >
        <Typography variant="h3" fontWeight={800} gutterBottom>
          Discover & Collect Exceptional Art
        </Typography>
        <Typography variant="h6" sx={{ opacity: 0.85, mb: 4, maxWidth: 600, mx: 'auto' }}>
          Join thousands of collectors bidding on curated artworks from talented artists worldwide.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
          <Button
            component={RouterLink}
            to="/artworks"
            variant="contained"
            size="large"
            sx={{ bgcolor: 'white', color: 'primary.main', '&:hover': { bgcolor: 'grey.100' } }}
          >
            Browse Gallery
          </Button>
          <Button
            component={RouterLink}
            to="/register"
            variant="outlined"
            size="large"
            sx={{ color: 'white', borderColor: 'white', '&:hover': { borderColor: 'grey.300' } }}
          >
            Start Bidding
          </Button>
        </Stack>
      </Box>

      {/* Features */}
      <Grid container spacing={3} sx={{ mb: 6 }}>
        {[
          { icon: <GavelIcon sx={{ fontSize: 40, color: 'primary.main' }} />, title: 'Live Auctions', desc: 'Real-time bidding with WebSocket updates. Never miss a bid.' },
          { icon: <BrushIcon sx={{ fontSize: 40, color: 'secondary.main' }} />, title: 'Curated Art', desc: 'Every artwork reviewed and approved by our expert team.' },
          { icon: <SecurityIcon sx={{ fontSize: 40, color: 'success.main' }} />, title: 'Secure Payments', desc: 'Powered by Stripe. Your transactions are safe and protected.' },
        ].map((f) => (
          <Grid item xs={12} md={4} key={f.title}>
            <Card sx={{ p: 3, textAlign: 'center', height: '100%' }}>
              <Box sx={{ mb: 2 }}>{f.icon}</Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>{f.title}</Typography>
              <Typography variant="body2" color="text.secondary">{f.desc}</Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Live Auctions */}
      {auctions && auctions.length > 0 && (
        <>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            🔴 Live Auctions
          </Typography>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {auctions.slice(0, 6).map((a: any) => (
              <Grid item xs={12} sm={6} md={4} key={a.id}>
                <Card sx={{ cursor: 'pointer', '&:hover': { transform: 'translateY(-4px)', transition: 'transform 0.2s' } }}>
                  <CardMedia
                    component="img"
                    height="200"
                    image={a.artwork.image_keys?.[0] ? `/uploads/${a.artwork.image_keys[0]}` : 'https://via.placeholder.com/400x200?text=Artwork'}
                    alt={a.artwork.title}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Typography variant="subtitle1" fontWeight={600}>{a.artwork.title}</Typography>
                      <Chip label="LIVE" color="error" size="small" />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {a.artwork.category?.name}
                    </Typography>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mt={1}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Current Bid</Typography>
                        <Typography variant="h6" color="primary.main" fontWeight={700}>
                          ${(a.current_price || a.artwork.starting_price).toLocaleString()}
                        </Typography>
                      </Box>
                      <Button
                        component={RouterLink}
                        to={`/live/${a.id}`}
                        variant="contained"
                        size="small"
                      >
                        Bid Now
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
          <Box textAlign="center">
            <Button component={RouterLink} to="/artworks" variant="outlined" size="large">
              View All Artworks
            </Button>
          </Box>
        </>
      )}

      {(!auctions || auctions.length === 0) && (
        <Box textAlign="center" py={6}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No live auctions at the moment.
          </Typography>
          <Button component={RouterLink} to="/artworks" variant="contained" size="large" sx={{ mt: 2 }}>
            Browse Gallery
          </Button>
        </Box>
      )}
    </Box>
  )
}
