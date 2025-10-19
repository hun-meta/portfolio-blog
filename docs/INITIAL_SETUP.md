## 🛠️ 완벽한 환경 설정 가이드

-----

### 1\. 환경 변수 설정

**개발 환경(.env.local)**

프로젝트 루트에 `.env.local` 파일을 생성합니다:

```
# 데이터베이스 설정 (Docker PostgreSQL)
DATABASE_URL=postgresql://postgres:password@localhost:5432/portfolio_blog

# MinIO 스토리지 설정 (개발용 S3 호환)
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
AWS_S3_BUCKET=dev-portfolio-blog
AWS_REGION=us-east-1
MINIO_ENDPOINT=http://localhost:9000

# 인증 설정
NEXTAUTH_SECRET=your-super-secret-key-min-32-characters-long
NEXTAUTH_URL=http://localhost:3000

# OAuth 제공업체 (로그인 필수)
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# OpenAI AI 설정 (채팅 기능 필수)
OPENAI_API_KEY=sk-your-openai-api-key-here

# 관리자 사용자 (쉼표로 구분된 이메일)
ADMIN_EMAILS=your-email@example.com,admin@example.com

# 개발 설정
NODE_ENV=development
```

**운영 환경 변수**

AWS Amplify Console (운영 환경):

```
# 데이터베이스 (AWS RDS)
DATABASE_URL=postgresql://username:password@your-rds-host.rds.amazonaws.com:5432/portfolio_blog

# AWS S3 (운영 스토리지)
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

# OpenAI
OPENAI_API_KEY=sk-your-production-openai-key

# 관리자 사용자
ADMIN_EMAILS=admin@yourdomain.com,your-email@yourdomain.com

# 운영 환경
NODE_ENV=production
```

-----

### 2\. 사전 준비 사항 설치

**시스템 요구 사항**

  * **Node.js 18+** (최신 버전 권장)
  * **Docker & Docker Compose** (로컬 개발용)
  * **Git** (버전 관리용)

**종속성 설치**

```bash
# 프로젝트 종속성 설치
npm install --legacy-peer-deps
```

-----

### 3\. API 키 발급

**OpenAI API 키**

