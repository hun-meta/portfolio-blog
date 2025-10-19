# Portfolio Blog Quick Start Guide (AWS + Docker Strategy)

**Created**: 2025-10-18
**Feature**: Portfolio Blog System
**Purpose**: Get the portfolio blog application running with AWS Amplify (production) and Docker (development)

## Prerequisites

### Required Accounts and Services
- **AWS Account**: For RDS, S3, Amplify, and Route 53
- **GitHub**: For code repository and OAuth authentication
- **OpenAI**: For AI chat functionality
- **Docker**: For local development environment
- **Node.js**: Version 18.x or later

### Development Tools
- **Docker**: Latest version for containerization
- **Docker Compose**: For multi-container development
- **Git**: Latest version
- **VS Code**: Recommended IDE with extensions

## Environment Setup Strategy

This guide supports two deployment environments:

### Production Environment (AWS)
- **Database**: AWS RDS PostgreSQL 15 with pgvector
- **Hosting**: AWS Amplify
- **Storage**: AWS S3 with CloudFront CDN
- **CI/CD**: GitHub Actions with AWS deployment

### Development Environment (Docker)
- **Database**: PostgreSQL 15 with pgvector in Docker
- **Application**: Next.js 15 in Docker containers
- **Storage**: Local MinIO (S3-compatible) or AWS S3
- **Testing**: Integrated testing in Docker environment

## Quick Start Options

### Option 1: Development Setup (Docker)
**Recommended for initial development and testing**

1. **Clone Repository and Install Dependencies**:
   ```bash
   # Clone the repository
   git clone https://github.com/your-username/portfolio-blog.git
   cd portfolio-blog

   # Install dependencies
   npm install

   # Copy environment template
   cp .env.example .env.local
   ```

2. **Configure Environment Variables**:
   Edit `.env.local`:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=portfolio_blog
   DB_USER=postgres
   DB_PASSWORD=password

   # AWS Configuration (optional for S3 access)
   AWS_ACCESS_KEY_ID=your-aws-access-key
   AWS_SECRET_ACCESS_KEY=your-aws-secret-key
   AWS_REGION=us-east-1
   AWS_S3_BUCKET=your-portfolio-blog-media

   # Authentication
   NEXTAUTH_SECRET=your-nextauth-secret
   NEXTAUTH_URL=http://localhost:3000
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GITHUB_CLIENT_ID=your-github-client-id
   GITHUB_CLIENT_SECRET=your-github-client-secret

   # AI Configuration
   OPENAI_API_KEY=your-openai-api-key
   ```

3. **Start Development Environment**:
   ```bash
   # One-command setup
   chmod +x scripts/dev-setup.sh
   ./scripts/dev-setup.sh

   # Or manual setup
   docker-compose up -d
   sleep 10
   docker-compose exec app npm run db:migrate
   docker-compose exec app npm run db:seed
   ```

4. **Access the Application**:
   - **Next.js App**: http://localhost:3000
   - **Database**: localhost:5432 (psql -h localhost -U postgres)
   - **MinIO Console**: http://localhost:9001 (minioadmin/minioadmin)
   - **Redis**: localhost:6379

### Option 2: Production Setup (AWS)
**For deploying to production environment**

1. **AWS Infrastructure Setup**:
   ```bash
   # Create AWS RDS PostgreSQL instance
   aws rds create-db-instance \
     --db-instance-identifier portfolio-blog-db \
     --db-instance-class db.t4g.micro \
     --engine postgres \
     --engine-version 15.4 \
     --master-username postgres \
     --master-user-password your-secure-password \
     --allocated-storage 20 \
     --storage-type gp2 \
     --region us-east-1

   # Create S3 bucket
   aws s3 mb s3://your-portfolio-blog-media

   # Initialize AWS Amplify
   amplify init
   ```

2. **Configure AWS Amplify**:
   ```bash
   # Add custom headers and redirects
   amplify add custom-headers

   # Add storage configuration
   amplify add storage

   # Add function (for future use)
   amplify add function
   ```

3. **Deploy to Amplify**:
   ```bash
   # Deploy application
   amplify publish --branch main
   ```

## Detailed Setup Instructions

### Docker Development Environment

#### 1. Docker Compose Configuration

The `docker-compose.yml` file defines all necessary services:

```yaml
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
    volumes:
      - .:/app
      - /app/node_modules
    depends_on:
      - db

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
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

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

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

#### 2. Development Dockerfile

```dockerfile
# Dockerfile.dev
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Install Playwright browsers
RUN npx playwright install

# Expose port
EXPOSE 3000

# Start development server
CMD ["npm", "run", "dev"]
```

#### 3. Database Initialization

