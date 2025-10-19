---
description: "Implementation tasks for Portfolio Blog feature with AWS Console-based Amplify deployment + Docker development strategy"
---

# Tasks: Portfolio Blog

**Input**: Design documents from `/specs/001-specify-scripts-bash/`
**Prerequisites**: plan.md (tech stack), spec.md (user stories), data-model.md (database schema), contracts/ (API endpoints), research.md (AWS Console decisions), quickstart.md (setup scenarios)

**Tests**: Tests are included as the specification requests comprehensive testing with 70% coverage target

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions
- **Next.js 15 App Router**: `src/app/`, `src/components/`, `src/lib/`, `tests/`
- **Database**: `migrations/`, `scripts/`
- **Docker**: `Dockerfile.dev`, `docker-compose.yml` (no production Dockerfile needed)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure with AWS Console-based Amplify deployment strategy

- [ ] T001 Initialize Next.js 15 project with TypeScript and required dependencies in package.json
- [ ] T002 Create project structure following Next.js 15 App Router conventions
- [ ] T003 [P] Configure ESLint and Prettier for TypeScript in .eslintrc.json and .prettierrc
- [ ] T004 [P] Setup TypeScript configuration in tsconfig.json with strict mode
- [ ] T005 Create Docker development environment with docker-compose.yml
- [ ] T006 [P] Create Dockerfile.dev for development containers only
- [ ] T007 Note: No production Dockerfile needed (AWS Amplify Console handles build/deployment)
- [ ] T008 [P] Configure Vitest for unit testing in vitest.config.ts
- [ ] T009 [P] Configure Playwright for E2E testing in playwright.config.ts
- [ ] T010 Create environment configuration files (.env.example, .env.local)
- [ ] T011 [P] Create AWS Amplify Console setup documentation in docs/amplify-setup.md
- [ ] T012 Create development setup script in scripts/dev-setup.sh
- [ ] T013 [P] Create database migration scripts in scripts/migrate.ts
- [ ] T014 Create database seeding script in scripts/seed.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T015 Setup PostgreSQL database schema with pgvector extension in migrations/001_initial_schema.sql
- [ ] T016 [P] Create database connection utility in src/lib/db.ts with environment-specific configuration
- [ ] T017 [P] Setup NextAuth.js configuration in src/lib/auth.ts with OAuth providers
- [ ] T018 Create middleware for authentication in src/middleware.ts
- [ ] T019 [P] Setup AWS S3 client configuration in src/lib/storage.ts
- [ ] T020 Setup OpenAI client configuration in src/lib/ai.ts
- [ ] T021 [P] Create base API error handling in src/lib/errors.ts
- [ ] T022 Create logging utility in src/lib/logger.ts
- [ ] T023 [P] Create type definitions in src/types/index.ts based on data model
- [ ] T024 Setup environment configuration management in src/lib/config.ts
- [ ] T025 Create health check API endpoint in src/app/api/health/route.ts

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Portfolio Project Management (Priority: P1) 🎯 MVP

**Goal**: Enable admin users to create, edit, and manage portfolio projects with media uploads through an admin interface.

**Independent Test**: Can be fully tested by accessing admin interface, creating a new portfolio project with all media types, and verifying the project is stored and editable.

### Tests for User Story 1 ⚠️

**NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T026 [P] [US1] Unit test for portfolio project model in tests/unit/models/project.test.ts
- [ ] T027 [P] [US1] Unit test for media asset handling in tests/unit/lib/media.test.ts
- [ ] T028 [P] [US1] Integration test for project CRUD API in tests/integration/api/projects.test.ts
- [ ] T029 [P] [US1] E2E test for admin project management in tests/e2e/admin-projects.spec.ts
- [ ] T030 [P] [US1] Contract test for file upload API in tests/contract/api/upload.test.ts

### Implementation for User Story 1

- [ ] T031 [P] [US1] Create PortfolioProject model in src/lib/models/project.ts
- [ ] T032 [P] [US1] Create MediaAsset model in src/lib/models/media.ts
- [ ] T033 [P] [US1] Create ProjectDocument model in src/lib/models/document.ts
- [ ] T034 [US1] Implement ProjectService in src/lib/services/project.ts (depends on T031, T032, T033)
- [ ] T035 [US1] Implement MediaService for S3 uploads in src/lib/services/media.ts
- [ ] T036 [US1] Implement DocumentService for AI processing in src/lib/services/document.ts
- [ ] T037 [P] [US1] Create admin project list page in src/app/admin/projects/page.tsx
- [ ] T038 [P] [US1] Create admin project create/edit form in src/app/admin/projects/[id]/page.tsx
- [ ] T039 [P] [US1] Create file upload component in src/components/admin/FileUpload.tsx
- [ ] T040 [P] [US1] Create project form component in src/components/admin/ProjectForm.tsx
- [ ] T041 [US1] Implement project API routes in src/app/api/projects/route.ts
- [ ] T042 [US1] Implement single project API routes in src/app/api/projects/[id]/route.ts
- [ ] T043 [US1] Implement file upload API in src/app/api/upload/route.ts
- [ ] T044 [P] [US1] Create admin layout component in src/app/admin/layout.tsx
- [ ] T045 [US1] Add validation and error handling for project operations
- [ ] T046 [US1] Add logging for project management operations

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Public Portfolio Viewing (Priority: P1)

