import {
  HelpCircleIcon,
  LinkCircleIcon,
  Notification03Icon,
  PaintBrushIcon,
  UserAccountIcon,
} from '@hugeicons/core-free-icons'

import type { SiteConfig } from '@/types'

export const siteConfig: SiteConfig = {
  name: 'Opencom',
  description:
    'A self-hosted, open-source alternative to Discord and TeamSpeak. Communities run their own servers, and users connect through the Opencom client.',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  auth: {
    requireEmailConfirmation: true,
    genericLoginType: 'emailOTP',
    disableRegistration: false,
  },

  logo: {
    full: '/assets/logo.svg',
    icon: '/assets/logo-icon.svg',
  },

  nav: [
    { label: 'Features', href: '/#features' },
    { label: 'Docs', href: '/docs' },
  ],

  footer: {
    categories: [
      {
        label: 'Product',
        items: [
          { label: 'Features', href: '/#features' },
          { label: 'Docs', href: '/docs' },
          { label: 'Sign In', href: '/login' },
          { label: 'Create Account', href: '/register' },
        ],
      },
      {
        label: 'Project',
        items: [
          { label: 'GitHub', href: 'https://github.com/Arevo-Digital/opencom' },
          { label: 'Issues', href: 'https://github.com/Arevo-Digital/opencom/issues' },
          { label: 'Client Docs', href: '/docs' },
          { label: 'README', href: 'https://github.com/Arevo-Digital/opencom#readme' },
        ],
      },
      {
        label: 'Legal',
        items: [
          { label: 'Terms of Service', href: '/tos' },
          { label: 'Privacy Policy', href: '/privacy' },
        ],
      },
    ],
    socials: [
      { platform: 'github', href: 'https://github.com/Arevo-Digital/opencom' },
    ],
  },

  dashboard: {
    sidebar: {
      items: [],
      utilities: [{ title: 'Help & Support', href: '/help', icon: HelpCircleIcon }],
    },
    settings: [
      {
        label: 'General',
        items: [
          { id: 'account', label: 'Account', icon: UserAccountIcon },
          { id: 'appearance', label: 'Appearance', icon: PaintBrushIcon },
          { id: 'connections', label: 'Connections', icon: LinkCircleIcon },
          { id: 'notifications', label: 'Notifications', icon: Notification03Icon },
        ],
      },
    ],
  },
}
