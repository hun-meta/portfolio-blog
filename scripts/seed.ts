import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

async function seed() {
  try {
    const client = await pool.connect()

    console.log('🌱 Seeding database with initial data...')

    // Create admin user
    await client.query(`
      INSERT INTO admin_users (email, name, is_active)
      VALUES ($1, $2, true)
      ON CONFLICT (email) DO NOTHING
    `, ['admin@example.com', 'Portfolio Admin'])
    console.log('✅ Created admin user')

    // Insert sample portfolio project
    const { rows: [project] } = await client.query(`
      INSERT INTO portfolio_projects (
        title, overview, category, technologies,
        is_published, sort_order
      ) VALUES ($1, $2, $3, $4, true, 1)
      RETURNING id
    `, [
      'Sample Portfolio Project',
      'This is a sample project to demonstrate the portfolio blog functionality. It showcases modern web development practices using React, TypeScript, and Next.js.',
      'web-app',
      ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'PostgreSQL']
    ])

    console.log('✅ Created sample portfolio project')

    // Insert sample media assets
    await client.query(`
      INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size,
        mime_type, s3_key, s3_bucket
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      project.id,
      'https://via.placeholder.com/800x400/4F46E5/ffffff?text=Sample+Project',
      'image',
      'sample-project.jpg',
      45000,
      'image/jpeg',
      'media/sample-project.jpg',
      'dev-portfolio-blog'
    ])

    console.log('✅ Added sample media asset')

    // Insert sample document for AI training
    await client.query(`
      INSERT INTO project_documents (project_id, title, content, content_type)
      VALUES ($1, $2, $3, $4)
    `, [
      project.id,
      'Project Documentation',
      `This sample project demonstrates modern web development practices.

## Technologies Used
- **Frontend**: React 18 with TypeScript
- **Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL with pgvector extension
- **Authentication**: NextAuth.js with OAuth providers

## Key Features
- Responsive design that works on all devices
- Fast page loads with optimized images
- SEO-friendly with proper meta tags
- Accessible following WCAG guidelines

## Development Process
The project follows modern development practices including test-driven development, continuous integration, and automated deployment.`,
      'text/markdown'
    ])

    console.log('✅ Added sample project documentation')

    // Insert sample comment
    await client.query(`
      INSERT INTO comments (
        project_id, content, ip_address, user_agent, is_approved, is_spam
      ) VALUES ($1, $2, $3, $4, true, false)
    `, [
      project.id,
      'This looks like a great project! I love the clean design and modern tech stack.',
      '192.168.1.1',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    ])

    console.log('✅ Added sample comment')

    await client.release()
    console.log('✅ Database seeded successfully')
  } catch (error) {
    console.error('❌ Seeding failed:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

seed()