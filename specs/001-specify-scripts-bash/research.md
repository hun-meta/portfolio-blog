# Technology Research: Portfolio Blog (AWS Deployment Strategy)

**Research Date**: 2025-10-18
**Feature**: Portfolio Blog System
**Deployment Strategy**: AWS Amplify (Production) + Docker (Development)

## Executive Summary

Based on updated requirements, the recommended technology stack is:

- **Framework**: Next.js 15 with TypeScript
- **Database**: AWS RDS PostgreSQL (production) + Docker PostgreSQL (development)
- **Deployment**: AWS Amplify (production) + Docker containers (development)
- **Storage**: AWS S3 (consistent across environments)
- **AI Integration**: Vercel AI SDK + OpenAI
- **Testing**: Vitest (unit/integration) + Playwright (E2E)

This stack provides optimal control over the database environment, cost-effective AWS hosting, and seamless development workflow with Docker containers that mirror production setup.

## Detailed Research Findings
 
### 1. Deployment Architecture Decision

**Winner**: AWS Amplify + RDS + Docker Development Environment

#### Rationale for AWS Amplify:
- **Cost Control**: Use free tier where possible, pay for actual usage
- **AWS Integration**: Native integration with RDS, S3, and other AWS services
- **Custom Domain**: Free SSL certificate and domain management
- **Build Flexibility**: Custom build settings for Next.js 15
- **Environment Management**: Separate branches for development and production

#### Rationale for Docker Development:
- **Production Parity**: Local PostgreSQL with pgvector matches AWS RDS
- **Environment Isolation**: Consistent development environment across team
- **Easy Setup**: One-command development environment startup
- **Testing Integration**: Seamless test execution in containerized environment

### 2. AWS Amplify Configuration

#### Console-Based Deployment Strategy

**IMPORTANT**: AWS Amplify deployment will be done through AWS Console with GitHub repository integration, NOT using Amplify CLI.

#### AWS Console Setup Process
1. **Create AWS Amplify App**:
   - Navigate to AWS Amplify Console
   - Click "Create new app" → "Host web app"
   - Select GitHub as repository provider
   - Connect to your GitHub repository
   - Choose branch (main for production)

2. **Build Settings Configuration**:
   - AWS Amplify automatically detects Next.js build settings
   - Build commands: `npm run build`
   - Output directory: `.next`
   - Environment variables configured in Amplify Console

3. **Environment Variables Setup**:
```bash
# Production (Configured in AWS Amplify Console)
DATABASE_URL=postgresql://user:password@rds-host:5432/dbname
NEXTAUTH_SECRET=your-production-secret
NEXTAUTH_URL=https://your-domain.amplifyapp.com
OPENAI_API_KEY=your-openai-key
AWS_S3_BUCKET=your-production-bucket
AWS_REGION=us-east-1
NODE_ENV=production
```

4. **Deployment Workflow**:
   - Automatic builds triggered by GitHub push to main branch
   - No local Amplify CLI needed
   - All configuration managed through AWS Console
   - No production Dockerfile required (Next.js static export handled by Amplify)

#### Development vs Production Deployment
- **Development**: Docker containers with local PostgreSQL
- **Production**: AWS Amplify Console + GitHub integration (no Docker needed)
- **Database**: Development uses Docker PostgreSQL, Production uses AWS RDS
- **Storage**: AWS S3 used consistently across both environments

#### Environment Variables Strategy
```bash
# Production (Amplify Console)
DATABASE_URL=postgresql://user:password@rds-host:5432/dbname
NEXTAUTH_SECRET=your-production-secret
NEXTAUTH_URL=https://your-domain.amplifyapp.com
OPENAI_API_KEY=your-openai-key
AWS_S3_BUCKET=your-production-bucket
AWS_REGION=us-east-1

# Development (.env.local)
DATABASE_URL=postgresql://postgres:password@localhost:5432/portfolio_blog
NEXTAUTH_SECRET=your-development-secret
NEXTAUTH_URL=http://localhost:3000
OPENAI_API_KEY=your-openai-key
AWS_S3_BUCKET=your-dev-bucket
AWS_REGION=us-east-1
```