**Goal**: Enable website visitors to browse and view portfolio projects in an organized, responsive format.

**Independent Test**: Can be fully tested by visiting the public portfolio pages and verifying all project information displays correctly and navigation works smoothly.

### Tests for User Story 2 ⚠️

- [ ] T047 [P] [US2] Unit test for project display logic in tests/unit/components/ProjectCard.test.tsx
- [ ] T048 [P] [US2] Integration test for public API endpoints in tests/integration/api/public.test.ts
- [ ] T049 [P] [US2] E2E test for portfolio browsing in tests/e2e/portfolio-browse.spec.ts
- [ ] T050 [P] [US2] Performance test for project loading in tests/performance/project-load.test.ts

### Implementation for User Story 2

- [ ] T051 [P] [US2] Create public portfolio homepage in src/app/page.tsx
- [ ] T052 [P] [US2] Create project detail page in src/app/projects/[slug]/page.tsx
- [ ] T053 [P] [US2] Create project grid component in src/components/portfolio/ProjectGrid.tsx
- [ ] T054 [P] [US2] Create project card component in src/components/portfolio/ProjectCard.tsx
- [ ] T055 [P] [US2] Create project detail component in src/components/portfolio/ProjectDetail.tsx
- [ ] T056 [P] [US2] Create search and filter component in src/components/portfolio/ProjectFilters.tsx
- [ ] T057 [P] [US2] Create media gallery component in src/components/portfolio/MediaGallery.tsx
- [ ] T058 [US2] Implement public API routes for projects in src/app/api/public/projects/route.ts
- [ ] T059 [US2] Implement search functionality in src/lib/services/search.ts
- [ ] T060 [US2] Add responsive design with Tailwind CSS
- [ ] T061 [US2] Integrate with User Story 1 components for data display

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Interactive Portfolio Explanation Bot (Priority: P2)

**Goal**: Enable visitors to ask questions about portfolio projects and receive intelligent, context-aware answers using RAG and MCP.

**Independent Test**: Can be fully tested by accessing the chat interface, asking various questions about projects, and verifying the bot provides relevant, accurate answers based on project documentation.

### Tests for User Story 3 ⚠️

- [ ] T062 [P] [US3] Unit test for RAG functionality in tests/unit/lib/rag.test.ts
- [ ] T063 [P] [US3] Unit test for AI chat service in tests/unit/services/chat.test.ts
- [ ] T064 [P] [US3] Integration test for chat API in tests/integration/api/chat.test.ts
- [ ] T065 [P] [US3] E2E test for chat interface in tests/e2e/portfolio-chat.spec.ts

### Implementation for User Story 3

- [ ] T066 [P] [US3] Create vector similarity search function in src/lib/rag/similarity.ts
- [ ] T067 [P] [US3] Create document processing service in src/lib/rag/processor.ts
- [ ] T068 [P] [US3] Create MCP database integration in src/lib/mcp/database.ts
- [ ] T069 [US3] Implement ChatService with RAG in src/lib/services/chat.ts (depends on T066, T067, T068)
- [ ] T070 [P] [US3] Create chat interface component in src/components/chat/ChatInterface.tsx
- [ ] T071 [P] [US3] Create suggested questions component in src/components/chat/SuggestedQuestions.tsx
- [ ] T072 [P] [US3] Create message display component in src/components/chat/MessageDisplay.tsx
- [ ] T073 [US3] Implement chat API endpoint in src/app/api/chat/route.ts
- [ ] T074 [US3] Add embedding generation for new projects in ProjectService
- [ ] T075 [US3] Integrate chat component into project detail pages

**Checkpoint**: User Stories 1, 2, AND 3 should now be independently functional

---

## Phase 6: User Story 4 - Comment System (Priority: P3)

**Goal**: Enable visitors to post comments on portfolio projects with IP tracking and admin moderation capabilities.

**Independent Test**: Can be fully tested by posting comments as different visitors, verifying IP tracking works, and testing admin comment capabilities.

### Tests for User Story 4 ⚠️

- [ ] T076 [P] [US4] Unit test for comment model in tests/unit/models/comment.test.ts
- [ ] T077 [P] [US4] Unit test for spam detection in tests/unit/lib/spam.test.ts
- [ ] T078 [P] [US4] Integration test for comment API in tests/integration/api/comments.test.ts
- [ ] T079 [P] [US4] E2E test for comment system in tests/e2e/portfolio-comments.spec.ts

### Implementation for User Story 4

