import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import {
  Box, Typography, Grid, Card, CardContent, Button, TextField,
  Alert, Stack, Divider, Chip, List, ListItem, ListItemText, Badge
} from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function LiveAuctionPage() {
  const { auctionId } = useParams()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [bidAmount, setBidAmount] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  const { data: auction, refetch } = useQuery({
    queryKey: ['auction', auctionId],
    queryFn: () => api.get(`/auctions/${auctionId}`).then((r) => r.data),
    refetchInterval: 10000,
  })

  // WebSocket for live updates
  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(`${proto}://${window.location.host}/api/v1/ws/auction/${auctionId}`)
    wsRef.current = ws
    ws.onmessage = () => refetch()
    ws.onerror = () => {}
    return () => ws.close()
  }, [auctionId])

  const handleBid = async () => {
    setError('')
    setSuccess('')
    const amount = parseFloat(bidAmount)
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid bid amount')
      return
    }
    setLoading(true)
    try {
      await api.post('/bids', { auction_id: Number(auctionId), amount })
      setSuccess(`Bid of $${amount.toLocaleString()} placed successfully!`)
      setBidAmount('')
      refetch()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to place bid')
    } finally {
      setLoading(false)
    }
  }

  if (!auction) return <Typography>Loading auction...</Typography>

  const currentPrice = auction.current_price || auction.artwork?.starting_price || 0
  const endTime = new Date(auction.end_time)
  const isExpired = endTime < new Date() || auction.is_closed
  const minBid = currentPrice + 1

  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={700}>{auction.artwork?.title}</Typography>
        {!isExpired && <Chip label="🔴 LIVE" color="error" />}
        {isExpired && <Chip label="CLOSED" color="default" />}
      </Stack>

      <Grid container spacing={4}>
        <Grid item xs={12} md={7}>
          <Box
            component="img"
            src={auction.artwork?.image_keys?.[0] ? `/uploads/${auction.artwork.image_keys[0]}` : `https://picsum.photos/seed/${auctionId}/800/500`}
            alt={auction.artwork?.title}
            sx={{ width: '100%', borderRadius: 3, objectFit: 'cover', maxHeight: 450 }}
          />

          {/* Bid History */}
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Bid History ({auction.bids?.length || 0} bids)
              </Typography>
              <List dense>
                {(auction.bids || []).map((bid: any, i: number) => (
                  <ListItem key={bid.id} sx={{ bgcolor: i === 0 ? 'success.50' : 'inherit', borderRadius: 1 }}>
                    <ListItemText
                      primary={
                        <Stack direction="row" justifyContent="space-between">
                          <Typography variant="body2" fontWeight={i === 0 ? 700 : 400}>
                            {i === 0 && '👑 '}{bid.bidder_name}
                          </Typography>
                          <Typography variant="body2" fontWeight={700} color={i === 0 ? 'success.main' : 'inherit'}>
                            ${bid.amount.toLocaleString()}
                          </Typography>
                        </Stack>
                      }
                      secondary={formatDistanceToNow(new Date(bid.placed_at), { addSuffix: true })}
                    />
                  </ListItem>
                ))}
                {(!auction.bids || auction.bids.length === 0) && (
                  <ListItem><ListItemText primary="No bids yet. Be the first!" /></ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="caption" color="text.secondary">Current Bid</Typography>
              <Typography variant="h3" color="primary.main" fontWeight={800} gutterBottom>
                ${currentPrice.toLocaleString()}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Box mb={2}>
                <Typography variant="body2" color="text.secondary">
                  Ends: {endTime.toLocaleString()}
                </Typography>
                {!isExpired && (
                  <Typography variant="body2" color="error.main" fontWeight={600}>
                    Ending {formatDistanceToNow(endTime, { addSuffix: true })}
                  </Typography>
                )}
              </Box>

              {isExpired ? (
                <Alert severity="info">This auction has ended.</Alert>
              ) : !user ? (
                <Alert severity="warning">Please sign in to place a bid.</Alert>
              ) : (
                <Box>
                  {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                  {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                  <TextField
                    label="Your Bid ($)"
                    type="number"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    fullWidth
                    helperText={`Minimum bid: $${minBid.toLocaleString()}`}
                    inputProps={{ min: minBid, step: 1 }}
                    sx={{ mb: 2 }}
                  />
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={handleBid}
                    disabled={loading}
                  >
                    {loading ? 'Placing Bid...' : `Place Bid`}
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
