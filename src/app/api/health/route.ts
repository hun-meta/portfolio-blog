import { NextRequest, NextResponse } from 'next/server'
import { healthCheck as dbHealthCheck } from '@/lib/db'
import { getBucketInfo } from '@/lib/storage'
import { getAIStatus } from '@/lib/ai'
import { HealthCheckResult } from '@/types'

const startTime = Date.now()

export async function GET(request: NextRequest): Promise<NextResponse<HealthCheckResult>> {
  try {
    const uptime = Date.now() - startTime

    // Check database health
    const databaseHealth = await dbHealthCheck()
    const databaseStatus = databaseHealth ? 'healthy' : 'unhealthy'

    // Check storage configuration
    const storageInfo = getBucketInfo()
    const storageStatus = storageInfo.configured ? 'healthy' : 'misconfigured'

    // Check AI configuration
    const aiStatus = getAIStatus()
    const aiServiceStatus = aiStatus.configured ? 'healthy' : 'misconfigured'

    const healthResult: HealthCheckResult = {
      status: databaseStatus === 'healthy' && storageStatus === 'healthy' ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        database: databaseStatus,
        storage: storageStatus,
        ai: aiServiceStatus,
      },
      uptime,
      version: '1.0.0', // This should match package.json version
    }

    return NextResponse.json(healthResult, {
      status: healthResult.status === 'healthy' ? 200 : 503,
    })
  } catch (error) {
    console.error('❌ Health check failed:', error)

    const errorResult: HealthCheckResult = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'unhealthy',
        storage: 'unhealthy',
        ai: 'unhealthy',
      },
      uptime: Date.now() - startTime,
      version: '1.0.0',
    }

    return NextResponse.json(errorResult, { status: 503 })
  }
}