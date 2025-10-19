#!/bin/bash

echo "🚀 Setting up Portfolio Blog Development Environment"

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required but not installed."; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "❌ Docker Compose is required but not installed."; exit 1; }

# Create environment file if it doesn't exist
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local file"
    cp .env.example .env.local
    echo "⚠️  Please update .env.local with your actual configuration"
fi

# Build and start containers
echo "🐳 Building Docker containers"
docker-compose build

echo "🚀 Starting development environment"
docker-compose up -d

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Check if database is responding
echo "🔍 Checking database connection..."
until docker-compose exec -T db pg_isready -U postgres; do
  echo "Waiting for database..."
  sleep 2
done

echo "✅ Database is ready!"

# Install dependencies if needed
echo "📦 Installing dependencies..."
docker-compose exec app npm ci

# Run migrations
echo "📊 Running database migrations"
docker-compose exec app npm run db:migrate

# Seed database
echo "🌱 Seeding database"
docker-compose exec app npm run db:seed

echo "✅ Development environment is ready!"
echo ""
echo "📱 Next.js App: http://localhost:3000"
echo "🗄️  Database: localhost:5432"
echo "🪣 MinIO Console: http://localhost:9001 (minioadmin/minioadmin)"
echo ""
echo "To stop the environment, run: docker-compose down"
echo "To view logs, run: docker-compose logs -f"