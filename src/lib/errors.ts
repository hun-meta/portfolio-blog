// Base error class for API errors
export class APIError extends Error {
  public statusCode: number
  public code: string
  public details?: any

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR', details?: any) {
    super(message)
    this.name = 'APIError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }

  toJSON() {
    return {
      error: {
        message: this.message,
        code: this.code,
        statusCode: this.statusCode,
        ...(this.details && { details: this.details }),
      },
    }
  }
}

// Validation error
export class ValidationError extends APIError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details)
    this.name = 'ValidationError'
  }
}

// Authentication error
export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR')
    this.name = 'AuthenticationError'
  }
}

// Authorization error
export class AuthorizationError extends APIError {
  constructor(message: string = 'Access denied') {
    super(message, 403, 'AUTHORIZATION_ERROR')
    this.name = 'AuthorizationError'
  }
}

// Not found error
export class NotFoundError extends APIError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

// Conflict error
export class ConflictError extends APIError {
  constructor(message: string, details?: any) {
    super(message, 409, 'CONFLICT_ERROR', details)
    this.name = 'ConflictError'
  }
}

// Database error
export class DatabaseError extends APIError {
  constructor(message: string, details?: any) {
    super(`Database error: ${message}`, 500, 'DATABASE_ERROR', details)
    this.name = 'DatabaseError'
  }
}

// File upload error
export class FileUploadError extends APIError {
  constructor(message: string, details?: any) {
    super(`File upload error: ${message}`, 400, 'FILE_UPLOAD_ERROR', details)
    this.name = 'FileUploadError'
  }
}

// External service error (OpenAI, AWS, etc.)
export class ExternalServiceError extends APIError {
  constructor(service: string, message: string, details?: any) {
    super(`${service} service error: ${message}`, 502, 'EXTERNAL_SERVICE_ERROR', details)
    this.name = 'ExternalServiceError'
  }
}

// Rate limit error
export class RateLimitError extends APIError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429, 'RATE_LIMIT_ERROR')
    this.name = 'RateLimitError'
  }
}

// Error handler utility functions
export function handleAPIError(error: any): APIError {
  if (error instanceof APIError) {
    return error
  }

  // Handle known error types
  if (error.name === 'ValidationError') {
    return new ValidationError(error.message, error.details)
  }

  if (error.name === 'CastError') {
    return new ValidationError('Invalid data format', error.message)
  }

  if (error.code === '23505') {
    // PostgreSQL unique violation
    return new ConflictError('Resource already exists', error.detail)
  }

  if (error.code === '23503') {
    // PostgreSQL foreign key violation
    return new ValidationError('Invalid reference', error.detail)
  }

  if (error.code === '23502') {
    // PostgreSQL not null violation
    return new ValidationError('Required field is missing', error.detail)
  }

  // Handle network errors
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return new DatabaseError('Database connection failed', error.message)
  }

  // Generic error
  return new APIError(
    error.message || 'An unexpected error occurred',
    error.statusCode || 500,
    error.code || 'UNKNOWN_ERROR',
    error.details
  )
}

// Async error wrapper for API routes
export function withErrorHandler(handler: Function) {
  return async (req: any, res: any) => {
    try {
      return await handler(req, res)
    } catch (error) {
      console.error('❌ API Error:', error)

      const apiError = handleAPIError(error)

      return res.status(apiError.statusCode).json(apiError.toJSON())
    }
  }
}

// Success response utility
export function successResponse<T>(data: T, message?: string) {
  return {
    success: true,
    message: message || 'Operation successful',
    data,
  }
}

// Error response utility
export function errorResponse(error: Error | APIError) {
  const apiError = error instanceof APIError ? error : handleAPIError(error)

  return {
    success: false,
    error: {
      message: apiError.message,
      code: apiError.code,
      ...(apiError.details && { details: apiError.details }),
    },
  }
}