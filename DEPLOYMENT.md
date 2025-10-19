# Deployment Guide

This guide covers deployment of the Portfolio Blog application to various environments.

## Prerequisites

- Node.js 18+
- PostgreSQL 15+ with pgvector extension
- AWS Account (for S3, RDS, Amplify)
- Domain name (optional)
- SSL certificates (production)

## Environment Variables

Create `.env.production` with:

```bash
# Database (Production RDS)
DATABASE_URL=postgresql://username:password@your-rds-host:5432/portfolio_blog

# NextAuth.js
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=your-super-secret-key-min-32-chars

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# OpenAI
OPENAI_API_KEY=your-openai-api-key

# AWS S3
AWS_S3_BUCKET=your-production-bucket
AWS_S3_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key

# Admin Users
ADMIN_EMAILS=admin@yourdomain.com,team@yourdomain.com
```

## AWS Amplify Console Deployment

### 1. Connect Repository

1. Go to [AWS Amplify Console](https://console.aws.amazon.com/amplify/)
2. Click "New App" → "Connect an existing Git repository"
3. Connect your GitHub repository
4. Select the `main` branch

### 2. Configure Build Settings

```yaml
version: 1
backend:
  phases:
    preBuild:
      commands:
        - npm install --legacy-peer-deps
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
frontend:
  phases:
    preBuild:
      commands:
        - npm install --legacy-peer-deps
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

### 3. Environment Variables

Add all required environment variables in the Amplify Console:

1. Go to "App settings" → "Environment variables"
2. Add all variables from the Environment Variables section above
3. Ensure sensitive values are encrypted

### 4. Database Setup

#### Option A: AWS RDS (Recommended)

1. Go to AWS RDS Console
2. Create PostgreSQL database instance
3. Enable pgvector extension:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
4. Configure security groups to allow Amplify access
5. Update `DATABASE_URL` in Amplify environment variables

#### Option B: External Database

Use any external PostgreSQL service with pgvector support.

### 5. S3 Configuration

1. Create S3 bucket for media storage
2. Configure CORS:
   ```json
   [
     {
       "AllowedHeaders": ["*"],
       "AllowedMethods": ["GET", "POST", "PUT", "DELETE"],
       "AllowedOrigins": ["https://yourdomain.com"],
       "ExposeHeaders": []
     }
   ]
   ```
3. Set up IAM policies for bucket access

### 6. Custom Domain (Optional)

1. Go to "Domain management" in Amplify
2. Add your custom domain
3. Configure DNS records
4. Set up SSL certificate (automatically provisioned)

### 7. Deploy

1. Click "Save and deploy"
2. Monitor the build process
3. Test the deployed application

## Docker Deployment

### Development

```bash
# Start all services
npm run docker:dev

# This starts:
# - PostgreSQL with pgvector
# - MinIO (S3-compatible storage)
# - Next.js development server
```

### Production Docker

```bash
# Build production image
npm run docker:build

# Run with Docker Compose
npm run docker:up
```

## Environment-Specific Configurations

### Development

- Uses MinIO for S3-compatible storage
- Local PostgreSQL instance
- Development secrets are fine for testing

### Production

- AWS S3 for media storage
- AWS RDS for database
- Strong secrets and SSL required
- Security headers enabled via middleware

## Performance Optimization

### Bundle Analysis

```bash
# Analyze bundle size
ANALYZE=true npm run build
```

### Caching

- Static assets cached via CDN
- Database queries optimized with indexes
- Images optimized and served via CDN

### Security

- Content Security Policy headers
- Rate limiting on API endpoints
- Input sanitization and validation
- Regular security scans

## Monitoring and Logging

### Health Checks

```bash
# Application health
curl https://yourdomain.com/api/health

# Database health check via application
```

### Logs

- Application logs via Amplify Console
- Database logs via RDS Console
- Error tracking recommended (Sentry)

## Troubleshooting

### Common Issues

1. **Build Failures**: Check environment variables and dependencies
2. **Database Connection**: Verify security groups and credentials
3. **Image Upload Issues**: Check S3 permissions and CORS
4. **Authentication Problems**: Verify OAuth provider configuration

### Debug Mode

Enable debug logging by setting `DEBUG=true` in environment variables.

### Performance Issues

1. Check bundle size analysis
2. Monitor database query performance
3. Review CDN caching settings
4. Check error rates in monitoring

## Backup and Recovery

### Database Backups

- Enable automated backups in RDS
- Regular manual backups before major changes
- Test restoration process

### Asset Backups

- S3 versioning enabled
- Regular backup of user-uploaded content
- Document restoration procedures

## Scaling Considerations

### Database Scaling

- Read replicas for read-heavy workloads
- Connection pooling
- Query optimization

### Application Scaling

- Auto-scaling via Amplify
- CDN for static assets
- Image optimization and lazy loading

### Caching Strategy

- Database query caching
- Static asset caching
- API response caching where appropriate

## Security Best Practices

1. **Regular Updates**: Keep dependencies updated
2. **Security Scanning**: Regular vulnerability scans
3. **Access Control**: Minimal access IAM policies
4. **Monitoring**: Security event monitoring
5. **Backup Security**: Encrypted backups

## Maintenance

### Regular Tasks

- Monthly dependency updates
- Quarterly security audits
- Performance monitoring
- Log analysis and cleanup

### Updates and Patches

- Test updates in staging first
- Rollback plan for major updates
- Database migration procedures
- Zero-downtime deployment strategies

## Support and Documentation

- Technical documentation in `/docs`
- API documentation available at `/api/docs`
- Troubleshooting guides in README.md
- Support contact information