- [ ] T080 [P] [US4] Create Comment model in src/lib/models/comment.ts
- [ ] T081 [P] [US4] Create spam detection utility in src/lib/spam/detection.ts
- [ ] T082 [US4] Implement CommentService in src/lib/services/comment.ts (depends on T080, T081)
- [ ] T083 [P] [US4] Create comment component in src/components/comments/CommentSection.tsx
- [ ] T084 [P] [US4] Create comment form component in src/components/comments/CommentForm.tsx
- [ ] T085 [P] [US4] Create admin comment moderation component in src/components/admin/CommentModeration.tsx
- [ ] T086 [US4] Implement comment API routes in src/app/api/comments/route.ts
- [ ] T087 [US4] Implement comment moderation API in src/app/api/admin/comments/route.ts
- [ ] T088 [US4] Add IP tracking and user agent capture
- [ ] T089 [US4] Integrate comments into project detail pages

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T090 [P] Create comprehensive documentation in docs/
- [ ] T091 [P] Code cleanup and refactoring across all components
- [ ] T092 Performance optimization for image loading and API responses
- [ ] T093 [P] Add comprehensive unit tests to reach 70% coverage target
- [ ] T094 Security hardening for all API endpoints
- [ ] T095 [P] Run quickstart.md validation in both Docker and AWS scenarios
- [ ] T096 Setup optional GitHub Actions for testing only in .github/workflows/test.yml
- [ ] T097 Configure error monitoring and alerting
- [ ] T098 Add accessibility improvements (ARIA labels, keyboard navigation)
- [ ] T099 Final integration testing across all user stories

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4)
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Integrates with US1 data but independently testable
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - Depends on US1 for project data, US2 for integration
- **User Story 4 (P3)**: Can start after Foundational (Phase 2) - Depends on US1 for project association

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, US1 and US2 can start in parallel (both P1)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Unit test for portfolio project model in tests/unit/models/project.test.ts"
Task: "Unit test for media asset handling in tests/unit/lib/media.test.ts"
Task: "Integration test for project CRUD API in tests/integration/api/projects.test.ts"
Task: "E2E test for admin project management in tests/e2e/admin-projects.spec.ts"
Task: "Contract test for file upload API in tests/contract/api/upload.test.ts"

# Launch all models for User Story 1 together:
Task: "Create PortfolioProject model in src/lib/models/project.ts"
Task: "Create MediaAsset model in src/lib/models/media.ts"
Task: "Create ProjectDocument model in src/lib/models/document.ts"

# Launch all admin components together:
Task: "Create admin project list page in src/app/admin/projects/page.tsx"
Task: "Create file upload component in src/components/admin/FileUpload.tsx"
Task: "Create project form component in src/components/admin/ProjectForm.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T014)
2. Complete Phase 2: Foundational (T015-T025) - CRITICAL
3. Complete Phase 3: User Story 1 (T026-T046)
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (P1)
   - Developer B: User Story 2 (P1)
3. After US1/US2 complete:
   - Developer A: User Story 3 (P2)
   - Developer B: User Story 4 (P3)
4. Stories complete and integrate independently

### AWS Console + Docker Strategy Notes

- **Development**: Use Docker Compose for local development with PostgreSQL + pgvector
- **Production**: AWS Amplify Console with GitHub integration (no CLI needed)
- **Database**: Development uses Docker PostgreSQL, Production uses AWS RDS PostgreSQL + pgvector
- **Storage**: AWS S3 for media files (consistent across environments)
- **Testing**: Run tests in Docker containers; optional GitHub Actions for testing only
- **Deployment**: Automatic deployment via AWS Amplify Console when pushing to main branch
- **Dockerfiles**: Only development Dockerfile needed; no production Dockerfile required

---

## Task Summary

- **Total Tasks**: 99 tasks
- **Task Count per User Story**:
  - User Story 1: 20 tasks (including tests)
  - User Story 2: 14 tasks (including tests)
  - User Story 3: 13 tasks (including tests)
  - User Story 4: 13 tasks (including tests)
- **Parallel Opportunities**: 78 tasks marked as [P] (79%)
- **Test Coverage**: Comprehensive testing with unit, integration, E2E, and contract tests
- **Independent Test Criteria**: Each user story has clear independent validation criteria

## AWS Console-Based Deployment Updates

**Key Changes from CLI to Console-based deployment**:
- **T007**: Explicitly notes no production Dockerfile needed
- **T011**: Creates AWS Amplify Console setup documentation instead of CLI configuration
- **T096**: Optional GitHub Actions for testing only (not deployment)
- **Deployment Strategy**: Automatic deployment via Console GitHub integration
- **Environment Management**: All production environment variables configured in AWS Console

## MVP Scope

**Recommended MVP**: User Story 1 only (Portfolio Project Management)
- Tasks T001-T046 (Setup, Foundational, US1 implementation)
- Delivers core admin functionality for portfolio management
- Can be deployed and tested independently
- Foundation for subsequent user stories

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- AWS Console-based Amplify deployment eliminates need for CLI and production Dockerfiles
- Environment configuration managed through AWS Console interface