import { query, queryOne, transaction } from '@/lib/db'
import { ChatSession, ChatMessage as ChatMessageType } from '@/types'

export class ChatModel {
  /**
   * Create a new chat session
   */
  static async createSession(projectId: string): Promise<ChatSession> {
    const result = await queryOne<ChatSession>(
      `INSERT INTO chat_sessions (project_id, messages, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       RETURNING *`,
      [projectId, JSON.stringify([])]
    )

    if (!result) {
      throw new Error('Failed to create chat session')
    }

    return result
  }

  /**
   * Get a chat session by ID
   */
  static async getSession(sessionId: string): Promise<ChatSession | null> {
    return queryOne<ChatSession>(
      'SELECT * FROM chat_sessions WHERE id = $1',
      [sessionId]
    )
  }

  /**
   * Get the latest chat session for a project
   */
  static async getLatestSession(projectId: string): Promise<ChatSession | null> {
    return queryOne<ChatSession>(
      'SELECT * FROM chat_sessions WHERE project_id = $1 ORDER BY updated_at DESC LIMIT 1',
      [projectId]
    )
  }

  /**
   * Add a message to a chat session
   */
  static async addMessage(
    sessionId: string,
    role: 'user' | 'assistant',
    content: string
  ): Promise<ChatMessage> {
    const message: ChatMessageType = {
      id: crypto.randomUUID(),
      role,
      content,
      timestamp: new Date().toISOString(),
    }

    // Get current session to add message to existing messages
    const currentSession = await this.getSession(sessionId)
    if (!currentSession) {
      throw new Error('Chat session not found')
    }

    const updatedMessages = [...currentSession.messages, message]

    const result = await queryOne<ChatSession>(
      `UPDATE chat_sessions
       SET messages = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [JSON.stringify(updatedMessages), sessionId]
    )

    if (!result) {
      throw new Error('Failed to add message to chat session')
    }

    return message
  }

  /**
   * Update chat session messages
   */
  static async updateMessages(
    sessionId: string,
    messages: ChatMessageType[]
  ): Promise<ChatSession> {
    const result = await queryOne<ChatSession>(
      `UPDATE chat_sessions
       SET messages = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [JSON.stringify(messages), sessionId]
    )

    if (!result) {
      throw new Error('Failed to update chat session messages')
    }

    return result
  }

  /**
   * Delete a chat session
   */
  static async deleteSession(sessionId: string): Promise<void> {
    const result = await query(
      'DELETE FROM chat_sessions WHERE id = $1',
      [sessionId]
    )

    if (result.rowCount === 0) {
      throw new Error('Chat session not found')
    }
  }

  /**
   * Get all chat sessions for a project
   */
  static async getProjectSessions(
    projectId: string,
    limit = 10,
    offset = 0
  ): Promise<ChatSession[]> {
    return query<ChatSession>(
      `SELECT * FROM chat_sessions
       WHERE project_id = $1
       ORDER BY updated_at DESC
       LIMIT $2 OFFSET $3`,
      [projectId, limit, offset]
    )
  }

  /**
   * Get chat session statistics
   */
  static async getSessionStats(sessionId: string): Promise<{
    messageCount: number
    userMessages: number
    assistantMessages: number
    firstMessage: string | null
    lastMessage: string | null
    duration: number | null
  }> {
    const session = await this.getSession(sessionId)
    if (!session) {
      throw new Error('Chat session not found')
    }

    const messages = session.messages
    const userMessages = messages.filter(m => m.role === 'user')
    const assistantMessages = messages.filter(m => m.role === 'assistant')

    const createdAt = new Date(session.created_at).getTime()
    const updatedAt = new Date(session.updated_at).getTime()
    const duration = updatedAt > createdAt ? updatedAt - createdAt : null

    return {
      messageCount: messages.length,
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      firstMessage: messages.length > 0 ? messages[0].content : null,
      lastMessage: messages.length > 0 ? messages[messages.length - 1].content : null,
      duration,
    }
  }

