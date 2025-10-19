# 포트폴리오 블로그 사전 배포 체크리스트 및 실행 계획

**버전**: 1.0
**생성일**: 2025-10-19
**프로젝트**: Portfolio Blog
**상태**: 배포 준비 단계

---

## 📋 개요

본 문서는 현재 구현된 포트폴리오 블로그 프로젝트를 개발 환경 및 운영 환경에서 정상적으로 실행하기 위해 필요한 선행 작업들을 체계적으로 정리한 실행 계획서입니다. 모든 작업은 완료 여부를 확인할 수 있는 체크리스트와 함께 구성되어 있습니다.

---

## 🎯 실행 목표

- ✅ 개발 환경에서 모든 기능이 정상적으로 작동하는지 확인
- ✅ 운영 환경 배포를 위한 모든 준비가 완료되었는지 검증
- ✅ 모든 필수 서비스가 안정적으로 실행되는지 보장
- ✅ 성능 및 보안 요구사항이 충족되는지 검증

---

## 📊 현재 프로젝트 상태 분석

### 구현된 기능 목록
- **✅ 포트폴리오 프로젝트 관리** (User Story 1)
- **✅ 공개 포트폴리오 조회** (User Story 2)
- **✅ AI 기반 설명 챗봇** (User Story 3)
- **✅ 댓글 시스템** (User Story 4)
- **✅ 관리자 대시보드**
- **✅ 인증 및 권한 관리**
- **✅ 미디어 파일 관리**

### 기술 스택 현황
- **프레임워크**: Next.js 15 + TypeScript
- **데이터베이스**: PostgreSQL + pgvector
- **스토리지**: MinIO (개발) / AWS S3 (운영)
- **AI 서비스**: OpenAI API
- **인증**: NextAuth.js
- **테스팅**: Vitest + Playwright

---

## 🚨 필수 선행 작업 체크리스트

### **Phase 1: 환경 설정 및 준비** ⏱️ 예상 시간: 30분

| 번호 | 작업 항목 | 상태 | 담당자 | 확인 방법 | 완료 조건 |
|------|----------|------|--------|----------|----------|
| 1.1 | Node.js 버전 확인 (18+ 요구) | ⏳ 개발자 | `node --version` | 18.0.0 이상 | |
| 1.2 | Docker 및 Docker Compose 설치 | ⏳ 개발자 | `docker --version`, `docker-compose --version` | 버전 정보 출력 | |
| 1.3 | PostgreSQL pgvector 확장 확인 | ⏳ 개발자 | Docker 실행 후 확인 | pgvector 확장 활성화 | |
| 1.4 | 개발 환경 변수 설정 (.env.local) | ⏳ 개발자 | 파일 존재 확인 | 모든 필수 변수 설정 | |
| 1.5 | 프로젝트 의존성 설치 | ⏳ 개발자 | `npm install --legacy-peer-deps` | 설치 완료, 오류 없음 | |
| 1.6 | 데이터베이스 마이그레이션 실행 | ⏳ 개발자 | `npm run db:migrate` | 모든 테이블 생성 | |
| 1.7 | 샘플 데이터 시드 (선택 사항) | ⏳ 개발자 | `npm run db:seed` | 샘플 데이터 삽입 | |

### **Phase 2: 외부 서비스 연동** ⏱️ 예상 시간: 45분

| 번호 | 작업 항목 | 상태 | 담당자 | 확인 방법 | 완료 조건 |
|------|----------|------|--------|----------|----------|
| 2.1 | OpenAI API 키 발급 및 설정 | ⏳ 개발자 | API 테스트 | 키 유효성 확인 | |
| 2.2 | Google OAuth 앱 등록 | ⏳ 개발자 | 로그인 테스트 | 클라이언트 ID/시크릿 발급 | |
| 2.3 | GitHub OAuth 앱 등록 | ⏳ 개발자 | 로그인 테스트 | 클라이언트 ID/시크릿 발급 | |
| 2.4 | AWS 계정 설정 (운영 준비) | ⏳ 개발자 | 콘솔 접근 | AWS 자격 증명 | |
| 2.5 | AWS S3 버킷 생성 | ⏳ 개발자 | 버킷 접근 테스트 | 버킷 생성 및 접근 권한 | |
| 2.6 | AWS RDS PostgreSQL 인스턴스 준비 | ⏳ 개발자 | 인스턴스 상태 확인 | 인스턴스 생성 및 pgvector 설정 | |