Create `scripts/init-db.sql`:
```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create database schema
-- (Copy schema from data-model.md)

-- Insert development admin user
INSERT INTO admin_users (email, name, is_active)
VALUES ('dev@example.com', 'Development Admin', true)
ON CONFLICT (email) DO NOTHING;
```

#### 4. Package.json Scripts

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "docker:dev": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f app",
    "docker:build": "docker-compose build",
    "docker:prod": "docker build -t portfolio-blog . && docker run -p 3000:3000 portfolio-blog",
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

### AWS Production Environment

#### 1. AWS RDS Setup

```bash
# Create RDS parameter group
aws rds create-db-parameter-group \
  --db-parameter-group-name portfolio-blog-params \
  --description "Parameter group for portfolio blog" \
  --region us-east-1

# Modify parameter group for pgvector
aws rds modify-db-parameter-group \
  --db-parameter-group-name portfolio-blog-params \
  --parameters "ParameterName=shared_preload_libraries,ParameterValue=vector,ApplyMethod=immediate" \
  --region us-east-1

# Create RDS subnet group
aws rds create-db-subnet-group \
  --db-subnet-group-name portfolio-blog-subnet-group \
  --db-subnet-group-description "Subnet group for portfolio blog" \
  --region us-east-1
```

#### 2. AWS Amplify Configuration

Create `amplify.yml`:
```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
        - npx playwright install
    build:
      commands:
        - npm run build
        - npm run test:coverage
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
      - .next/cache/**/*
  environmentVariables:
    NODE_ENV: production
    NEXT_PUBLIC_APP_URL: https://your-domain.amplifyapp.com
  build:
    commands:
      - npm run build
```

#### 3. GitHub Actions CI/CD

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to AWS Amplify

on:
  push:
    branches: [main]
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

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ secrets.AWS_REGION }}

      - name: Deploy to Amplify
        run: |
          aws amplify start-deployment \
            --app-id ${{ secrets.AMPLIFY_APP_ID }} \
            --branch-name main \
            --source-url ${{ github.server_url }}/${{ github.repository }}
```

## Environment-Specific Configuration

### Development Environment (.env.local)
```env
# Database (Docker)
DATABASE_URL=postgresql://postgres:password@localhost:5432/portfolio_blog

# Next.js Configuration
NODE_ENV=development
NEXTAUTH_SECRET=dev-secret-key-12345
NEXTAUTH_URL=http://localhost:3000

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# AI Configuration
OPENAI_API_KEY=your-openai-api-key

# AWS Configuration (optional)
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=dev-portfolio-blog

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Production Environment (AWS Amplify)

#### Amplify Environment Variables
Set these in the AWS Amplify console:

```bash
# Database (RDS)
DATABASE_URL=postgresql://username:password@rds-hostname:5432/dbname

# Next.js Configuration
NODE_ENV=production
NEXTAUTH_SECRET=your-production-secret-key
NEXTAUTH_URL=https://your-domain.amplifyapp.com

# OAuth Providers
GOOGLE_CLIENT_ID=your-production-google-client-id
GOOGLE_CLIENT_SECRET=your-production-google-client-secret
GITHUB_CLIENT_ID=your-production-github-client-id
GITHUB_CLIENT_SECRET=your-production-github-client-secret

# AI Configuration
OPENAI_API_KEY=your-production-openai-key

# AWS Configuration
AWS_S3_BUCKET=your-production-portfolio-blog-media
AWS_REGION=us-east-1

# Application Configuration
NEXT_PUBLIC_APP_URL=https://your-domain.amplifyapp.com
```

## Database Management

### Migrations

#### Development Migration
```typescript
// scripts/migrate.ts
import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
})

async function migrate() {
  try {
    const client = await pool.connect()

    // Enable pgvector extension
    await client.query('CREATE EXTENSION IF NOT EXISTS vector')

    // Read and execute migration files
    const migrationsDir = './migrations'
    const migrationFiles = require('fs')
      .readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort()

    for (const file of migrationFiles) {
      const sql = require('fs').readFileSync(
        require('path').join(migrationsDir, file),
        'utf8'
      )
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

#### Production Migration
```bash
# Connect to RDS instance
psql -h your-rds-hostname.rds.amazonaws.com -U postgres -d portfolio_blog

# Run migration script
\i migrations/001_initial_schema.sql
```

### Database Seeding

#### Development Seeding
```bash
# Run seeding script
docker-compose exec app npm run db:seed

# Or manual seeding
docker-compose exec -T app psql -U postgres -d portfolio_blog \
  -c "INSERT INTO admin_users (email, name, is_active) VALUES ('admin@example.com', 'Portfolio Admin', true) ON CONFLICT (email) DO NOTHING;"
