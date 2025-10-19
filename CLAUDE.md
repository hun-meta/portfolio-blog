# portfolio_blog Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-10-19

## Active Technologies
- Next.js 15 with TypeScript + AWS RDS PostgreSQL + pgvector, NextAuth.js, Vercel AI SDK, AWS S3, AWS Amplify, Docker, Vitest, Playwright (001-specify-scripts-bash)

## Project Structure
```
# Next.js 15 Application Structure
src/
├── app/                    # App Router pages and layouts
├── components/            # Reusable React components
├── lib/                   # Utility functions and configurations
├── types/                 # TypeScript type definitions
├── hooks/                 # Custom React hooks
├── styles/                # Global styles and CSS modules
├── pages/                 # API routes (legacy)
├── public/                # Static assets
├── scripts/               # Database migrations and utilities
├── migrations/            # SQL migration files
├── tests/                 # Test files (unit, integration, E2E)
├── docker-compose.yml     # Development environment
├── Dockerfile             # Production container
└── Dockerfile.dev         # Development container
```

## Commands

### Development Commands
```bash
# Start development environment
npm run dev
npm run docker:dev          # Start with Docker containers

# Database operations
npm run db:migrate          # Run database migrations
npm run db:seed            # Seed database with sample data
npm run db:reset           # Reset and reseed database

# Docker commands
npm run docker:build       # Build Docker containers
npm run docker:down        # Stop all containers
npm run docker:logs        # View container logs
npm run docker:prod        # Build and run production container
```

### Testing Commands
```bash
npm run test               # Run unit and integration tests
npm run test:coverage      # Run tests with coverage report
npm run test:e2e           # Run end-to-end tests with Playwright
npm run test:watch         # Run tests in watch mode
```

### Build and Quality Commands
```bash
npm run build              # Build for production
npm run start              # Start production server
npm run lint               # Run ESLint
npm run type-check         # Run TypeScript type checking
```

## Code Style

### Next.js 15 with TypeScript Standards
- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript with strict mode
- **Styling**: Tailwind CSS for components
- **Database**: PostgreSQL with pgvector extension
- **Authentication**: NextAuth.js with OAuth providers
- **AI Integration**: Vercel AI SDK with OpenAI
- **Testing**: Vitest (unit/integration) + Playwright (E2E)
- **Deployment**: AWS Amplify (production) + Docker (development)

### Development Principles
- **Single Responsibility**: Each component has one clear purpose
- **Self-Documenting Code**: Clear, descriptive variable and function names
- **Test-Driven Development**: Write tests before implementation
- **70% Coverage Minimum**: Maintain comprehensive test coverage
- **Modern UX**: Responsive, accessible, intuitive interfaces

## Environment Configuration

### Development (Docker)
- **Database**: PostgreSQL 15 with pgvector in Docker container
- **Cache**: Redis in Docker container
- **Storage**: MinIO (S3-compatible) in Docker container
- **Environment**: Local development with hot reload

### Production (AWS)
- **Hosting**: AWS Amplify
- **Database**: AWS RDS PostgreSQL 15 with pgvector
- **Storage**: AWS S3
- **CDN**: AWS CloudFront (via Amplify)
- **Monitoring**: AWS CloudWatch

## Recent Changes
- 001-specify-scripts-bash: Updated deployment strategy to AWS Amplify + RDS + Docker
- Architecture: Moved from Supabase to AWS RDS for production database
- Development: Added comprehensive Docker development environment
- Deployment: Configured AWS Amplify for production hosting
- Testing: Integrated Docker-based testing with Playwright

## Performance Targets
- **Page Load**: <3 seconds on 3G networks
- **API Response**: <200ms for database queries
- **Build Time**: <3 minutes for production builds
- **Test Coverage**: ≥70% overall, ≥90% for critical paths

## Security Guidelines
- **Authentication**: OAuth via NextAuth.js (Google, GitHub)
- **Database**: Parameterized queries, connection pooling
- **API**: Rate limiting, input validation
- **File Upload**: S3 signed URLs, type restrictions
- **Environment**: Secrets management via environment variables

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