### **Phase 3: 개발 환경 실행 테스트** ⏱️ 예상 시간: 60분

| 번호 | 작업 항목 | 상태 | 담당자 | 확인 방법 | 완료 조건 |
|------|----------|------|--------|----------|----------|
| 3.1 | Docker 환경 시작 | ⏳ 개발자 | `npm run docker:dev` | 모든 컨테이너 실행 | |
| 3.2 | 데이터베이스 연결 확인 | ⏳ 개발자 | 로그 확인 | DB 연결 성공 메시지 | |
| 3.3 | MinIO 스토리지 접속 확인 | ⏳ 개발자 | MinIO 콘솔 접속 | http://localhost:9001 접속 가능 | |
| 3.4 | Next.js 개발 서버 시작 | ⏳ 개발자 | `npm run dev` | http://localhost:3000 접속 | |
| 3.5 | 관리자 로그인 기능 테스트 | ⏳ 개발자 | OAuth 로그인 시도 | Google/GitHub 로그인 성공 | |
| 3.6 | 포트폴리오 생성 기능 테스트 | ⏳ 개발자 | 프로젝트 생성 시도 | 프로젝트 저장 및 목록 표시 | |
| 3.7 | 미디어 업로드 기능 테스트 | ⏳ 개발자 | 이미지/동영상 업로드 | MinIO에 파일 저장 | |
| 3.8 | AI 챗봇 기능 테스트 | ⏳ 개발자 | 질문 시도 | 관련 답변 제공 | |
| 3.9 | 댓글 시스템 기능 테스트 | ⏳ 개발자 | 댓글 작성 시도 | 댓글 저장 및 표시 | |
| 3.10 | 공개 포트폴리오 페이지 확인 | ⏳ 개발자 | 페이지 방문 | 프로젝트 목록 및 상세 정보 표시 | |

### **Phase 4: 품질 보증 및 테스트** ⏱️ 예상 시간: 90분

| 번호 | 작업 항목 | 상태 | 담당자 | 확인 방법 | 완료 조건 |
|------|----------|------|--------|----------|----------|
| 4.1 | 유닛 테스트 실행 | ⏳ 개발자 | `npm test` | 45+ 테스트 통과 | |
| 4.2 | 통합 테스트 실행 | ⏳ 개발자 | `npm run test:integration` | API 통합 테스트 통과 | |
| 4.3 | E2E 테스트 실행 | ⏳ 개발자 | `npm run test:e2e` | 사용자 시나리오 테스트 통과 | |
| 4.4 | 코드 커버리지 확인 | ⏳ 개발자 | `npm run test:coverage` | 70% 이상 커버리지 | |
| 4.5 | 타입 검사 실행 | ⏳ 개발자 | `npm run type-check` | 타입 오류 없음 | |
| 4.6 | 린팅 테스트 | ⏳ 개발자 | `npm run build` | 빌드 성공 | |
| 4.7 | 보안 취약점 스캔 | ⏳ 개발자 | `npm audit` | 심각 취약점 없음 | |
| 4.8 | 성능 벤치마크 테스트 | ⏳ 개발자 | Lighthouse 테스트 | 성능 점수 85점 이상 | |

### **Phase 5: 운영 환경 준비** ⏱️ 예상 시간: 120분