```

#### Production Seeding
```sql
-- Connect to RDS and run seeding
INSERT INTO admin_users (email, name, is_active)
VALUES ('your-email@example.com', 'Your Name', true)
ON CONFLICT (email) DO NOTHING;
```

## Testing

### Run Tests in Docker Environment

```bash
# Start test environment
docker-compose -f docker-compose.test.yml up -d

# Run unit tests
docker-compose exec app npm run test

# Run E2E tests
docker-compose exec app npm run test:e2e

# Generate coverage report
docker-compose exec app npm run test:coverage

# Cleanup test environment
docker-compose -f docker-compose.test.yml down
```

### Local Testing (Without Docker)

```bash
# Install dependencies
npm install

# Run tests
npm run test
npm run test:e2e
npm run test:coverage
```

## AWS Service Configuration

### RDS PostgreSQL Configuration

#### Recommended Settings
```yaml
Instance Type: db.t4g.micro (Free Tier Eligible)
Engine: PostgreSQL 15.4
Storage: 20GB General Purpose SSD
Multi-AZ: No (Cost Savings)
Backup Retention: 7 Days
Maintenance Window: Sunday 3:00-4:00 AM UTC
Parameter Group: portfolio-blog-params
```

#### Security Groups
```bash
# Inbound Rules
Port 5432 from 0.0.0.0/0 (for local development)
Port 5432 from Amplify security group (for production)

# Outbound Rules
All traffic allowed
```

### S3 Bucket Configuration

#### Bucket Policy
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::your-portfolio-blog-media/*"
    }
  ]
}
```

#### CORS Configuration
```xml
<?xml version="1.0" encoding="UTF-8"?>
<CORSConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <CORSRules>
    <CORSRule>
      <AllowedOrigin>*</AllowedOrigin>
        <AllowedOrigin>http://localhost:3000</AllowedOrigin>
        <AllowedOrigin>https://your-domain.amplifyapp.com</AllowedOrigin>
      </AllowedOrigin>
      <AllowedMethod>GET</AllowedMethod>
      <AllowedHeader>*</AllowedHeader>
      <MaxAgeSeconds>3000</MaxAgeSeconds>
    </CORSRule>
  </CORSRules>
</CORSConfiguration>
```

### Amplify Hosting Configuration

#### Custom Headers
```json
{
  "source": "/**/*.{js,jsx,ts,tsx,css,json,ico,svg,png}",
  "headers": [
    {
      "key": "X-Content-Type-Options",
      "value": "nosniff"
    },
    {
      "key": "X-Frame-Options",
      "value": "DENY"
    },
    {
      "key": "X-XSS-Protection",
      "value": "1; mode=block"
    }
  ]
}
```

#### Rewrites and Redirects
```json
[
  {
    "source": "/admin/<*>",
    "target": "/admin/[index].html",
    "status": "200"
  },
  {
    "source": "/api/<*>",
    "target": "/api/[index]"
  }
]
```

## Troubleshooting

### Docker Issues

#### Port Conflicts
```bash
# Check if ports are in use
lsof -i :3000
lsof -i :5432

# Kill processes using ports
sudo kill -9 $(lsof -t -i:3000)
```

#### Container Issues
```bash
# View container logs
docker-compose logs app
docker-compose logs db

# Restart containers
docker-compose restart

# Rebuild containers
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

#### Database Connection Issues
```bash
# Check database connectivity
docker-compose exec db pg_isready -U postgres

# Test database connection
docker-compose exec app npm run db:check

# Reset database
docker-compose down -v
docker-compose up -d db
sleep 10
docker-compose exec app npm run db:migrate
docker-compose exec app npm run db:seed
```

### AWS Issues

#### RDS Connection Issues
```bash
# Check security group rules
aws rds describe-db-security-groups

# Test connection from EC2
nc -zv your-rds-endpoint.rds.amazonaws.com 5432

# Check RDS logs
aws rds describe-db-log-files
aws rds download-db-log-file
```

#### Amplify Deployment Issues
```bash
# Check build logs
amplify status

# View deployment logs
amplify logs

# Force redeploy
amplify publish --force
```

#### S3 Access Issues
```bash
# Test S3 connectivity
aws s3 ls s3://your-bucket-name

# Check bucket permissions
aws s3api get-bucket-acl --bucket your-bucket-name
```

### Performance Issues

#### Slow Development Environment
```bash
# Check Docker resource usage
docker stats

# Optimize Docker for development
# Add to docker-compose.yml:
services:
  app:
    deploy:
      resources:
        limits:
          memory: 2G
        reservations:
          memory: 1G
