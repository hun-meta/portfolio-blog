import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import GitHubProvider from 'next-auth/providers/github'
import { query } from './db'

// Custom type for NextAuth user
interface ExtendedUser {
  id: string
  email?: string | null
  name?: string | null
  image?: string | null
  role?: string
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!user.email) {
        return false
      }

      // Check if user is an admin
      const adminUser = await queryOne(
        'SELECT id, email, is_active FROM admin_users WHERE email = $1 AND is_active = true',
        [user.email]
      )

      if (!adminUser) {
        console.warn(`Unauthorized sign-in attempt: ${user.email}`)
        return false
      }

      // Update last login
      await query(
        'UPDATE admin_users SET last_login = NOW(), login_count = login_count + 1 WHERE email = $1',
        [user.email]
      )

      return true
    },
    async jwt({ token, user, account }) {
      // Persist additional user info to token
      if (user) {
        token.user = {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      }
      return token
    },
    async session({ session, token }) {
      // Send additional user info to session
      if (token.user) {
        session.user = token.user as ExtendedUser
      }
      return session
    },
  },
  pages: {
    signIn: '/admin/auth/signin',
    error: '/admin/auth/error',
  },
  session: {
    strategy: 'jwt' as const,
    maxAge: 24 * 60 * 60, // 24 hours
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}

// Helper functions for auth
export async function isAdmin(email: string): Promise<boolean> {
  if (!email) return false

  const adminUser = await queryOne(
    'SELECT id FROM admin_users WHERE email = $1 AND is_active = true',
    [email]
  )

  return !!adminUser
}

export async function getAdminUser(email: string) {
  if (!email) return null

  return await queryOne(
    'SELECT id, email, name, avatar_url, is_active, last_login, created_at FROM admin_users WHERE email = $1 AND is_active = true',
    [email]
  )
}

export async function createAdminUser(email: string, name: string) {
  return await queryOne(
    'INSERT INTO admin_users (email, name, is_active) VALUES ($1, $2, true) RETURNING id, email, name, is_active, created_at',
    [email, name]
  )
}

export async function updateAdminProfile(email: string, name?: string, avatar_url?: string) {
  const updates = []
  const values = []
  let paramIndex = 1

  if (name) {
    updates.push(`name = $${paramIndex}`)
    values.push(name)
    paramIndex++
  }

  if (avatar_url) {
    updates.push(`avatar_url = $${paramIndex}`)
    values.push(avatar_url)
    paramIndex++
  }

  if (updates.length === 0) {
    throw new Error('No fields to update')
  }

  updates.push(`updated_at = NOW()`)
  values.push(email)

  return await queryOne(
    `UPDATE admin_users SET ${updates.join(', ')} WHERE email = $${paramIndex} RETURNING id, email, name, avatar_url, updated_at`,
    values
  )
}