| 번호 | 작업 항목 | 상태 | 담당자 | 확인 방법 | 완료 조건 |
|------|----------|------|--------|----------|----------|
| 5.1 | AWS Amplify Console 프로젝트 생성 | ⏳ 개발자 | Amplify 콘솔 접속 | 프로젝트 생성 완료 | |
| 5.2 | GitHub 리포지토리 연결 | ⏳ 개발자 | 리포지토리 연결 확인 | 자동 빌드 설정 완료 | |
| 5.3 | 빌드 설정 구성 | ⏳ 개발자 | 빌드 명령어 설정 | `npm run build` | |
| 5.4 | 환경 변수 설정 (운영) | ⏳ 개발자 | 모든 변수 설정 | 프로덕션 환경 변수 완료 | |
| 5.5 | AWS RDS 데이터베이스 설정 | ⏳ 개발자 | RDS 인스턴스 설정 | PostgreSQL + pgvector 실행 | |
| 5.6 | 데이터베이스 마이그레이션 | ⏳ 개발자 | 마이그레이션 실행 | 운영 DB 스키마 적용 | |
| 5.7 | AWS S3 버킷 CORS 설정 | ⏳ 개발자 | CORS 정책 설정 | 파일 업로드 가능 | |
| 5.8 | 도메인 설정 (선택 사항) | ⏳ 개발자 | DNS 설정 | HTTPS 접속 가능 | |
| 5.9 | SSL 인증서 설정 | ⏳ 개발자 | HTTPS 적용 | SSL 인증서 발급 및 적용 | |
| 5.10 | 모니터링 및 로깅 설정 | ⏳ 개발자 | CloudWatch 설정 | 로그 및 메트릭 수집 | |

### **Phase 6: 배포 및 검증** ⏱️ 예상 시간: 60분

| 번호 | 작업 항목 | 상태 | 담당자 | 확인 방법 | 완료 조건 |
|------|----------|------|--------|----------|----------|
| 6.1 | 메인 브랜치에 코드 푸시 | ⏳ 개발자 | GitHub push | 자동 빌드 시작 | |
| 6.2 | Amplify 빌드 모니터링 | ⏳ 개발자 | 빌드 로그 확인 | 빌드 성공 완료 | |
| 6.3 | 운영 환경 URL 접속 테스트 | ⏳ 개발자 | 사이트 방문 | 사이트 정상 접속 | |
| 6.4 | 기능 테스트 (운영 환경) | ⏳ 개발자 | 핵심 기능 테스트 | 모든 기능 정상 작동 | |
| 6.5 | 성능 테스트 (운영 환경) | ⏳ 개발자 | 로드 속도 테스트 | 3초 이내 로드 | |
| 6.6 | 데이터베이스 연결 확인 | ⏳ 개발자 | DB 상태 확인 | RDS 연결 정상 | |
| 6.7 | AI 기능 테스트 (운영) | ⏳ 개발자 | 챗봇 기능 테스트 | AI 응답 정상 | |
| 6.8 | 미디어 업로드 테스트 (운영) | ⏳ 개발자 | 파일 업로드 테스트 | S3에 파일 저장 | |

---

## 🔧 상세 실행 지침

### 환경 변수 상세 설정

#### 개발 환경 (.env.local)
```bash
# 데이터베이스
DATABASE_URL=postgresql://postgres:password@localhost:5432/portfolio_blog

# MinIO 스토리지
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
AWS_S3_BUCKET=dev-portfolio-blog
AWS_REGION=us-east-1
MINIO_ENDPOINT=http://localhost:9000

# 인증
NEXTAUTH_SECRET=your-super-secret-key-min-32-characters-long
NEXTAUTH_URL=http://localhost:3000

# OAuth 제공업체
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# AI 서비스
OPENAI_API_KEY=sk-your-openai-api-key-here

# 관리자 이메일
ADMIN_EMAILS=your-email@example.com

# 개발 환경
NODE_ENV=development
```

