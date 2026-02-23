import { Box, Typography, Table, TableBody, TableCell, TableHead, TableRow, Chip, Alert, Button } from '@mui/material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import api from '../../api/client'

export default function CollectorOrders() {
  const qc = useQueryClient()
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/me/orders').then((r) => r.data),
  })

  const pay = useMutation({
    mutationFn: (orderId: number) => api.post('/payments/intent', null, { params: { order_id: orderId } }),
    onSuccess: (res) => {
      if (res.data.mock) qc.invalidateQueries({ queryKey: ['my-orders'] })
      else alert('Stripe integration – redirect to payment page')
    },
  })

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>My Orders</Typography>
      {isLoading ? (
        <Typography>Loading...</Typography>
      ) : orders.length === 0 ? (
        <Alert severity="info">No orders yet. Win an auction to create an order!</Alert>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Order #</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((order: any) => (
              <TableRow key={order.id}>
                <TableCell>#{order.id}</TableCell>
                <TableCell>${order.amount.toLocaleString()}</TableCell>
                <TableCell>
                  <Chip
                    label={order.status}
                    color={order.status === 'paid' ? 'success' : order.status === 'failed' ? 'error' : 'warning'}
                    size="small"
                  />
                </TableCell>
                <TableCell>{format(new Date(order.created_at), 'MMM d, yyyy')}</TableCell>
                <TableCell>
                  {order.status === 'pending' && (
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => pay.mutate(order.id)}
                      disabled={pay.isPending}
                    >
                      Pay Now
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  )
}
