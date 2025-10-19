import OpenAI from 'openai'

// OpenAI configuration
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

// AI model configurations
export const AI_MODELS = {
  CHAT: 'gpt-4-turbo-preview', // For conversational AI
  EMBEDDING: 'text-embedding-ada-002', // For vector embeddings
  FAST_CHAT: 'gpt-3.5-turbo', // For faster responses
} as const

// Generate embedding for text
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: AI_MODELS.EMBEDDING,
      input: text,
    })

    return response.data[0].embedding
  } catch (error) {
    console.error('❌ OpenAI embedding error:', error)
    throw new Error('Failed to generate text embedding')
  }
}

// Generate chat completion
export async function generateChatCompletion(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  model: string = AI_MODELS.CHAT
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1000,
      top_p: 1,
      frequency_penalty: 0,
      presence_penalty: 0,
    })

    return response.choices[0]?.message?.content || 'I apologize, but I cannot provide a response at this time.'
  } catch (error) {
    console.error('❌ OpenAI chat completion error:', error)
    throw new Error('Failed to generate chat completion')
  }
}

// Generate suggested questions based on project context
export async function generateSuggestedQuestions(
  projectTitle: string,
  projectOverview: string,
  technologies: string[]
): Promise<string[]> {
  try {
    const systemPrompt = `You are helping create suggested questions for a portfolio project.
    Generate 3 relevant questions that visitors might want to ask about this project.
    Questions should be specific, engaging, and help visitors understand the project better.
    Each question should be concise and actionable.`

    const userPrompt = `Project Title: ${projectTitle}
    Overview: ${projectOverview}
    Technologies: ${technologies.join(', ')}

    Generate 3 suggested questions about this project.`

    const response = await generateChatCompletion([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], AI_MODELS.FAST_CHAT)

    // Parse response to extract questions
    const questions = response
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .filter(line => !line.toLowerCase().includes('question') && !line.toLowerCase().includes('here are'))
      .map(line => line.replace(/^\d+\.\s*/, '').replace(/^["']|["']$/g, ''))
      .filter(line => line.length > 0)
      .slice(0, 3) // Take only first 3 questions

    return questions.length > 0 ? questions : [
      'What inspired you to build this project?',
      'What were the main technical challenges you faced?',
      'What are you most proud of in this implementation?'
    ]
  } catch (error) {
    console.error('❌ Error generating suggested questions:', error)
    return [
      'What inspired you to build this project?',
      'What were the main technical challenges you faced?',
      'What are you most proud of in this implementation?'
    ]
  }
}

// Answer question about project using RAG
export async function answerProjectQuestion(
  question: string,
  projectContext: {
    title: string
    overview: string
    technologies: string[]
    documents: Array<{ title: string; content: string; similarity: number }>
  }
): Promise<string> {
  try {
    // Build context from project information and relevant documents
    const contextText = [
      `Project Title: ${projectContext.title}`,
      `Overview: ${projectContext.overview}`,
      `Technologies: ${projectContext.technologies.join(', ')}`,
      '',
      'Relevant Documentation:',
      ...projectContext.documents.map(doc => `${doc.title}: ${doc.content}`).slice(0, 3), // Limit to top 3 documents
    ].join('\n')

    const systemPrompt = `You are an AI assistant helping to answer questions about a portfolio project.
    Use the provided project context and documentation to answer the user's question accurately.
    Be helpful, informative, and focus on technical details when relevant.
    If you don't have enough information to answer a question, say so politely.`

    const userPrompt = `Question: ${question}

    Project Context:
    ${contextText}

    Please provide a comprehensive answer to the user's question based on the project information above.`

    const response = await generateChatCompletion([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ])

    return response
  } catch (error) {
    console.error('❌ Error answering project question:', error)
    return 'I apologize, but I encountered an error while processing your question. Please try again or contact the portfolio owner for more information.'
  }
}

// Check if question is relevant to portfolio
export function isPortfolioRelevantQuestion(question: string): boolean {
  const irrelevantPatterns = [
    /weather/i,
    /sports/i,
    /politics/i,
    /celebrity/i,
    /news/i,
    /entertainment/i,
    /recipe/i,
    /joke/i,
    /personal/i,
  ]

  return !irrelevantPatterns.some(pattern => pattern.test(question))
}

// Generate fallback response for irrelevant questions
export function getIrrelevantQuestionResponse(): string {
  return "I'm here to help you learn about portfolio projects. Could you ask me something related to the technical implementation, design decisions, or features of this project?"
}

// Get AI model status
export function getAIStatus(): {
  configured: boolean
  models: typeof AI_MODELS
} {
  return {
    configured: !!process.env.OPENAI_API_KEY,
    models: AI_MODELS,
  }
}

export default openai