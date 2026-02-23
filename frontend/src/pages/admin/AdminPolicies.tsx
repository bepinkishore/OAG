import { useState, useEffect } from 'react'
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert, Stack, Divider
} from '@mui/material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'

export default function AdminPolicies() {
  const qc = useQueryClient()
  const [cap, setCap] = useState('')
  const [success, setSuccess] = useState('')

  const { data: policies = [] } = useQuery({
    queryKey: ['policies'],
    queryFn: () => api.get('/admin/policies').then((r) => r.data),
  })

  useEffect(() => {
    const policy = policies.find((p: any) => p.key === 'daily_bid_cap')
    if (policy) setCap(policy.value)
  }, [policies])

  const update = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      api.put(`/admin/policies/${key}`, { value }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['policies'] })
      setSuccess('Policy updated successfully')
      setTimeout(() => setSuccess(''), 3000)
    },
  })

  return (
    <Box maxWidth={600}>
      <Typography variant="h5" fontWeight={700} gutterBottom>System Policies</Typography>
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Card>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={600} gutterBottom>Bidding Policy</Typography>
          <Divider sx={{ mb: 3 }} />
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Set the maximum number of bids a collector can place per day. Default is 5.
          </Typography>
          <Stack direction="row" spacing={2} alignItems="flex-end" mt={2}>
            <TextField
              label="Daily Bid Cap"
              type="number"
              value={cap}
              onChange={(e) => setCap(e.target.value)}
              inputProps={{ min: 1, max: 100 }}
              helperText="Max bids per collector per day"
              sx={{ width: 200 }}
            />
            <Button
              variant="contained"
              onClick={() => update.mutate({ key: 'daily_bid_cap', value: cap })}
              disabled={update.isPending || !cap}
              sx={{ mb: 3 }}
            >
              Update
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}
