import { Link as RouterLink } from 'react-router-dom'
import { Box, Typography, Grid, Card, CardContent, CardActionArea, Button } from '@mui/material'
import CategoryIcon from '@mui/icons-material/Category'
import ApprovalIcon from '@mui/icons-material/Approval'
import PolicyIcon from '@mui/icons-material/Policy'
import HistoryIcon from '@mui/icons-material/History'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'

export default function AdminDashboard() {
  const { data: pending } = useQuery({
    queryKey: ['admin-pending-count'],
    queryFn: () => api.get('/admin/artworks?status=pending&page_size=1').then((r) => r.data.total),
  })

  const tiles = [
    { label: 'Artwork Approvals', to: '/admin/approvals', icon: <ApprovalIcon sx={{ fontSize: 48, color: 'warning.main' }} />, badge: pending },
    { label: 'Categories', to: '/admin/categories', icon: <CategoryIcon sx={{ fontSize: 48, color: 'primary.main' }} /> },
    { label: 'Policies', to: '/admin/policies', icon: <PolicyIcon sx={{ fontSize: 48, color: 'success.main' }} /> },
    { label: 'Audit Log', to: '/admin/audit', icon: <HistoryIcon sx={{ fontSize: 48, color: 'secondary.main' }} /> },
  ]

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>Admin Dashboard</Typography>
      <Grid container spacing={3}>
        {tiles.map((t) => (
          <Grid item xs={12} sm={6} md={3} key={t.to}>
            <Card>
              <CardActionArea component={RouterLink} to={t.to} sx={{ p: 3, textAlign: 'center' }}>
                {t.icon}
                <Typography variant="h6" fontWeight={600} mt={1}>{t.label}</Typography>
                {t.badge > 0 && (
                  <Typography variant="body2" color="warning.main" fontWeight={700}>
                    {t.badge} pending
                  </Typography>
                )}
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}
