# AWS Amplify Console Setup Guide

This guide walks through setting up AWS Amplify Console deployment for the Portfolio Blog application.

## Prerequisites

- AWS account with appropriate permissions
- GitHub repository with the Portfolio Blog code
- AWS RDS PostgreSQL instance with pgvector extension
- AWS S3 bucket for media storage

## Step 1: Create AWS Amplify App

1. Navigate to the [AWS Amplify Console](https://console.aws.amazon.com/amplify/)
2. Click **"Create new app"**
3. Select **"Host web app"**
4. Choose **GitHub** as the repository provider
5. Authenticate with GitHub if prompted
6. Select your portfolio blog repository
7. Choose the **main** branch for production deployment

## Step 2: Configure Build Settings

AWS Amplify will automatically detect Next.js build settings. Review and confirm:

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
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
      - .next/cache/**/*
```

## Step 3: Configure Environment Variables

In the Amplify Console, navigate to **"Environment variables"** and add:

```bash
# Database
DATABASE_URL=postgresql://user:password@your-rds-host:5432/dbname

# Authentication
NEXTAUTH_SECRET=your-production-secret
NEXTAUTH_URL=https://your-domain.amplifyapp.com

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# AI Configuration
OPENAI_API_KEY=your-openai-api-key

# AWS Services
AWS_S3_BUCKET=your-production-bucket
AWS_REGION=us-east-1

# Application
NODE_ENV=production
```

## Step 4: Configure Build Settings

1. In the **"Build settings"** tab, ensure:
   - Build command: `npm run build`
   - Output directory: `.next`
   - Node.js version: 18.x

2. Enable **"Auto-build on code commit"**

## Step 5: Set Up Custom Domain (Optional)

1. Navigate to **"Domain management"**
2. Click **"Add domain"**
3. Either:
   - Use a new domain purchased through Route 53
   - Use an existing domain
4. Follow the DNS configuration instructions
5. AWS will automatically provision SSL certificates

## Step 6: Database Security Group Configuration

Ensure your RDS PostgreSQL instance allows connections from Amplify:

1. Navigate to **RDS** → **Instances**
2. Select your database instance
3. Go to **"VPC security group"**
4. Add inbound rule:
   - Type: PostgreSQL
   - Protocol: TCP
   - Port: 5432
   - Source: Amplify security group (or 0.0.0.0/0 for testing)

## Step 7: IAM Role Configuration

Ensure your Amplify app has the necessary permissions:

1. Navigate to **IAM** → **Roles**
2. Find the Amplify role (usually starts with `amplify-`)
3. Attach policies for:
   - RDS connectivity
   - S3 bucket access
   - CloudWatch Logs

## Step 8: Deploy and Test

1. Push changes to the main branch:
   ```bash
   git add .
   git commit -m "Initial deployment setup"
   git push origin main
   ```

2. Monitor the build progress in the Amplify Console
3. Once deployed, test your application at the provided URL

## Monitoring and Troubleshooting

### View Logs
- Navigate to **"Hosting"** → **"Logs"** in Amplify Console
- Check build logs for compilation errors
- Check runtime logs for application errors

### Common Issues

**Build Fails**:
- Check that all environment variables are set correctly
- Verify Node.js version compatibility
- Review build logs for specific error messages

**Database Connection Errors**:
- Verify RDS security group allows Amplify access
- Check DATABASE_URL format and credentials
- Ensure RDS instance is running and accessible

**S3 Upload Errors**:
- Verify S3 bucket permissions
- Check AWS credentials in environment variables
- Ensure bucket name is globally unique

## Automatic Deployment

Once configured, any push to the main branch will automatically:
1. Trigger a new build
2. Run the build process
3. Deploy to production
4. Update the live application

## Rollback

If a deployment causes issues:
1. Navigate to **"Deployments"** in Amplify Console
2. Find the previous successful deployment
3. Click **"Rollback"** to revert

## Next Steps

After successful deployment:
1. Set up monitoring and alerts
2. Configure custom domain if desired
3. Set up automated backups for RDS
4. Monitor costs and optimize as needed