```

#### Slow Production Performance
```bash
# Check CloudWatch metrics
aws cloudwatch get-metric-statistics

# Enable Enhanced Monitoring
aws rds modify-db-instance \
  --db-instance-identifier portfolio-blog-db \
  --monitoring-interval 1 \
  --monitoring-role arn:aws:iam::account:role/rds-enhanced-monitoring
```

## Monitoring and Maintenance

### Development Monitoring

```bash
# View application logs
docker-compose logs -f app

# Monitor database
docker-compose exec db psql -U postgres -c "
  SELECT * FROM pg_stat_activity WHERE state = 'active';
"

# Check disk usage
docker system df
```

### Production Monitoring

#### CloudWatch Metrics
- **Database**: CPUUtilization, DatabaseConnections, FreeableMemory
- **Application**: 4xx errors, 5xx errors, Latency
- **Storage**: S3 4xx errors, 5xx errors

#### Health Checks
```bash
# Application health endpoint
curl https://your-domain.amplifyapp.com/api/health

# Database health check
aws rds describe-db-instances \
  --db-instance-identifier portfolio-blog-db
```

### Backup Strategy

#### Development Backups
```bash
# Backup database
docker-compose exec db pg_dump -U postgres portfolio_blog > backup.sql

# Backup data volumes
docker run --rm -v portfolio-blog_postgres_data:/data -v $(pwd):/backup ubuntu tar czf /backup/postgres_data.tar.gz /data
```

#### Production Backups
- **Automated Backups**: RDS automatic backups (7 days retention)
- **Manual Snapshots**: Create manual RDS snapshots before major changes
- **S3 Versioning**: Enable S3 versioning for critical files

## Scaling and Optimization

### Development Optimization

#### Docker Optimization
```yaml
# Add to docker-compose.yml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 2G
        reservations:
          cpus: '1.0'
          memory: 1G
```

#### Database Optimization
```sql
-- Optimize PostgreSQL for development
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET work_mem = '4MB';
```

### Production Scaling

#### RDS Scaling
```bash
# Scale up instance
aws rds modify-db-instance \
  --db-instance-identifier portfolio-blog-db \
  --db-instance-class db.t4g.small \
  --apply-immediately

# Add read replica
aws rds create-db-instance-read-replica \
  --db-instance-identifier portfolio-blog-db-replica \
  --source-db-instance-identifier portfolio-blog-db
```

#### CDN Optimization
```bash
# Configure CloudFront distribution
aws cloudfront create-distribution \
  --distribution-config file://cloudfront-config.json
```

## Security Considerations

### Environment Variable Security

```bash
# Never commit secrets to version control
echo ".env.local" >> .gitignore
echo ".env.production" >> .gitignore

# Use AWS Secrets Manager for production secrets
aws secretsmanager create-secret \
  --name portfolio-blog/database-url \
  --secret-string "postgresql://..." \
  --description "Database connection string"
```

### Network Security

#### Development Network
```yaml
# Docker networks
networks:
  portfolio-blog:
    driver: bridge
    internal: true
```

#### Production Network
- **VPC**: Use VPC for network isolation
- **Security Groups**: Restrict access to necessary ports only
- **SSL/TLS**: Enforce HTTPS for all connections

### Database Security

```sql
-- Create read-only user for reporting
CREATE USER analytics_user WITH PASSWORD 'secure_password';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analytics_user;

-- Enable row level security if needed
ALTER TABLE portfolio_projects ENABLE ROW LEVEL SECURITY;
```

## Next Steps

After initial setup:

1. **Development Phase**:
   - Implement core features locally
   - Test with Docker environment
   - Refine database schema
   - Optimize performance

2. **Production Deployment**:
   - Deploy to AWS Amplify
   - Configure monitoring
   - Set up backup and disaster recovery
   - Performance testing

3. **Maintenance**:
   - Regular updates and patches
   - Monitor performance and costs
   - Backup and recovery procedures
   - Security audits and updates

4. **Scaling**:
   - Monitor usage patterns
   - Scale RDS as needed
   - Optimize CDN configuration
   - Consider read replicas for read-heavy workloads

## Support

For additional help:

- **Docker Issues**: Check container logs and configuration
- **AWS Issues**: Consult AWS documentation and support
- **Database Issues**: Review PostgreSQL logs and configuration
- **Application Issues**: Check Next.js logs and error handling

- **Documentation**: Check `/docs/` directory for additional guides
- **Issues**: Create GitHub issues for bugs and feature requests
- **Community**: Join relevant communities for support

This setup provides a robust development environment with Docker and a scalable production deployment on AWS Amplify, ensuring smooth development workflows and reliable production hosting.