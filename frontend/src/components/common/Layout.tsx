import { useState } from 'react'
import { Outlet, useNavigate, Link as RouterLink } from 'react-router-dom'
import {
  AppBar, Toolbar, Typography, Button, Box, Container,
  IconButton, Menu, MenuItem, Avatar, Divider, Drawer,
  List, ListItem, ListItemButton, ListItemText, useMediaQuery, useTheme
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import PaletteIcon from '@mui/icons-material/Palette'
import { useAuthStore } from '../../store/authStore'
import api from '../../api/client'

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const handleLogout = async () => {
    try { await api.post('/auth/logout') } catch { }
    logout()
    navigate('/')
    setAnchorEl(null)
  }

  const navLinks = [
    { label: 'Gallery', to: '/artworks' },
    { label: 'Live Auctions', to: '/artworks?live=true' },
  ]

  const roleLinks = user?.role === 'admin'
    ? [
        { label: 'Admin Dashboard', to: '/admin' },
        { label: 'Approvals', to: '/admin/approvals' },
        { label: 'Categories', to: '/admin/categories' },
        { label: 'Policies', to: '/admin/policies' },
        { label: 'Audit Log', to: '/admin/audit' },
      ]
    : user?.role === 'artist'
    ? [
        { label: 'My Inventory', to: '/artist' },
        { label: 'Submit Artwork', to: '/artist/submit' },
        { label: 'Sales History', to: '/artist/sales' },
      ]
    : user?.role === 'collector'
    ? [
        { label: 'My Bids', to: '/me/bids' },
        { label: 'My Orders', to: '/me/orders' },
      ]
    : []

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'white', color: 'text.primary' }}>
        <Toolbar>
          {isMobile && (
            <IconButton edge="start" onClick={() => setDrawerOpen(true)} sx={{ mr: 1 }}>
              <MenuIcon />
            </IconButton>
          )}
          <PaletteIcon sx={{ color: 'primary.main', mr: 1 }} />
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            sx={{ fontWeight: 800, color: 'primary.main', textDecoration: 'none', flexGrow: isMobile ? 1 : 0, mr: 3 }}
          >
            OAG
          </Typography>

          {!isMobile && (
            <Box sx={{ display: 'flex', gap: 1, flexGrow: 1 }}>
              {navLinks.map((l) => (
                <Button key={l.to} component={RouterLink} to={l.to} color="inherit" size="small">
                  {l.label}
                </Button>
              ))}
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            {!user ? (
              <>
                <Button component={RouterLink} to="/login" variant="outlined" size="small">Sign In</Button>
                <Button component={RouterLink} to="/register" variant="contained" size="small">Register</Button>
              </>
            ) : (
              <>
                <Typography variant="body2" sx={{ mr: 1, display: { xs: 'none', sm: 'block' } }}>
                  {user.full_name}
                </Typography>
                <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small">
                  <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>
                    {user.full_name[0]}
                  </Avatar>
                </IconButton>
                <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
                  {roleLinks.map((l) => (
                    <MenuItem key={l.to} component={RouterLink} to={l.to} onClick={() => setAnchorEl(null)}>
                      {l.label}
                    </MenuItem>
                  ))}
                  {roleLinks.length > 0 && <Divider />}
                  <MenuItem onClick={handleLogout}>Logout</MenuItem>
                </Menu>
              </>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 250, pt: 2 }}>
          <List>
            {[...navLinks, ...roleLinks].map((l) => (
              <ListItem key={l.to} disablePadding>
                <ListItemButton component={RouterLink} to={l.to} onClick={() => setDrawerOpen(false)}>
                  <ListItemText primary={l.label} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Box>
      </Drawer>

      <Container maxWidth="xl" sx={{ flex: 1, py: 3 }}>
        <Outlet />
      </Container>

      <Box component="footer" sx={{ bgcolor: 'primary.main', color: 'white', py: 3, mt: 4 }}>
        <Container maxWidth="xl">
          <Typography variant="body2" align="center">
            © 2026 Online Arts Gallery — Connecting Artists & Collectors
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
