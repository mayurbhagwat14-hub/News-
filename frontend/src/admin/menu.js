// Sidebar structure. `badge` names a count calculated in AdminLayout.
export const ADMIN_MENU = [
  { items: [{ label: 'Dashboard', path: '/admin', icon: 'dashboard' }] },
  {
    section: 'News Management',
    items: [
      { label: 'All News', path: '/admin/news', icon: 'news' },
      { label: 'Publish News', path: '/admin/news/new', icon: 'add' },
      { label: 'E-Paper', path: '/admin/epaper', icon: 'paper' },
    ],
  },
  {
    section: 'Reporter Management',
    items: [
      { label: 'News Approvals', path: '/admin/approvals', icon: 'check', badge: 'approvals' },
      { label: 'Reporters', path: '/admin/reporters', icon: 'users', badge: 'reporters' },
      { label: 'Payments', path: '/admin/payments', icon: 'rupee' },
    ],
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
