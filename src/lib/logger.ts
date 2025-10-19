// Simple logging utility for the application

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: any
  userId?: string
  ip?: string
  userAgent?: string
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development'
  private logs: LogEntry[] = []
  private maxLogs = 1000 // Keep last 1000 logs in memory

  private formatMessage(entry: LogEntry): string {
    const parts = [
      `[${entry.timestamp}]`,
      `[${entry.level.toUpperCase()}]`,
      entry.message,
    ]

    if (entry.userId) {
      parts.push(`[User: ${entry.userId}]`)
    }

    if (entry.ip) {
      parts.push(`[IP: ${entry.ip}]`)
    }

    return parts.join(' ')
  }

  private createLogEntry(level: LogLevel, message: string, context?: any): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
    }
  }

  private shouldLog(level: LogLevel): boolean {
    if (this.isDevelopment) {
      return true // Log everything in development
    }

    // Production logging thresholds
    const logLevels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
    }

    const configLevel = process.env.LOG_LEVEL as LogLevel || 'info'
    const configLevelValue = logLevels[configLevel] || 1
    const currentLevelValue = logLevels[level] || 0

    return currentLevelValue >= configLevelValue
  }

  private writeLog(entry: LogEntry) {
    const formattedMessage = this.formatMessage(entry)

    if (this.isDevelopment) {
      // Console output with colors for development
      switch (entry.level) {
        case 'debug':
          console.debug('\x1b[36m%s\x1b[0m', formattedMessage)
          break
        case 'info':
          console.info('\x1b[32m%s\x1b[0m', formattedMessage)
          break
        case 'warn':
          console.warn('\x1b[33m%s\x1b[0m', formattedMessage)
          break
        case 'error':
          console.error('\x1b[31m%s\x1b[0m', formattedMessage)
          break
      }
    } else {
      // Structured logging for production
      console.log(JSON.stringify(entry))
    }

    // Keep logs in memory for debugging
    this.logs.push(entry)
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }
  }

  debug(message: string, context?: any) {
    if (this.shouldLog('debug')) {
      const entry = this.createLogEntry('debug', message, context)
      this.writeLog(entry)
    }
  }

  info(message: string, context?: any) {
    if (this.shouldLog('info')) {
      const entry = this.createLogEntry('info', message, context)
      this.writeLog(entry)
    }
  }

  warn(message: string, context?: any) {
    if (this.shouldLog('warn')) {
      const entry = this.createLogEntry('warn', message, context)
      this.writeLog(entry)
    }
  }

  error(message: string, error?: Error | any, context?: any) {
    if (this.shouldLog('error')) {
      const entry = this.createLogEntry('error', message, {
        ...(error && { error: error.message, stack: error.stack }),
        ...context,
      })
      this.writeLog(entry)
    }
  }

  // Create request logger with context
  request() {
    return {
      info: (message: string, req?: any, context?: any) => {
        if (!req) return this.info(message, context)

        const entry = this.createLogEntry('info', message, {
          ...context,
          method: req.method,
          url: req.url,
          userAgent: req.headers?.['user-agent'],
          ip: req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress,
        })
        this.writeLog(entry)
      },

      error: (message: string, error?: Error | any, req?: any, context?: any) => {
        if (!req) return this.error(message, error, context)

        const entry = this.createLogEntry('error', message, {
          ...(error && { error: error.message, stack: error.stack }),
          ...context,
          method: req.method,
          url: req.url,
          userAgent: req.headers?.['user-agent'],
          ip: req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress,
        })
        this.writeLog(entry)
      },

      warn: (message: string, req?: any, context?: any) => {
        if (!req) return this.warn(message, context)

        const entry = this.createLogEntry('warn', message, {
          ...context,
          method: req.method,
          url: req.url,
        })
        this.writeLog(entry)
      },
    }
  }

  // Get recent logs
  getRecentLogs(count: number = 100): LogEntry[] {
    return this.logs.slice(-count)
  }

  // Get logs by level
  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logs.filter(log => log.level === level)
  }

  // Clear logs
  clearLogs(): void {
    this.logs = []
  }

  // Get log statistics
  getStats() {
    const stats = {
      total: this.logs.length,
      debug: 0,
      info: 0,
      warn: 0,
      error: 0,
    }

    for (const log of this.logs) {
      stats[log.level]++
    }

    return stats
  }
}

// Create singleton logger instance
const logger = new Logger()

export default logger