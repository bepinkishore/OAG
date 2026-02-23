import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Typography, Grid, Card, CardMedia, CardContent, CardActions,
  Button, TextField, MenuItem, Select, FormControl, InputLabel,
  Chip, Stack, Pagination, InputAdornment
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useQuery } from '@tanstack/react-query'
import api from '../api/client'

export default function ArtworksPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [categoryId, setCategoryId] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('created_at')

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['artworks', page, categoryId, sort],
    queryFn: () =>
      api.get('/artworks', { params: { page, page_size: 12, categoryId: categoryId || undefined, sort } })
        .then((r) => r.data),
  })

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>Art Gallery</Typography>

      {/* Filters */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={4}>
        <TextField
          placeholder="Search artworks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
          sx={{ flex: 1 }}
          size="small"
        />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Category</InputLabel>
          <Select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1) }} label="Category">
            <MenuItem value="">All Categories</MenuItem>
            {categories?.map((c: any) => (
              <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Sort By</InputLabel>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} label="Sort By">
            <MenuItem value="created_at">Newest</MenuItem>
            <MenuItem value="starting_price">Price: Low to High</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {isLoading ? (
        <Typography>Loading artworks...</Typography>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {data?.total || 0} artworks found
          </Typography>
          <Grid container spacing={3}>
            {data?.items?.filter((a: any) =>
              !search || a.title.toLowerCase().includes(search.toLowerCase())
            ).map((artwork: any) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={artwork.id}>
                <Card
                  sx={{ height: '100%', cursor: 'pointer', display: 'flex', flexDirection: 'column',
                    '&:hover': { transform: 'translateY(-4px)', transition: 'transform 0.2s' } }}
                  onClick={() => navigate(`/artworks/${artwork.id}`)}
                >
                  <CardMedia
                    component="img"
                    height="220"
                    image={artwork.image_keys?.[0] ? `/uploads/${artwork.image_keys[0]}` : `https://picsum.photos/seed/${artwork.id}/400/220`}
                    alt={artwork.title}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent sx={{ flex: 1 }}>
                    <Typography variant="subtitle1" fontWeight={600} gutterBottom noWrap>
                      {artwork.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {artwork.artist?.full_name}
                    </Typography>
                    {artwork.category && (
                      <Chip label={artwork.category.name} size="small" sx={{ mt: 1 }} />
                    )}
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2 }}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption" color="text.secondary">Starting bid</Typography>
                      <Typography variant="h6" color="primary.main" fontWeight={700}>
                        ${artwork.starting_price?.toLocaleString()}
                      </Typography>
                    </Box>
                    {artwork.auction && !artwork.auction.is_closed && (
                      <Chip label="LIVE" color="error" size="small" />
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>

          {data?.total_pages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={data.total_pages}
                page={page}
                onChange={(_, v) => setPage(v)}
                color="primary"
              />
            </Box>
          )}

          {data?.items?.length === 0 && (
            <Box textAlign="center" py={8}>
              <Typography color="text.secondary">No artworks found. Try adjusting your filters.</Typography>
            </Box>
          )}
        </>
      )}
    </Box>
  )
}