#### Custom Domain and SSL
- **Domain**: Route 53 managed domain recommended
- **SSL**: Free certificate via AWS Certificate Manager
- **DNS**: Automatic DNS configuration by Amplify

### 3. AWS RDS PostgreSQL Configuration

#### Production Database Setup
```yaml
# Recommended RDS Configuration
Engine: PostgreSQL 15.4
Instance Class: db.t4g.micro (Free Tier) or db.t4g.small
Storage: 20GB General Purpose SSD (gp2)
Multi-AZ: No (cost savings for personal portfolio)
Backup Retention: 7 days
Maintenance Window: Sunday 3:00-4:00 AM UTC
```

#### pgvector Extension Setup
```sql
-- Run once after RDS instance creation
CREATE EXTENSION IF NOT EXISTS vector;

-- Verify installation
SELECT * FROM pg_extension WHERE extname = 'vector';

-- Create vector similarity index
CREATE INDEX portfolio_projects_embedding_idx
ON portfolio_projects
USING ivfflat (content_embedding vector_cosine_ops)
WITH (lists = 100);
```

#### Connection Security
```bash
# Security Group Configuration
Inbound Rules:
  - Port 5432 from Amplify hosting security group
  - Port 5432 from your IP for direct access (development)

IAM Role:
  - RDS connectivity permission
  - S3 bucket access
  - CloudWatch Logs permission
```

### 4. Docker Development Environment

**IMPORTANT**: Production Dockerfile is NOT needed since AWS Amplify handles production deployment through Console-based GitHub integration.

#### Development Dockerfile Only
```dockerfile
# Dockerfile.dev
FROM node:18-alpine
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Start development server
CMD ["npm", "run", "dev"]
```

**Note**: No production Dockerfile required - AWS Amplify handles Next.js build and deployment automatically through Console integration.

#### Docker Compose Development Setup
```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/portfolio_blog
      - NODE_ENV=development
      - NEXTAUTH_SECRET=dev-secret-key
      - NEXTAUTH_URL=http://localhost:3000
      - AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID}
      - AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY}
      - AWS_S3_BUCKET=${AWS_S3_BUCKET:-dev-portfolio-blog}
      - AWS_REGION=us-east-1
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    volumes:
      - .:/app
      - /app/node_modules
      - /app/.next
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: pgvector/pgvector:pg15
    environment:
      - POSTGRES_DB=portfolio_blog
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./scripts/init-db.sql:/docker-entrypoint-initdb.d/init-db.sql
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped

  minio:
    image: minio/minio:latest
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      - MINIO_ROOT_USER=minioadmin
      - MINIO_ROOT_PASSWORD=minioadmin
    volumes:
      - minio_data:/data
    command: server /data --console-address ":9001"
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

#### Development Dockerfile
```dockerfile
# Dockerfile.dev
FROM node:18-alpine
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Start development server
CMD ["npm", "run", "dev"]
```

### 5. Database Management

#### Migration Scripts
```typescript
// scripts/migrate.ts
import { Pool } from 'pg'
import fs from 'fs'
import path from 'path'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

