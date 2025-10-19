import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Portfolio - Creative Developer & Designer',
  description: 'A showcase of innovative projects built with modern technologies. Explore web applications, mobile apps, APIs, and creative solutions.',
  keywords: ['portfolio', 'developer', 'designer', 'web development', 'mobile apps', 'projects'],
  authors: [{ name: 'Portfolio Owner' }],
  creator: 'Portfolio Owner',
  publisher: 'Portfolio Owner',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    title: 'Portfolio - Creative Developer & Designer',
    description: 'A showcase of innovative projects built with modern technologies. Explore web applications, mobile apps, APIs, and creative solutions.',
    siteName: 'Portfolio',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Portfolio - Creative Developer & Designer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Portfolio - Creative Developer & Designer',
    description: 'A showcase of innovative projects built with modern technologies.',
    images: ['/og-image.jpg'],
    creator: '@portfolio_handle',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  )
}