# Portfolio Blog

A modern portfolio blog system with AI-powered chat, comment system, and comprehensive project management features.

## Features

### 🎨 Core Functionality
- **Project Management**: Complete CRUD operations for portfolio projects
- **Public Portfolio**: Beautiful, responsive public portfolio viewing
- **AI Chat Assistant**: Context-aware AI chat for project explanations
- **Comment System**: Nested comments with moderation and spam protection
- **Media Management**: Image, video, and document upload/management
- **Search & Filtering**: Advanced search and category filtering

### 🛠 Technical Stack
- **Frontend**: Next.js 15 with TypeScript, Tailwind CSS
- **Backend**: Node.js with PostgreSQL, pgvector for AI embeddings
- **AI**: OpenAI API for chat and embeddings
- **Storage**: AWS S3 for media files
- **Authentication**: NextAuth.js with OAuth providers
- **Database**: PostgreSQL with vector search capabilities
- **Testing**: Vitest (unit/integration), Playwright (E2E)
- **Deployment**: AWS Amplify (Console-based)

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 15+ with pgvector extension
- Docker & Docker Compose
- AWS Account (for deployment)

### Development Setup

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd portfolio_blog
   npm install
   ```

2. **Environment Configuration**:
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Start Development Environment**:
   ```bash
   npm run docker:dev
   ```

4. **Run Database Migrations**:
   ```bash
   npm run db:migrate
   npm run db:seed  # Optional: seed with sample data
   ```

5. **Start Development Server**:
   ```bash
   npm run dev
   ```

6. **Access Applications**:
   - **Portfolio**: http://localhost:3000
   - **Admin**: http://localhost:3000/admin
   - **API**: http://localhost:3000/api

## Environment Variables

Create `.env.local` with the following variables:

```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/portfolio_blog

# NextAuth.js
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# OpenAI
OPENAI_API_KEY=your-openai-api-key

# AWS S3
AWS_S3_BUCKET=your-s3-bucket
AWS_S3_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key

# Admin Users (comma-separated emails)
ADMIN_EMAILS=admin@example.com,user@example.com
```

## Architecture

### Project Structure
```
portfolio_blog/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── admin/              # Admin dashboard pages
│   │   ├── api/                # API routes
│   │   └── projects/           # Public project pages
│   ├── components/             # React components
│   │   ├── admin/              # Admin-specific components
│   │   ├── ai/                 # AI chat components
│   │   ├── comments/           # Comment system components
│   │   └── public/             # Public-facing components
│   ├── lib/                   # Utilities and services
│   │   ├── ai.ts              # OpenAI integration
│   │   ├── auth.ts            # NextAuth.js configuration
│   │   ├── db.ts              # Database connection
│   │   ├── models/            # Database models
│   │   └── services/          # Business logic services
│   └── types/                 # TypeScript type definitions
├── docs/                      # Documentation
├── migrations/                # Database migration files
├── tests/                     # Test files
└── public/                    # Static assets
```

### Database Schema
- **portfolio_projects**: Main project data with vector embeddings
- **media_assets**: File storage metadata and optimization status
- **project_documents**: Searchable documents with embeddings
- **comments**: Nested comment system with moderation
- **chat_sessions**: AI chat conversation history
- **admin_users**: Admin user authentication and access control

### Key Features Implementation

#### AI Chat System
- Context-aware responses using project information and document embeddings
- RAG (Retrieval Augmented Generation) for accurate project information
- Conversation history and analytics
- Suggested question generation

#### Comment System
- Nested comments with threading (up to 5 levels deep)
- Real-time spam detection and content moderation
- User reporting and flagging system
- Admin moderation dashboard with bulk operations

#### Media Management
- Automatic image optimization and CDN delivery
- Video and document upload with processing
- Multiple format support and responsive delivery

## API Documentation

### Public Endpoints

#### Projects
- `GET /api/public/projects` - List all published projects
- `GET /api/public/projects/slug/[slug]` - Get project by slug
- `GET /api/public/projects/search` - Search projects

#### Comments
- `GET /api/comments?project_id=[id]` - Get project comments
- `POST /api/comments` - Submit new comment

#### AI Chat
- `GET /api/public/chat?project_id=[id]` - Get chat session
- `POST /api/public/chat` - Send chat message
- `GET /api/public/chat/suggested-questions?project_id=[id]` - Get suggested questions

### Admin Endpoints

#### Authentication Required

#### Projects
- `GET /api/projects` - List all projects (admin)
- `POST /api/projects` - Create new project
- `PUT /api/projects/[id]` - Update project
- `DELETE /api/projects/[id]` - Delete project

#### Comments
- `GET /api/admin/comments` - Get all comments for moderation
- `PUT /api/admin/comments/[id]` - Moderate comment (approve/reject/flag)
- `DELETE /api/admin/comments/[id]` - Delete comment

#### Chat
- `GET /api/chat` - Get chat sessions (admin)
- `POST /api/chat` - Send admin chat message

## Development

### Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run docker:dev` - Start with Docker containers
- `npm run test` - Run unit and integration tests
- `npm run test:e2e` - Run E2E tests
- `npm run test:coverage` - Generate test coverage report
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:reset` - Reset and reseed database

## Deployment

### AWS Amplify (Console-based)

1. **Connect Repository**:
   - Go to AWS Amplify Console
   - Click "New App" → "Connect an existing Git repository"
   - Connect your GitHub repository

2. **Configure Build Settings**:
   - Build command: `npm run build`
   - Output directory: `.next`
   - Environment variables: Add all required environment variables

3. **Database Setup**:
   - Go to AWS RDS in Console
   - Create PostgreSQL database instance
   - Enable pgvector extension
   - Update connection string in Amplify environment variables

4. **S3 Configuration**:
   - Create S3 bucket for media storage
   - Update CORS configuration
   - Set up IAM policies for bucket access

### Docker Deployment

1. **Build Docker Image**:
   ```bash
   npm run docker:build
   ```

2. **Run with Docker Compose**:
   ```bash
   npm run docker:up
   ```

3. **Production Environment**:
   ```bash
   # Set NODE_ENV=production
   # Configure production database URL
   # Set up SSL certificates
   ```

## Testing

### Running Tests

```bash
# Unit and Integration Tests
npm test

