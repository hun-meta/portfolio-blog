'use client'

import { useEffect, useState, Suspense } from 'react'
import { useParams } from 'next/navigation'
import ProjectDetail from '@/components/public/ProjectDetail'
import AIChatWidget from '@/components/ai/AIChatWidget'
import CommentList from '@/components/comments/CommentList'
import { PortfolioProject, Comment } from '@/types'

function ProjectDetailContent() {
  const params = useParams()
  const [project, setProject] = useState<PortfolioProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState<string | null>(null)

  useEffect(() => {
    fetchProject()
  }, [params.slug])

  useEffect(() => {
    if (project) {
      fetchComments()
    }
  }, [project])

  const fetchProject = async () => {
    if (!params.slug) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/public/projects/slug/${params.slug}`)
      if (!response.ok) {
        if (response.status === 404) {
          setError('Project not found')
          return
        }
        throw new Error('Failed to fetch project')
      }

      const data = await response.json()
      if (data.success) {
        setProject(data.data)
      } else {
        throw new Error(data.error?.message || 'Failed to fetch project')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const fetchComments = async () => {
    if (!project) return

    try {
      setCommentsLoading(true)
      setCommentsError(null)

      const response = await fetch(`/api/comments?project_id=${project.id}`)
      if (!response.ok) {
        throw new Error('Failed to fetch comments')
      }

      const data = await response.json()
      if (data.success) {
        setComments(data.data.comments)
      } else {
        throw new Error(data.error?.message || 'Failed to fetch comments')
      }
    } catch (err) {
      console.error('Failed to fetch comments:', err)
      setCommentsError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setCommentsLoading(false)
    }
  }

  const handleCommentSubmit = async (commentData: any) => {
    if (!project) return

    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...commentData,
          project_id: project.id
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit comment')
      }

      const data = await response.json()
      if (data.success) {
        // Refresh comments after successful submission
        await fetchComments()
      } else {
        throw new Error(data.error?.message || 'Failed to submit comment')
      }
    } catch (err) {
      console.error('Failed to submit comment:', err)
      throw err
    }
  }

  const handleBackToPortfolio = () => {
    window.history.back()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 space-y-8">
        <ProjectDetail
          project={project}
          loading={loading}
          error={error}
          onBack={handleBackToPortfolio}
        />

        {/* Comments Section */}
        {project && (
          <CommentList
            projectId={project.id}
            initialComments={comments}
            isLoading={commentsLoading}
            error={commentsError}
            onCommentSubmit={handleCommentSubmit}
          />
        )}
      </div>

      {/* AI Chat Widget */}
      {project && (
        <AIChatWidget
          projectId={project.id}
          projectTitle={project.title}
          projectContext={{
            title: project.title,
            overview: project.overview,
            technologies: project.technologies,
            category: project.category
          }}
        />
      )}
    </div>
  )
}

export default function ProjectPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    }>
      <ProjectDetailContent />
    </Suspense>
  )
}