  /**
   * Clean up old chat sessions
   */
  static async cleanupOldSessions(daysOld = 30): Promise<number> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysOld)

    const result = await query(
      'DELETE FROM chat_sessions WHERE updated_at < $1',
      [cutoffDate.toISOString()]
    )

    return result.rowCount || 0
  }

  /**
   * Get all chat sessions across all projects
   */
  static async getAllSessions(limit = 50): Promise<ChatSession[]> {
    return query<ChatSession>(
      `SELECT cs.*, pp.title as project_title
       FROM chat_sessions cs
       JOIN portfolio_projects pp ON cs.project_id = pp.id
       ORDER BY cs.updated_at DESC
       LIMIT $1`,
      [limit]
    )
  }

  /**
   * Search chat sessions by content
   */
  static async searchSessions(
    searchTerm: string,
    limit = 20
  ): Promise<ChatSession[]> {
    return query<ChatSession>(
      `SELECT cs.*, pp.title as project_title
       FROM chat_sessions cs
       JOIN portfolio_projects pp ON cs.project_id = pp.id
       WHERE cs.messages::text ILIKE $1
       ORDER BY cs.updated_at DESC
       LIMIT $2`,
      [`%${searchTerm}%`, limit]
    )
  }

  /**
   * Get popular questions asked across all sessions
   */
  static async getPopularQuestions(limit = 20): Promise<{
    question: string
    count: number
    projectId: string
    projectTitle: string
  }[]> {
    const result = await query(
      `SELECT
        UNNESTEST(
          (
            SELECT
              TRIM(content) as question,
              cs.project_id,
              pp.title as project_title
            FROM jsonb_array_elements(cs.messages) as msg,
            chat_sessions cs
            JOIN portfolio_projects pp ON cs.project_id = pp.id
            WHERE msg->>'role' = 'user'
            AND TRIM(msg->>'content') != ''
          )
        ) as questions
      COUNT(*) as count
      FROM questions
      GROUP BY question, project_id, project_title
      ORDER BY count DESC
      LIMIT $1`,
      [limit]
    )

    return result as any[]
  }

  /**
   * Export chat session data
   */
  static async exportSession(sessionId: string): Promise<{
    session: ChatSession
    stats: ReturnType<typeof ChatModel.getSessionStats>
  }> {
    const session = await this.getSession(sessionId)
    if (!session) {
      throw new Error('Chat session not found')
    }

    const stats = await this.getSessionStats(sessionId)

    return {
      session,
      stats,
    }
  }

  /**
   * Get chat analytics for a project
   */
  static async getProjectChatAnalytics(projectId: string): Promise<{
    totalSessions: number
    totalMessages: number
    averageMessagesPerSession: number
    averageSessionDuration: number
    mostActiveDay: string | null
    topQuestions: Array<{
      question: string
      count: number
    }>
  }> {
    const sessions = await this.getProjectSessions(projectId, 100)
    const totalSessions = sessions.length

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        totalMessages: 0,
        averageMessagesPerSession: 0,
        averageSessionDuration: 0,
        mostActiveDay: null,
        topQuestions: [],
      }
    }

    let totalMessages = 0
    let totalDuration = 0
    const dayCounts: Record<string, number> = {}

    for (const session of sessions) {
      const messages = session.messages.length
      const stats = await this.getSessionStats(session.id)

      totalMessages += messages
      if (stats.duration) {
        totalDuration += stats.duration
      }

      // Count sessions by day
      const day = new Date(session.created_at).toISOString().split('T')[0]
      dayCounts[day] = (dayCounts[day] || 0) + 1
    }

    const averageMessagesPerSession = Math.round((totalMessages / totalSessions) * 10) / 10
    const averageSessionDuration = Math.round((totalDuration / totalSessions) / 1000) // in seconds

    const mostActiveDay = Object.entries(dayCounts)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || null

    // Get top questions for this project
    const topQuestions = await query(
      `SELECT
        TRIM(msg->>'content') as question,
        COUNT(*) as count
      FROM chat_sessions cs,
      jsonb_array_elements(cs.messages) as msg
      WHERE cs.project_id = $1 AND msg->>'role' = 'user'
      GROUP BY TRIM(msg->>'content')
      ORDER BY count DESC
      LIMIT 5`,
      [projectId]
    )

    return {
      totalSessions,
      totalMessages,
      averageMessagesPerSession,
      averageSessionDuration,
      mostActiveDay,
      topQuestions: topQuestions as any[],
    }
  }
}