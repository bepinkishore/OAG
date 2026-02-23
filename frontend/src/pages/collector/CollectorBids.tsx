import { Box, Typography, Table, TableBody, TableCell, TableHead, TableRow, Chip, Alert, Button } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import api from '../../api/client'

export default function CollectorBids() {
  const { data: bids = [], isLoading } = useQuery({
    queryKey: ['my-bids'],
    queryFn: () => api.get('/me/bids').then((r) => r.data),
  })

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>My Bids</Typography>
      {isLoading ? (
        <Typography>Loading...</Typography>
      ) : bids.length === 0 ? (
        <Alert severity="info">
          You haven't placed any bids yet.{' '}
          <RouterLink to="/artworks">Browse artworks</RouterLink>
        </Alert>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Auction</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {bids.map((bid: any) => (
              <TableRow key={bid.id}>
                <TableCell>Auction #{bid.auction_id}</TableCell>
                <TableCell>${bid.amount.toLocaleString()}</TableCell>
                <TableCell>{format(new Date(bid.placed_at), 'MMM d, yyyy HH:mm')}</TableCell>
                <TableCell>
                  <Button size="small" component={RouterLink} to={`/live/${bid.auction_id}`}>
                    View Auction
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  )
}
