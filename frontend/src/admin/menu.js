// Sidebar structure. `badge` names a count calculated in AdminLayout.
export const ADMIN_MENU = [
  { items: [{ label: 'Dashboard', path: '/admin', icon: 'dashboard' }] },
  {
    section: 'News Management',
    items: [
      { label: 'All News', path: '/admin/news', icon: 'news' },
      { label: 'Publish News', path: '/admin/news/new', icon: 'add' },
      { label: 'Comments', path: '/admin/comments', icon: 'chat' },
      { label: 'E-Paper', path: '/admin/epaper', icon: 'paper' },
    ],
  },
  {
    section: 'Zone Management',
    items: [
      { label: 'Zone Setup', path: '/admin/zones', icon: 'pin' },
      { label: 'Add Zone', path: '/admin/zones/new', icon: 'add' },
      { label: 'All Zones Map', path: '/admin/zones/map', icon: 'map' },
    ],
  },
  {
    section: 'User Management',
    items: [{ label: 'Users', path: '/admin/users', icon: 'user', badge: 'users' }],
  },
  {
    section: 'Reporter Management',
    items: [
      { label: 'News Approvals', path: '/admin/approvals', icon: 'check', badge: 'approvals' },
      { label: 'Reporters', path: '/admin/reporters', icon: 'users', badge: 'reporters' },
    ],
  },
  {
    section: 'Wallet & Payments',
    items: [{ label: 'Wallet & Payouts', path: '/admin/payments', icon: 'rupee', badge: 'withdrawals' }],
  },
  {
    section: 'App Management',
    items: [
      { label: 'Notifications', path: '/admin/notifications', icon: 'bell' },
      { label: 'Languages', path: '/admin/languages', icon: 'globe' },
      { label: 'Contact Messages', path: '/admin/messages', icon: 'mail' },
    ],
  },
]