1.  [https://platform.openai.com/](https://platform.openai.com/) 로 이동합니다.
2.  가입/로그인합니다.
3.  **API Keys** → **Create new secret key** 로 이동합니다.
4.  키를 복사합니다 (sk-로 시작).

**Google OAuth**

1.  [https://console.cloud.google.com/](https://console.cloud.google.com/) 로 이동합니다.
2.  새 프로젝트를 생성하거나 기존 프로젝트를 선택합니다.
3.  **Google+ API**를 활성화합니다.
4.  **Credentials** → **Create credentials** → **OAuth client ID** 로 이동합니다.
5.  **승인된 리디렉션 URI**에 `http://localhost:3000/api/auth/callback/google` 을 추가합니다.
6.  클라이언트 ID와 클라이언트 시크릿을 복사합니다.

**GitHub OAuth**

1.  [https://github.com/settings/developers](https://github.com/settings/developers) 로 이동합니다.
2.  **OAuth Apps** → **New OAuth App** 을 선택합니다.
3.  다음과 같이 설정합니다:
      * Application name: `Portfolio Blog`
      * Homepage URL: `http://localhost:3000`
      * Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4.  클라이언트 ID와 클라이언트 시크릿을 복사합니다.

-----

### 4\. 개발 서버 시작

**옵션 1: Docker 개발 (권장)**

```bash
# 모든 서비스 시작 (Next.js, PostgreSQL, Redis, MinIO)
npm run docker:dev
```

이 명령은 다음을 시작합니다:

  * Next.js 앱: `http://localhost:3000`
  * PostgreSQL 데이터베이스: `localhost:5432`
  * Redis 캐시: `localhost:6379`
  * MinIO 스토리지: `http://localhost:9000` (API) 및 `http://localhost:9001` (콘솔)

**옵션 2: 로컬 개발 전용**

```bash
# Next.js만 시작 (수동 데이터베이스 설정 필요)
npm run dev
```

-----

### 5\. 초기 데이터베이스 설정

**Docker 사용 시 (자동)**

`npm run docker:dev`를 실행하면 데이터베이스가 자동으로 설정됩니다.

**수동 데이터베이스 설정**

Docker를 사용하지 않는 경우:

```bash
# 데이터베이스 마이그레이션 실행
npm run db:migrate

# 선택 사항: 샘플 데이터로 시드
npm run db:seed
```

-----

### 6\. 설정 확인

**애플리케이션 확인**

1.  `http://localhost:3000` 을 엽니다.
2.  포트폴리오 홈페이지가 보여야 합니다.
3.  관리자 인터페이스: `http://localhost:3000/admin`

**MinIO 콘솔 확인**

1.  `http://localhost:9001` 을 엽니다.
2.  `minioadmin / minioadmin` 으로 로그인합니다.
3.  `dev-portfolio-blog` 버킷이 보여야 합니다.

**데이터베이스 연결 확인**

애플리케이션이 PostgreSQL에 오류 없이 연결되어야 합니다.

-----

### 7\. 개발 워크플로우

**일일 개발**

```bash
# 개발 환경 시작
npm run docker:dev

# 다른 터미널에서 테스트 실행
npm test

# 운영 테스트용 빌드
npm run build
```

**프로젝트 구조**

```
portfolio_blog/
├── src/                      # 소스 코드
│   ├── app/                  # Next.js 페이지
│   ├── components/           # React 컴포넌트
│   ├── lib/                  # 유틸리티 및 서비스
│   └── types/                # TypeScript 타입
├── tests/                    # 테스트 파일
├── migrations/               # 데이터베이스 마이그레이션
├── docker-compose.yml        # Docker 설정
├── Dockerfile.dev            # 개발용 Dockerfile
└── docs/                     # 문서
```

-----

### 8\. 문제 해결

**일반적인 문제**

**데이터베이스 연결 오류**

```bash
# PostgreSQL 실행 여부 확인
docker-compose ps db

# 데이터베이스 재시작
docker-compose restart db
```

**MinIO 연결 오류**

```bash
# MinIO 로그 확인
docker-compose logs minio

# MinIO 재시작
docker-compose restart minio
```

**누락된 종속성**

```bash
# 종속성 재설치
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

**포트 충돌**

```bash
# 어떤 프로세스가 포트를 사용 중인지 확인
lsof -i :3000  # Next.js
lsof -i :5432  # PostgreSQL
lsof -i :9000  # MinIO API
lsof -i :9001  # MinIO Console
```

**도움 받기**

  * 자세한 문서는 `README.md`를 확인하십시오.
  * 터미널의 로그를 검토하십시오.
  * 모든 환경 변수가 올바르게 설정되었는지 확인하십시오.

-----

### 9\. 운영 배포

운영 환경을 위한 준비가 완료되면:

1.  GitHub에 푸시합니다 (AWS Amplify에 연결된 저장소).
2.  **AWS Amplify Console**을 운영 변수로 구성합니다.
3.  운영 데이터베이스를 위해 **AWS RDS**를 설정합니다.
4.  운영 스토리지를 위해 **AWS S3**를 구성합니다.
5.  Amplify Console을 통해 자동으로 배포합니다.

-----

## 🚀 빠른 시작 요약

```bash
# 1. 클론 및 설정
git clone <repository-url>
cd portfolio_blog
npm install --legacy-peer-deps

# 2. 위에 명시된 모든 변수를 포함하는 .env.local 생성

# 3. 개발 시작
npm run docker:dev

# 4. http://localhost:3000 열고 개발 시작!
```

이제 포트폴리오 블로그를 개발할 준비가 되었습니다\! 🎉