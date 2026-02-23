import { useState } from 'react'
import {
  Box, Typography, Grid, Card, CardMedia, CardContent, CardActions,
  Button, Chip, Stack, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, Tabs, Tab
} from '@mui/material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'

export default function AdminApprovals() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('pending')
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectId, setRejectId] = useState<number | null>(null)
  const [reason, setReason] = useState('')

  const { data } = useQuery({
    queryKey: ['admin-artworks', tab],
    queryFn: () => api.get('/admin/artworks', { params: { status: tab, page_size: 50 } }).then((r) => r.data),
  })

  const approve = useMutation({
    mutationFn: (id: number) => api.post(`/admin/artworks/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-artworks'] }),
  })

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      api.post(`/admin/artworks/${id}/reject`, null, { params: { reason } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-artworks'] })
      setRejectOpen(false)
      setReason('')
    },
  })

  const statusColor: any = { pending: 'warning', approved: 'success', rejected: 'error' }

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>Artwork Approvals</Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Pending" value="pending" />
        <Tab label="Approved" value="approved" />
        <Tab label="Rejected" value="rejected" />
      </Tabs>

      {data?.items?.length === 0 && (
        <Alert severity="info">No artworks in this queue.</Alert>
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
                  <Typography variant="subtitle1" fontWeight={600}>{art.title}</Typography>
                  <Chip label={art.status} color={statusColor[art.status]} size="small" />
                </Stack>
                <Typography variant="body2" color="text.secondary">by {art.artist?.full_name}</Typography>
                <Typography variant="body2">Starting: ${art.starting_price?.toLocaleString()}</Typography>
                {art.rejection_reason && (
                  <Typography variant="body2" color="error.main" mt={1}>
                    Reason: {art.rejection_reason}
                  </Typography>
                )}
              </CardContent>
              {art.status === 'pending' && (
                <CardActions>
                  <Button
                    variant="contained"
                    color="success"
                    size="small"
                    onClick={() => approve.mutate(art.id)}
                    disabled={approve.isPending}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    onClick={() => { setRejectId(art.id); setRejectOpen(true) }}
                  >
                    Reject
                  </Button>
                </CardActions>
              )}
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={rejectOpen} onClose={() => setRejectOpen(false)}>
        <DialogTitle>Reject Artwork</DialogTitle>
        <DialogContent>
          <TextField
            label="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            fullWidth
            multiline
            rows={3}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => rejectId && reject.mutate({ id: rejectId, reason })}
          >
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
