import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { query, queryOne } from '@/lib/db'
import { ProjectDocument } from '@/types'

describe('Project Document Handling', () => {
  const testProjectId = 'test-project-id'

  beforeEach(async () => {
    // Create a test project for document testing
    await query(
      `INSERT INTO portfolio_projects (id, title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [testProjectId, 'Test Project for Documents', 'Test overview', 'web-app', ['React'], true, 1]
    )
  })

  afterEach(async () => {
    // Clean up documents and test project
    await query('DELETE FROM project_documents WHERE project_id = $1', [testProjectId])
    await query('DELETE FROM portfolio_projects WHERE id = $1', [testProjectId])
  })

  it('should create a new project document', async () => {
    const documentData = {
      project_id: testProjectId,
      title: 'Technical Specification',
      content: 'This is a detailed technical specification for the project.',
      content_type: 'text/markdown',
      embedding: [0.1, 0.2, 0.3, 0.4, 0.5],
      source_url: 'https://example.com/spec.md',
      file_size: 2500,
      processing_status: 'completed' as const,
    }

    const result = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, embedding, source_url,
        file_size, processing_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        documentData.project_id,
        documentData.title,
        documentData.content,
        documentData.content_type,
        documentData.embedding,
        documentData.source_url,
        documentData.file_size,
        documentData.processing_status,
      ]
    )

    expect(result).toBeDefined()
    expect(result?.project_id).toBe(documentData.project_id)
    expect(result?.title).toBe(documentData.title)
    expect(result?.content).toBe(documentData.content)
    expect(result?.content_type).toBe(documentData.content_type)
    expect(result?.embedding).toEqual(documentData.embedding)
    expect(result?.source_url).toBe(documentData.source_url)
    expect(result?.file_size).toBe(documentData.file_size)
    expect(result?.processing_status).toBe(documentData.processing_status)
    expect(result?.id).toBeDefined()
    expect(result?.created_at).toBeDefined()
    expect(result?.updated_at).toBeDefined()
  })

  it('should retrieve documents by project ID', async () => {
    // Create multiple documents
    const doc1 = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [testProjectId, 'Requirements Document', 'Functional requirements...', 'text/plain', 'completed']
    )

    const doc2 = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [testProjectId, 'API Documentation', 'API endpoints and usage...', 'text/markdown', 'completed']
    )

    // Retrieve all documents for the project
    const documents = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1 ORDER BY created_at ASC',
      [testProjectId]
    )

    expect(documents).toHaveLength(2)
    expect(documents[0]?.id).toBe(doc1?.id)
    expect(documents[1]?.id).toBe(doc2?.id)
    expect(documents[0]?.title).toBe('Requirements Document')
    expect(documents[1]?.title).toBe('API Documentation')
  })

  it('should handle document processing workflow', async () => {
    // Create document with pending status
    const document = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [testProjectId, 'Processing Test Document', 'Content to be processed...', 'text/plain', 'pending']
    )

    expect(document).toBeDefined()
    expect(document?.processing_status).toBe('pending')

    // Update to processing status
    const processingDoc = await queryOne<ProjectDocument>(
      `UPDATE project_documents
       SET processing_status = $1
       WHERE id = $2
       RETURNING *`,
      ['processing', document?.id]
    )

    expect(processingDoc).toBeDefined()
    expect(processingDoc?.processing_status).toBe('processing')

    // Complete processing with embedding and file size
    const completedDoc = await queryOne<ProjectDocument>(
      `UPDATE project_documents
       SET processing_status = $1, embedding = $2, file_size = $3
       WHERE id = $4
       RETURNING *`,
      ['completed', [0.6, 0.7, 0.8, 0.9, 1.0], 1500, processingDoc?.id]
    )

    expect(completedDoc).toBeDefined()
    expect(completedDoc?.processing_status).toBe('completed')
    expect(completedDoc?.embedding).toEqual([0.6, 0.7, 0.8, 0.9, 1.0])
    expect(completedDoc?.file_size).toBe(1500)
  })

  it('should handle processing errors', async () => {
    // Create document
    const document = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [testProjectId, 'Error Test Document', 'Content that will fail processing...', 'text/plain', 'processing']
    )

    expect(document).toBeDefined()

    // Mark as failed with error message
    const failedDoc = await queryOne<ProjectDocument>(
      `UPDATE project_documents
       SET processing_status = $1, error_message = $2
       WHERE id = $3
       RETURNING *`,
      ['failed', 'Processing failed: Unable to parse document format', document?.id]
    )

    expect(failedDoc).toBeDefined()
    expect(failedDoc?.processing_status).toBe('failed')
    expect(failedDoc?.error_message).toBe('Processing failed: Unable to parse document format')
  })

  it('should update document content and metadata', async () => {
    // Create initial document
    const document = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [testProjectId, 'Original Title', 'Original content...', 'text/plain', 'completed']
    )

    expect(document).toBeDefined()
    const originalUpdatedAt = document?.updated_at

    // Wait a moment to ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 10))

    // Update document
    const updatedDoc = await queryOne<ProjectDocument>(
      `UPDATE project_documents
       SET title = $1, content = $2, content_type = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      ['Updated Title', 'Updated content with more details...', 'text/markdown', document?.id]
    )

    expect(updatedDoc).toBeDefined()
    expect(updatedDoc?.title).toBe('Updated Title')
    expect(updatedDoc?.content).toBe('Updated content with more details...')
    expect(updatedDoc?.content_type).toBe('text/markdown')
    expect(updatedDoc?.updated_at).not.toBe(originalUpdatedAt)
  })

  it('should delete documents', async () => {
    // Create a document
    const document = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [testProjectId, 'Document to Delete', 'This document will be deleted...', 'text/plain', 'completed']
    )

    expect(document).toBeDefined()
    const documentId = document?.id

    // Delete the document
    await query('DELETE FROM project_documents WHERE id = $1', [documentId])

    // Verify it's deleted
    const deletedDoc = await queryOne<ProjectDocument>(
      'SELECT * FROM project_documents WHERE id = $1',
      [documentId]
    )

    expect(deletedDoc).toBeNull()
  })

  it('should filter documents by processing status', async () => {
    // Create documents with different processing statuses
    await query(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)`,
      [testProjectId, 'Pending Document', 'Waiting to be processed...', 'text/plain', 'pending']
    )

    await query(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)`,
      [testProjectId, 'Processing Document', 'Currently being processed...', 'text/markdown', 'processing']
    )

    await query(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status
      ) VALUES ($1, $2, $3, $4, $5)`,
      [testProjectId, 'Completed Document', 'Successfully processed...', 'text/plain', 'completed']
    )

    await query(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status, error_message
      ) VALUES ($1, $2, $3, $4, $5, $6)`,
      [testProjectId, 'Failed Document', 'Failed to process...', 'text/plain', 'failed', 'Processing error occurred']
    ]

    // Filter by processing status
    const pendingDocs = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1 AND processing_status = $2',
      [testProjectId, 'pending']
    )

    const processingDocs = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1 AND processing_status = $2',
      [testProjectId, 'processing']
    )

    const completedDocs = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1 AND processing_status = $2',
      [testProjectId, 'completed']
    )

    const failedDocs = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1 AND processing_status = $2',
      [testProjectId, 'failed']
    )

    expect(pendingDocs).toHaveLength(1)
    expect(processingDocs).toHaveLength(1)
    expect(completedDocs).toHaveLength(1)
    expect(failedDocs).toHaveLength(1)
    expect(pendingDocs[0]?.processing_status).toBe('pending')
    expect(processingDocs[0]?.processing_status).toBe('processing')
    expect(completedDocs[0]?.processing_status).toBe('completed')
    expect(failedDocs[0]?.processing_status).toBe('failed')
    expect(failedDocs[0]?.error_message).toBe('Processing error occurred')
  })

  it('should handle different content types', async () => {
    const contentTypes = [
      { type: 'text/plain', title: 'Plain Text Document' },
      { type: 'text/markdown', title: 'Markdown Document' },
      { type: 'text/html', title: 'HTML Document' },
      { type: 'application/pdf', title: 'PDF Document' },
      { type: 'application/json', title: 'JSON Document' },
    ]

    for (const contentType of contentTypes) {
      const document = await queryOne<ProjectDocument>(
        `INSERT INTO project_documents (
          project_id, title, content, content_type, processing_status
        ) VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [testProjectId, contentType.title, `Content for ${contentType.title}`, contentType.type, 'completed']
      )

      expect(document).toBeDefined()
      expect(document?.content_type).toBe(contentType.type)
      expect(document?.title).toBe(contentType.title)
    }

    // Verify all documents were created
    const allDocs = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1',
      [testProjectId]
    )

    expect(allDocs).toHaveLength(contentTypes.length)
  })

  it('should sort documents by update date', async () => {
    // Create documents with different timestamps
    const doc1 = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [testProjectId, 'First Document', 'First content...', 'text/plain', 'completed', '2024-01-01 10:00:00']
    )

    const doc2 = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, processing_status, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [testProjectId, 'Second Document', 'Second content...', 'text/plain', 'completed', '2024-01-01 12:00:00']
    )

    // Retrieve documents ordered by update date
    const documents = await query<ProjectDocument>(
      'SELECT * FROM project_documents WHERE project_id = $1 ORDER BY updated_at DESC',
      [testProjectId]
    )

    expect(documents).toHaveLength(2)
    expect(new Date(documents[0]?.updated_at || '')).toBeAfter(new Date(documents[1]?.updated_at || ''))
    expect(documents[0]?.id).toBe(doc2?.id)
    expect(documents[1]?.id).toBe(doc1?.id)
  })

  it('should handle large content and embeddings', async () => {
    const largeContent = 'A'.repeat(10000) // 10KB of content
    const largeEmbedding = Array.from({ length: 1536 }, (_, i) => i / 1536) // Simulate OpenAI embedding

    const document = await queryOne<ProjectDocument>(
      `INSERT INTO project_documents (
        project_id, title, content, content_type, embedding, file_size, processing_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [testProjectId, 'Large Document', largeContent, 'text/plain', largeEmbedding, largeContent.length, 'completed']
    )

    expect(document).toBeDefined()
    expect(document?.content).toBe(largeContent)
    expect(document?.embedding).toEqual(largeEmbedding)
    expect(document?.file_size).toBe(largeContent.length)
    expect(document?.content.length).toBe(10000)
    expect(document?.embedding.length).toBe(1536)
  })
})