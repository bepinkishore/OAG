import { Box, Typography, Table, TableBody, TableCell, TableHead, TableRow, Chip } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import { format } from 'date-fns'

export default function AdminAuditLog() {
  const { data } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => api.get('/admin/audit-logs').then((r) => r.data),
  })

  const actionColor: any = { approve: 'success', reject: 'error', close: 'warning' }

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Audit Log ({data?.total || 0} entries)
      </Typography>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Time</TableCell>
            <TableCell>Actor</TableCell>
            <TableCell>Action</TableCell>
            <TableCell>Entity</TableCell>
            <TableCell>Entity ID</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data?.items?.map((log: any) => (
            <TableRow key={log.id}>
              <TableCell>{format(new Date(log.timestamp), 'MMM d, yyyy HH:mm')}</TableCell>
              <TableCell>{log.actor}</TableCell>
              <TableCell>
                <Chip label={log.action} color={actionColor[log.action] || 'default'} size="small" />
              </TableCell>
              <TableCell>{log.entity}</TableCell>
              <TableCell>{log.entity_id}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}
