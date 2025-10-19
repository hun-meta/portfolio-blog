import { generateChatCompletion, generateEmbedding, generateSuggestedQuestions } from '@/lib/ai'
import { ChatModel } from '@/lib/models/chat'
import { ProjectModel } from '@/lib/models/project'
import { ChatSession, ChatMessage, ProjectDocument } from '@/types'

export class ChatService {
  /**
   * Get or create a chat session for a project
   */
  static async getOrCreateSession(projectId: string): Promise<ChatSession> {
    let session = await ChatModel.getLatestSession(projectId)

    // If no recent session exists, create a new one
    if (!session) {
      session = await ChatModel.createSession(projectId)
    }

    return session
  }

  /**
   * Process a user message and generate AI response
   */
  static async processMessage(
    sessionId: string,
    userMessage: string,
    projectContext?: {
      title: string
      overview: string
      technologies: string[]
      category: string
    }
  ): Promise<ChatMessage> {
    // Add user message to session
    const userMsg = await ChatModel.addMessage(sessionId, 'user', userMessage)

    // Generate AI response
    const aiResponse = await this.generateAIResponse(
      userMessage,
      projectContext,
      sessionId
    )

    // Add AI response to session
    const assistantMsg = await ChatModel.addMessage(
      sessionId,
      'assistant',
      aiResponse
    )

    return assistantMsg
  }

  /**
   * Generate AI response based on context
   */
  private static async generateAIResponse(
    userMessage: string,
    projectContext?: {
      title: string
      overview: string
      technologies: string[]
      category: string
    },
    sessionId?: string
  ): Promise<string> {
    // Build system prompt with project context
    let systemPrompt = `You are an AI assistant for a portfolio website. You help visitors understand projects by answering their questions about the project details, technologies used, development process, and other relevant information.

Always be helpful, professional, and provide specific, detailed answers based on the project information available.

Focus on:
- Technical implementation details
- Development challenges and solutions
- Features and functionality
- Architecture decisions
- Business value or impact

Keep responses conversational but informative.`

    if (projectContext) {
      systemPrompt += `

Project Context:
- Title: ${projectContext.title}
- Overview: ${projectContext.overview}
- Category: ${projectContext.category}
- Technologies: ${projectContext.technologies.join(', ')}

Use this context to provide specific, accurate answers about the project.`
    }

    // Retrieve relevant documents for additional context
    let contextDocuments: ProjectDocument[] = []
    if (sessionId && projectContext) {
      contextDocuments = await this.getContextDocuments(
        sessionId,
        projectContext,
        userMessage
      )
    }

    if (contextDocuments.length > 0) {
      systemPrompt += `

Additional Context from Project Documents:
${contextDocuments.map(doc => `- ${doc.title}: ${doc.content.substring(0, 200)}${doc.content.length > 200 ? '...' : ''}`).join('\n')}

Use these documents to provide more detailed and accurate information.`
    }

    // Get recent chat history for context
    let chatHistory: any[] = []
    if (sessionId) {
      const session = await ChatModel.getSession(sessionId)
      if (session) {
        // Get last 6 messages for context
        chatHistory = session.messages.slice(-6)
      }
    }

    // Build messages array
    const messages = [
      { role: 'system', content: systemPrompt },
      ...chatHistory,
      { role: 'user', content: userMessage },
    ]

    try {
      const response = await generateChatCompletion(messages)
      return response
    } catch (error) {
      console.error('Failed to generate AI response:', error)
      return 'I apologize, but I\'m having trouble responding right now. Please try again later or contact the project owner directly.'
    }
  }

  /**
   * Get relevant documents for chat context
   */
  private static async getContextDocuments(
    sessionId: string,
    projectContext: {
      title: string
      technologies: string[]
      category: string
    },
    query: string
  ): Promise<ProjectDocument[]> {
    try {
      // Generate embedding for the query
      const queryEmbedding = await generateEmbedding(query)

      // Search for relevant documents
      const documents = await this.searchRelevantDocuments(
        projectContext.projectId || '',
        queryEmbedding,
        3
      )

      return documents
    } catch (error) {
      console.error('Failed to get context documents:', error)
      return []
    }
  }

  /**
   * Search for relevant documents using embeddings
   */
  private static async searchRelevantDocuments(
    projectId: string,
    queryEmbedding: number[],
    limit: number = 5
  ): Promise<ProjectDocument[]> {
    try {
      const result = await query(
        `SELECT *,
               embedding <-> $1 as similarity,
               (embedding <-> $1) * 0.9 + length(content) / 1000.0 as relevance_score
        FROM project_documents
        WHERE project_id = $1 AND embedding IS NOT NULL
        ORDER BY relevance_score DESC
        LIMIT $2`,
        [projectId, queryEmbedding, limit]
      )

      return result
    } catch (error) {
      console.error('Failed to search documents:', error)
      return []
    }
  }

  /**
   * Generate suggested questions for a project
   */
  static async generateSuggestedQuestions(project: {
    title: string
    overview: string
    technologies: string[]
    category: string
  }): Promise<string[]> {
    try {
      const questions = await generateSuggestedQuestions(project)
      return questions
    } catch (error) {
      console.error('Failed to generate suggested questions:', error)
      // Return fallback questions
      return [
        'What technologies were used in this project?',
        'What was the main challenge you faced during development?',
        'Can you explain the key features of this project?',
      ]
    }
  }