#### 운영 환경 (AWS Amplify)
```bash
# AWS RDS
DATABASE_URL=postgresql://username:password@your-rds-host.rds.amazonaws.com:5432/portfolio_blog

# AWS S3
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_S3_BUCKET=your-production-bucket-name
AWS_REGION=us-east-1

# 인증
NEXTAUTH_SECRET=production-super-secret-key-32-chars-long-minimum
NEXTAUTH_URL=https://yourdomain.com

# OAuth 제공업체
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# AI 서비스
OPENAI_API_KEY=sk-your-production-openai-key

# 관리자 이메일
ADMIN_EMAILS=admin@yourdomain.com,your-email@yourdomain.com

# 운영 환경
NODE_ENV=production
```

---

## 🚨 중요 참고사항

### 보안 주의사항
- **절대로** `.env.local` 파일을 Git에 커밋하지 마세요
- **운영 환경** 환경 변수는 AWS Amplify Console에서 안전하게 관리하세요
- **API 키**는 최소 권한 원칙으로 발급받으세요
- **정기적으로** 의존성 보안 업데이트를 실행하세요

### 성능 최적화
- **이미지** 최적화를 위해 WebP 형식을 사용하세요
- **코드 스플리팅**을 통해 번들 크기를 최소화하세요
- **CDN**을 통해 정적 자원 전송 속도를 향상시키세요

### 모니터링
- **애플리케이션 성능**을 지속적으로 모니터링하세요
- **데이터베이스 성능**을 정기적으로 확인하세요
- **에러 로그**를 적극적으로 검토하고 분석하세요

---

## 📞 지원 및 문제 해결

### 일반적인 문제
1. **의존성 충돌**: `rm -rf node_modules package-lock.json && npm install --legacy-peer-deps`
2. **Docker 컨테이너 문제**: `docker-compose down && docker-compose up --build`
3. **데이터베이스 연결**: 환경 변수 및 네트워크 설정 확인
4. **권한 문제**: IAM 역할 및 정책 확인

### 긴급 지원
- **개발자 문서**: `/docs/` 디렉토리 참조
- **GitHub Issues**: 프로젝트 리포지토리에 이슈 생성
- **팀 연락**: 프로젝트 관리자에게 직접 연락

---

## ✅ 완료 확인 기준

본 체크리스트의 모든 항목이 "완료" 상태로 표시되고, 각 항목의 "완료 조건"이 충족되면 프로젝트는 개발 및 운영 환경 모두에서 정상적으로 실행될 준비가 완료된 것입니다.

---
🚀 실행 방법

개발 환경 실행

# 1. 환경 설정
cp .env.example .env.local
# .env.local 파일에 필요한 변수들을 설정

  # 2. 의존성 설치
  npm install --legacy-peer-deps

  # 3. Docker 환경 시작
  npm run docker:dev

  # 4. 데이터베이스 마이그레이션
  npm run db:migrate

  # 5. Next.js 개발 서버 시작
  npm run dev

  # 6. 브라우저에서 확인
  # - 개발 서버: http://localhost:3000
  # - MinIO 콘솔: http://localhost:9001

  운영 환경 실행

  # 1. AWS Amplify 설정
  # AWS Amplify Console에서 프로젝트 생성
  # GitHub 리포지토리 연결
  # 환경 변수 설정

  # 2. AWS RDS 설정
  # PostgreSQL 인스턴스 생성
  # pgvector 확장 설치
  # 데이터베이스 마이그레이션

  # 3. AWS S3 설정
  # 버킷 생성
  # CORS 정책 설정
  # 접근 권한 설정

  # 4. 코드 배포
  git add .
  git commit -m "Deploy portfolio blog"
  git push origin main

  # 5. 운영 환경 테스트
  # 배포된 사이트 접속 및 기능 확인

## 📝 변경 기록

| 버전 | 날짜 | 변경 내용 | 작성자 |
|------|------|----------|--------|
| 1.0 | 2025-10-19 | 초기 생성, 전체 선행 작업 체크리스트 구성 | AI Assistant |

---

*본 문서는 프로젝트 배포 전 반드시 검토하고 모든 항목을 완료해야 합니다.*