async function migrate() {
  try {
    const client = await pool.connect()

    // Enable pgvector extension
    await client.query('CREATE EXTENSION IF NOT EXISTS vector')

    // Read and execute migration files
    const migrationsDir = path.join(__dirname, '../migrations')
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort()

    for (const file of migrationFiles) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
      await client.query(sql)
      console.log(`✅ Applied migration: ${file}`)
    }

    await client.release()
    console.log('✅ All migrations completed successfully')
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

migrate()
```

#### Database Seeding
```typescript
// scripts/seed.ts
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

async function seed() {
  try {
    const client = await pool.connect()

    // Create admin user
    await client.query(`
      INSERT INTO admin_users (email, name, is_active)
      VALUES ($1, $2, true)
      ON CONFLICT (email) DO NOTHING
    `, ['admin@example.com', 'Portfolio Admin'])

    // Insert sample project
    const { rows: [project] } = await client.query(`
      INSERT INTO portfolio_projects (
        title, overview, category, technologies,
        is_published, sort_order
      ) VALUES ($1, $2, $3, $4, true, 1)
      RETURNING id
    `, [
      'Sample Portfolio Project',
      'This is a sample project to demonstrate the portfolio blog functionality.',
      'web-app',
      ['React', 'TypeScript', 'Next.js', 'Tailwind CSS']
    ])

    // Insert sample document for AI training
    await client.query(`
      INSERT INTO project_documents (project_id, title, content, content_type)
      VALUES ($1, $2, $3, $4)
    `, [
      project.id,
      'Project Documentation',
      'This sample project demonstrates modern web development practices using React, TypeScript, and Next.js.',
      'text/plain'
    ])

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
```

### 6. Development Workflow

#### Package.json Scripts
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "docker:dev": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f",
    "docker:build": "docker-compose build",
    "db:migrate": "npm run ts-node scripts/migrate.ts",
    "db:seed": "npm run ts-node scripts/seed.ts",
    "db:reset": "docker-compose down -v && docker-compose up -d db && sleep 5 && npm run db:migrate && npm run db:seed",
    "test": "vitest",
    "test:e2e": "playwright test",
    "test:coverage": "vitest --coverage",
    "lint": "next lint",
    "type-check": "tsc --noEmit"
  }
}
```

**Note**: Removed `docker:prod` script since production deployment is handled by AWS Amplify Console, not Docker.

#### Development Setup Script
```bash
#!/bin/bash
# scripts/dev-setup.sh

echo "🚀 Setting up Portfolio Blog Development Environment"

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required but not installed."; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "❌ Docker Compose is required but not installed."; exit 1; }

# Create environment file if it doesn't exist
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local file"
    cp .env.example .env.local
fi

# Build and start containers
echo "🐳 Building Docker containers"
docker-compose build

echo "🚀 Starting development environment"
docker-compose up -d

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Run migrations
echo "📊 Running database migrations"
docker-compose exec app npm run db:migrate

# Seed database
echo "🌱 Seeding database"
docker-compose exec app npm run db:seed

echo "✅ Development environment is ready!"
echo "📱 Next.js App: http://localhost:3000"
echo "🗄️  Database: localhost:5432"
echo "🪣 MinIO Console: http://localhost:9001 (minioadmin/minioadmin)"
```

### 7. Testing Integration

#### Testing with Docker
```yaml
# docker-compose.test.yml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile.test
    environment:
      - NODE_ENV=test
      - DATABASE_URL=postgresql://postgres:password@test-db:5432/portfolio_blog_test
    volumes:
      - .:/app
      - /app/node_modules
    depends_on:
      - test-db

  test-db:
    image: pgvector/pgvector:pg15
    environment:
      - POSTGRES_DB=portfolio_blog_test
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    tmpfs:
      - /var/lib/postgresql/data
```

#### Playwright Docker Configuration
```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env.CI ? 'http://app:3000' : 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: process.env.CI ? {
    command: 'docker-compose -f docker-compose.test.yml up -d',
    reuseExistingServer: !process.env.CI,
  } : undefined,
})
```

### 8. Cost Analysis

#### Monthly Cost Breakdown

| Service | Tier | Monthly Cost | Notes |
|---------|------|-------------|-------|
| **AWS Amplify** | Free Tier + Build Time | $0-15 | Free: 15GB storage, 400GB transfer |
| **RDS PostgreSQL** | db.t4g.micro (Free Tier) | $0-20 | Free: 750 hours/month |
| **RDS Storage** | 20GB SSD | $2.40 | $0.12 per GB-month |
| **S3 Storage** | 10GB Standard | $0.23 | $0.023 per GB |
| **S3 Transfer** | 50GB out | $4.50 | $0.09 per GB |
| **OpenAI API** | GPT-4 & Embeddings | $10-50 | Based on usage |
| **Domain** | Route 53 | $12 | $1/month for .com domain |
| **Total Estimated** | | **$29-124** | |

#### Cost Optimization Strategies
1. **Free Tier Maximization**: Use Amplify and RDS free tiers
2. **Right-size Resources**: Start with smallest instances
3. **S3 Lifecycle**: Move old files to cheaper storage classes
4. **OpenAI Optimization**: Cache responses, use cheaper models when appropriate
5. **Monitoring**: Set up CloudWatch billing alerts

### 9. Production Deployment Workflow

#### AWS Console-Based Deployment

**IMPORTANT**: Production deployment uses AWS Amplify Console with GitHub integration, NOT CI/CD pipeline.

#### Deployment Process
1. **AWS Amplify Console Setup**:
   - Navigate to AWS Amplify Console
   - Create new app → "Host web app"
   - Connect GitHub repository
   - Select main branch for production
   - Configure build settings (auto-detected for Next.js)

2. **Automatic Deployment Trigger**:
   - Push to main branch → Automatic Amplify build
   - Amplify runs: `npm install → npm run build`
   - Deploy to production URL automatically
   - No separate CI/CD pipeline needed

3. **Optional: GitHub Actions for Testing Only**
```yaml
# .github/workflows/test.yml (Optional - for testing only)
name: Test Suite

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - name: Start test environment
        run: |
          docker-compose -f docker-compose.test.yml up -d
          sleep 30

      - name: Run tests
        run: |
          npm run test:coverage
          npm run test:e2e

      - name: Cleanup test environment
        run: docker-compose -f docker-compose.test.yml down
```

**Note**: GitHub Actions only for testing, not deployment. Deployment handled by Amplify Console.

### 10. Monitoring and Maintenance

#### CloudWatch Monitoring
```typescript
// lib/monitoring.ts
import CloudWatch from 'aws-sdk/clients/cloudwatch'

const cloudwatch = new CloudWatch({ region: process.env.AWS_REGION })

export async function logMetric(metricName: string, value: number, unit: string) {
  if (process.env.NODE_ENV === 'production') {
    await cloudwatch.putMetricData({
      Namespace: 'PortfolioBlog',
      MetricData: [{
        MetricName: metricName,
        Value: value,
        Unit: unit,
        Timestamp: new Date()
      }]
    }).promise()
  }
}

// Usage examples
await logMetric('ProjectViews', 1, 'Count')
await logMetric('ChatInteractions', 1, 'Count')
await logMetric 'CommentSubmissions', 1, 'Count')
```

#### Health Check Endpoint
```typescript
// pages/api/health.ts
import { NextApiRequest, NextApiResponse } from 'next'
import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Check database connection
    await pool.query('SELECT 1')

    // Check S3 connectivity
    // Add S3 health check here

    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'healthy',
        storage: 'healthy',
        ai: process.env.OPENAI_API_KEY ? 'healthy' : 'misconfigured'
      }
    })
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    })
  }
}
```

## Implementation Recommendations

### Phase 1: Infrastructure Setup (Week 1)
1. Create AWS account and configure IAM roles
2. Set up RDS PostgreSQL instance with pgvector
3. Configure S3 bucket for media storage
4. Initialize AWS Amplify application

### Phase 2: Development Environment (Week 1-2)
1. Set up Docker development environment
2. Configure database migrations and seeding
3. Implement local development workflow
4. Set up testing infrastructure

### Phase 3: Application Development (Week 2-4)
1. Implement core portfolio functionality
2. Add authentication and admin features
3. Integrate AI chat capabilities
4. Implement comment system

### Phase 4: Deployment and Testing (Week 4-5)
1. Configure AWS Amplify Console with GitHub integration
2. Set up optional GitHub Actions for testing
3. Conduct thorough testing
4. Deploy to production via Amplify Console automatic deployment

### Phase 5: Optimization and Monitoring (Week 5-6)
1. Implement monitoring and alerting
2. Optimize performance and costs
3. Set up backup and disaster recovery
4. Documentation and handover

## Conclusion

The AWS Amplify (Console-based) + RDS + Docker deployment strategy provides excellent control over the infrastructure while maintaining a smooth development experience. This approach is particularly suitable for:

- Developers comfortable with AWS services
- Projects requiring database customization
- Long-term scalability needs
- Budget-conscious deployment with free tier optimization
- Teams preferring Console-based deployment over CLI

The Docker development environment ensures production parity while providing the fast development cycles needed for iterative feature development. AWS Amplify Console handles production deployment automatically through GitHub integration, eliminating the need for production Dockerfiles or complex CI/CD pipelines.