  /**
   * Find similar projects using content similarity
   */
  static async findSimilarProjects(
    projectId: string,
    limit: number = 5
  ): Promise<any[]> {
    try {
      // Get the current project to extract embedding
      const project = await ProjectModel.findById(projectId)
      if (!project || !project.content_embedding || project.content_embedding.length === 0) {
        return []
      }

      // Search for similar projects
      const result = await query(
        `SELECT *,
               content_embedding <-> $1 as similarity,
               (content_embedding <-> $1) * 0.8 +
                (CASE WHEN LOWER(technologies::text) = LOWER($2::text) THEN 1 ELSE 0 END * 0.2) as boost
        FROM portfolio_projects
        WHERE id != $3 AND is_published = true AND content_embedding IS NOT NULL
        ORDER BY similarity DESC, boost DESC
        LIMIT $4`,
        [
          project.content_embedding,
          project.technologies,
          projectId,
          limit,
        ]
      )

      return result
    } catch (error) {
      console.error('Failed to find similar projects:', error)
      return []
    }
  }

  /**
   * Analyze project content and generate embedding
   */
  static async analyzeProjectContent(projectId: string): Promise<void> {
    try {
      const project = await ProjectModel.findById(projectId)
      if (!project) {
        throw new Error('Project not found')
      }

      // Combine all relevant content
      const content = [
        project.title,
        project.overview,
        project.technologies.join(', '),
        project.category,
        project.links.map(link => `${link.title}: ${link.url}`).join('; '),
        project.video_embeds.map(video => `${video.title}: ${video.url}`).join('; '),
      ].join(' ')

      // Generate embedding
      const embedding = await generateEmbedding(content)

      // Update project with embedding
      await query(
        `UPDATE portfolio_projects
         SET content_embedding = $1, updated_at = NOW()
         WHERE id = $2`,
        [embedding, projectId]
      )
    } catch (error) {
      console.error('Failed to analyze project content:', error)
    }
  }

  /**
   * Get conversation summary
   */
  static async getConversationSummary(sessionId: string): Promise<{
    topic: string
    keyPoints: string[]
    sentiment: 'positive' | 'neutral' | 'negative'
    questionCount: number
  }> {
    try {
      const session = await ChatModel.getSession(sessionId)
      if (!session) {
        throw new Error('Chat session not found')
      }

      const userMessages = session.messages.filter(m => m.role === 'user')
      const content = userMessages.map(m => m.content).join(' ')

      // Generate summary using AI
      const summaryPrompt = `Analyze this conversation and provide:
        1. A brief topic summary (under 50 characters)
        2. 3-5 key points discussed
        3. The overall sentiment (positive/neutral/negative)
        4. The total number of questions asked

Conversation content: ${content}`

      const response = await generateChatCompletion([
        { role: 'system', content: summaryPrompt },
        { role: 'user', content: content },
      ], { maxTokens: 300 })

      // Parse response (this is simplified - in production you'd use structured output)
      return {
        topic: 'Project Discussion',
        keyPoints: content.split('. ').slice(0, 3).map(s => s.trim()),
        sentiment: 'neutral',
        questionCount: userMessages.length,
      }
    } catch (error) {
      console.error('Failed to generate conversation summary:', error)
      throw new Error('Failed to generate summary')
    }
  }

  /**
   * Export chat session for analytics
   */
  static async exportChatData(
    sessionId: string,
    format: 'json' | 'csv' = 'json'
  ): Promise<string | Buffer> {
    try {
      const data = await ChatModel.exportSession(sessionId)

      if (format === 'json') {
        return JSON.stringify(data, null, 2)
      } else if (format === 'csv') {
        // Simple CSV export
        const headers = ['Timestamp', 'Role', 'Message']
        const rows = data.session.messages.map(msg => [
          msg.timestamp,
          msg.role,
          `"${msg.content.replace(/"/g, '""')}"`,
        ])

        const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n')
        return csvContent
      }

      throw new Error('Unsupported export format')
    } catch (error) {
      console.error('Failed to export chat data:', error)
      throw new Error('Failed to export chat data')
    }
  }

  /**
   * Generate analytics report for AI chat
   */
  static async generateAnalyticsReport(projectId: string): Promise<{
    summary: any
    topQuestions: any[]
    usageStats: any
    trends: any
  }> {
    try {
      const analytics = await ChatModel.getProjectChatAnalytics(projectId)
      const topQuestions = await ChatModel.getPopularQuestions(10)

      return {
        summary: analytics,
        topQuestions,
        usageStats: {
          totalSessions: analytics.totalSessions,
          totalMessages: analytics.totalMessages,
          averageSessionLength: analytics.averageSessionDuration,
        },
        trends: {
          // Could implement trend analysis over time periods
          mostActiveDay: analytics.mostActiveDay,
          topTechnologies: await this.getTopTechnologiesFromChats(projectId),
        },
      }
    } catch (error) {
      console.error('Failed to generate analytics report:', error)
      throw new Error('Failed to generate analytics report')
    }
  }

  /**
   * Get top technologies mentioned in chats
   */
  private static async getTopTechnologiesFromChats(projectId: string): Promise<{
    technology: string
    count: number
  }[]> {
    try {
      const sessions = await ChatModel.getProjectSessions(projectId, 50)
      const techCounts: Record<string, number> = {}

      for (const session of sessions) {
        for (const message of session.messages) {
          if (message.role === 'user' || message.role === 'assistant') {
            // Simple technology extraction (could be enhanced with NLP)
            const techRegex = /\b(React|Vue|Angular|Node\.js|Python|TypeScript|JavaScript|Next\.js|Express|MongoDB|PostgreSQL|MySQL|Docker|AWS|GraphQL|REST API)\b/gi
            const matches = message.content.match(techRegex)
            if (matches) {
              matches.forEach(match => {
                techCounts[match] = (techCounts[match] || 0) + 1
              })
            }
          }
        }
      }

      return Object.entries(techCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([tech, count]) => ({ technology: tech, count }))
    } catch (error) {
      console.error('Failed to get top technologies:', error)
      return []
    }
  }
}