# E2E Tests
npm run test:e2e

# Test Coverage
npm run test:coverage

# Type Checking
npm run type-check
```

### Test Structure
- `tests/unit/` - Unit tests for individual functions and components
- `tests/integration/` - Integration tests for API workflows
- `tests/e2e/` - End-to-end tests with Playwright

### Coverage Target
- Aim for 70%+ code coverage across all modules
- Critical business logic should have 90%+ coverage

## Performance Optimization

### Image Optimization
- Automatic responsive image generation
- WebP format support with fallbacks
- Lazy loading for below-fold images
- CDN delivery for static assets

### Database Performance
- Vector indexes for AI embeddings search
- Composite indexes for common query patterns
- Connection pooling and query optimization
- Caching layer for frequently accessed data

### API Performance
- Response caching for static data
- Pagination for large datasets
- Efficient query patterns with proper indexing
- Request validation and rate limiting

## Security

### Authentication & Authorization
- NextAuth.js with OAuth providers (Google, GitHub)
- Admin user validation and role-based access
- Secure session management with proper token handling
- CSRF protection for state-changing operations

### Content Security
- Input validation and sanitization
- XSS protection with content security policy
- SQL injection prevention with parameterized queries
- File upload security with type and size validation

### Data Protection
- Email privacy and user data protection
- GDPR compliance considerations
- Secure password storage and handling
- Audit trails for admin actions

## Monitoring & Error Handling

### Error Monitoring
- Comprehensive error logging and tracking
- User-friendly error messages
- Graceful degradation for service failures
- Performance monitoring and alerting

### Analytics
- User engagement tracking
- AI chat usage analytics
- Comment system statistics
- Performance metrics and monitoring

## Contributing

### Development Workflow
1. Create feature branch from `main`
2. Implement changes with comprehensive testing
3. Run full test suite and ensure coverage
4. Submit pull request with detailed description
5. Code review and merge process

### Code Standards
- TypeScript for type safety
- ESLint and Prettier for code formatting
- Component-based architecture
- Comprehensive test coverage
- Semantic versioning

### Git Workflow
- Feature branches for new development
- Main branch for production-ready code
- Descriptive commit messages
- Proper branch protection rules

## Troubleshooting

### Common Issues

#### Database Connection
- Verify PostgreSQL is running and accessible
- Check database connection string in environment variables
- Ensure pgvector extension is installed

#### Authentication Issues
- Verify OAuth provider credentials
- Check NEXTAUTH_SECRET is configured
- Ensure callback URLs are properly configured

#### File Upload Issues
- Verify AWS S3 credentials and permissions
- Check bucket CORS configuration
- Ensure file size limits are appropriate

#### AI Features
- Verify OpenAI API key is valid and has sufficient credits
- Check database vector indexes are properly configured
- Ensure content embeddings are generated

### Getting Help
- Check the documentation in `/docs/` directory
- Review GitHub issues for similar problems
- Enable debug logging for detailed error information
- Contact the development team for support

## License

This project is licensed under the MIT License. See the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the GitHub repository
- Review the documentation and troubleshooting guides
- Contact the development team for critical issues