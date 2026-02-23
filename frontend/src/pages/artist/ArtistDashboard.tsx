import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Box, Typography, Button, Grid, Card, CardMedia, CardContent, CardActions,
  Chip, Stack, Alert, IconButton, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'

const STATUS_COLOR: any = {
  pending: 'warning', approved: 'success', rejected: 'error',
  active: 'info', sold: 'default', unsold: 'default',
}

export default function ArtistDashboard() {
  const qc = useQueryClient()
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const { data } = useQuery({
    queryKey: ['my-artworks'],
    queryFn: () => api.get('/artists/me/artworks', { params: { page_size: 50 } }).then((r) => r.data),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/artists/me/artworks/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-artworks'] }); setDeleteId(null) },
  })

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h5" fontWeight={700}>My Inventory</Typography>
          <Typography variant="body2" color="text.secondary">{data?.total || 0} artworks</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} component={RouterLink} to="/artist/submit">
          Submit Artwork
        </Button>
      </Stack>

      {data?.items?.length === 0 && (
        <Alert severity="info">
          You haven't submitted any artworks yet.{' '}
          <RouterLink to="/artist/submit">Submit your first artwork!</RouterLink>
        </Alert>
      )}

      <Grid container spacing={3}>
        {data?.items?.map((art: any) => (
          <Grid item xs={12} sm={6} md={4} key={art.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardMedia
                component="img"
                height="180"
                image={art.image_keys?.[0] ? `/uploads/${art.image_keys[0]}` : `https://picsum.photos/seed/${art.id}/400/180`}
                alt={art.title}
                sx={{ objectFit: 'cover' }}
              />
              <CardContent sx={{ flex: 1 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="start">
                  <Typography variant="subtitle1" fontWeight={600} noWrap>{art.title}</Typography>
                  <Chip label={art.status} color={STATUS_COLOR[art.status]} size="small" />
                </Stack>
                <Typography variant="body2" color="text.secondary">{art.medium} • {art.year}</Typography>
                <Typography variant="body2" fontWeight={600} mt={1}>
                  ${art.starting_price?.toLocaleString()}
                </Typography>
                {art.rejection_reason && (
                  <Typography variant="caption" color="error.main">
                    Rejected: {art.rejection_reason}
                  </Typography>
                )}
              </CardContent>
              <CardActions>
                {['pending', 'rejected'].includes(art.status) && (
                  <IconButton size="small" component={RouterLink} to={`/artist/submit?edit=${art.id}`}>
                    <EditIcon />
                  </IconButton>
                )}
                {['pending', 'rejected', 'unsold'].includes(art.status) && (
                  <IconButton size="small" color="error" onClick={() => setDeleteId(art.id)}>
                    <DeleteIcon />
                  </IconButton>
                )}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)}>
        <DialogTitle>Delete Artwork?</DialogTitle>
        <DialogContent>This action cannot be undone.</DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={() => deleteId && del.mutate(deleteId)}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
