import { Box, Typography, Table, TableBody, TableCell, TableHead, TableRow, Chip, Alert } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import api from '../../api/client'

export default function ArtistSales() {
  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['my-sales'],
    queryFn: () => api.get('/artists/me/sales').then((r) => r.data),
  })

  const total = sales.reduce((sum: number, s: any) => sum + s.amount, 0)

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>Sales History</Typography>
      {sales.length > 0 && (
        <Typography variant="h6" color="primary.main" fontWeight={700} gutterBottom>
          Total Earnings: ${total.toLocaleString()}
        </Typography>
      )}
      {isLoading ? (
        <Typography>Loading...</Typography>
      ) : sales.length === 0 ? (
        <Alert severity="info">No completed sales yet.</Alert>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Order #</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Date</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sales.map((s: any) => (
              <TableRow key={s.id}>
                <TableCell>#{s.id}</TableCell>
                <TableCell>${s.amount.toLocaleString()}</TableCell>
                <TableCell>
                  <Chip label={s.status} color={s.status === 'paid' ? 'success' : 'warning'} size="small" />
                </TableCell>
                <TableCell>{format(new Date(s.created_at), 'MMM d, yyyy')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  )
}
