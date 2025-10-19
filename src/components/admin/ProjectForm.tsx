'use client'

import { useState, useCallback } from 'react'
import { PortfolioProject, ProjectFormData, ProjectLink, VideoEmbed } from '@/types'

interface ProjectFormProps {
  project?: PortfolioProject
  onSubmit: (data: ProjectFormData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

const CATEGORIES = [
  { value: 'web-app', label: 'Web Application' },
  { value: 'mobile-app', label: 'Mobile Application' },
  { value: 'api', label: 'API/Service' },
  { value: 'tool', label: 'Tool/Utility' },
  { value: 'other', label: 'Other' },
] as const

const COMMON_TECHNOLOGIES = [
  'React', 'Next.js', 'TypeScript', 'JavaScript', 'Node.js',
  'Python', 'Django', 'Flask', 'FastAPI', 'PostgreSQL', 'MongoDB',
  'Redis', 'Docker', 'AWS', 'Vercel', 'Tailwind CSS', 'GraphQL',
  'REST API', 'Git', 'GitHub Actions', 'CI/CD', 'Linux', 'Nginx',
]

export default function ProjectForm({ project, onSubmit, onCancel, isLoading = false }: ProjectFormProps) {
  const [formData, setFormData] = useState<ProjectFormData>(() => ({
    title: project?.title || '',
    overview: project?.overview || '',
    category: project?.category || 'web-app',
    technologies: project?.technologies || [],
    links: project?.links || [],
    video_embeds: project?.video_embeds || [],
    is_published: project?.is_published || false,
    sort_order: project?.sort_order || 0,
  }))

  const [newTech, setNewTech] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = useCallback((): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }

    if (!formData.overview.trim()) {
      newErrors.overview = 'Overview is required'
    }

    if (!formData.category) {
      newErrors.category = 'Category is required'
    }

    if (formData.technologies.length === 0) {
      newErrors.technologies = 'At least one technology is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    try {
      await onSubmit(formData)
    } catch (error) {
      console.error('Failed to submit project:', error)
    }
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }))

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const addTechnology = () => {
    const tech = newTech.trim()
    if (tech && !formData.technologies.includes(tech)) {
      setFormData(prev => ({
        ...prev,
        technologies: [...prev.technologies, tech],
      }))
      setNewTech('')
      if (errors.technologies) {
        setErrors(prev => ({ ...prev, technologies: '' }))
      }
    }
  }

  const removeTechnology = (index: number) => {
    setFormData(prev => ({
      ...prev,
      technologies: prev.technologies.filter((_, i) => i !== index),
    }))
  }

  const addLink = () => {
    const newLink: ProjectLink = {
      title: '',
      url: '',
      type: 'website',
    }
    setFormData(prev => ({
      ...prev,
      links: [...prev.links, newLink],
    }))
  }

  const updateLink = (index: number, field: keyof ProjectLink, value: string) => {
    setFormData(prev => ({
      ...prev,
      links: prev.links.map((link, i) =>
        i === index ? { ...link, [field]: value } : link
      ),
    }))
  }

  const removeLink = (index: number) => {
    setFormData(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== index),
    }))
  }

  const addVideoEmbed = () => {
    const newVideo: VideoEmbed = {
      title: '',
      url: '',
    }
    setFormData(prev => ({
      ...prev,
      video_embeds: [...prev.video_embeds, newVideo],
    }))
  }

  const updateVideoEmbed = (index: number, field: keyof VideoEmbed, value: string) => {
    setFormData(prev => ({
      ...prev,
      video_embeds: prev.video_embeds.map((video, i) =>
        i === index ? { ...video, [field]: value } : video
      ),
    }))
  }

  const removeVideoEmbed = (index: number) => {
    setFormData(prev => ({
      ...prev,
      video_embeds: prev.video_embeds.filter((_, i) => i !== index),
    }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
          Project Title *
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={handleInputChange}
          className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.title ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter project title"
          disabled={isLoading}
        />
        {errors.title && (
          <p className="mt-1 text-sm text-red-600">{errors.title}</p>
        )}
      </div>

      <div>
        <label htmlFor="overview" className="block text-sm font-medium text-gray-700 mb-2">
          Overview *
        </label>
        <textarea
          id="overview"
          name="overview"
          value={formData.overview}
          onChange={handleInputChange}
          rows={4}
          className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.overview ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Provide a brief overview of the project"
          disabled={isLoading}
        />
        {errors.overview && (
          <p className="mt-1 text-sm text-red-600">{errors.overview}</p>
        )}
      </div>

      <div>
        <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
          Category *
        </label>
        <select
          id="category"
          name="category"
          value={formData.category}
          onChange={handleInputChange}
          className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.category ? 'border-red-500' : 'border-gray-300'
          }`}
          disabled={isLoading}
        >
          {CATEGORIES.map(cat => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="mt-1 text-sm text-red-600">{errors.category}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Technologies *
        </label>
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTech}
              onChange={(e) => setNewTech(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTechnology())}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Add a technology"
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={addTechnology}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              disabled={isLoading}
            >
              Add
            </button>
          </div>

          {/* Common technologies suggestions */}
          <div className="flex flex-wrap gap-2">
            {COMMON_TECHNOLOGIES
              .filter(tech => !formData.technologies.includes(tech))
              .slice(0, 8)
              .map(tech => (
                <button
                  key={tech}
                  type="button"
                  onClick={() => {
                    setFormData(prev => ({
                      ...prev,
                      technologies: [...prev.technologies, tech],
                    }))
                    if (errors.technologies) {
                      setErrors(prev => ({ ...prev, technologies: '' }))
                    }
                  }}
                  className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                  disabled={isLoading}
                >
                  {tech}
                </button>
              ))}
          </div>

          {/* Selected technologies */}
          {formData.technologies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {formData.technologies.map((tech, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full"
                >
                  {tech}
                  <button
                    type="button"
                    onClick={() => removeTechnology(index)}
                    className="text-blue-600 hover:text-blue-800"
                    disabled={isLoading}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        {errors.technologies && (
          <p className="mt-1 text-sm text-red-600">{errors.technologies}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Links
        </label>
        <div className="space-y-2">
          {formData.links.map((link, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={link.title}
                onChange={(e) => updateLink(index, 'title', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Link title"
                disabled={isLoading}
              />
              <input
                type="url"
                value={link.url}
                onChange={(e) => updateLink(index, 'url', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="https://example.com"
                disabled={isLoading}
              />
              <select
                value={link.type}
                onChange={(e) => updateLink(index, 'type', e.target.value as ProjectLink['type'])}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={isLoading}
              >
                <option value="website">Website</option>
                <option value="github">GitHub</option>
                <option value="demo">Demo</option>
                <option value="other">Other</option>
              </select>
              <button
                type="button"
                onClick={() => removeLink(index)}
                className="px-3 py-2 text-red-600 border border-red-300 rounded-md hover:bg-red-50 disabled:opacity-50"
                disabled={isLoading}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addLink}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
            disabled={isLoading}
          >
            Add Link
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Video Embeds
        </label>
        <div className="space-y-2">
          {formData.video_embeds.map((video, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={video.title}
                onChange={(e) => updateVideoEmbed(index, 'title', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Video title"
                disabled={isLoading}
              />
              <input
                type="url"
                value={video.url}
                onChange={(e) => updateVideoEmbed(index, 'url', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="YouTube URL or embed link"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => removeVideoEmbed(index)}
                className="px-3 py-2 text-red-600 border border-red-300 rounded-md hover:bg-red-50 disabled:opacity-50"
                disabled={isLoading}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addVideoEmbed}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
            disabled={isLoading}
          >
            Add Video
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="sort_order" className="block text-sm font-medium text-gray-700 mb-2">
            Sort Order
          </label>
          <input
            type="number"
            id="sort_order"
            name="sort_order"
            value={formData.sort_order}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="0"
            disabled={isLoading}
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="is_published"
            name="is_published"
            checked={formData.is_published}
            onChange={handleInputChange}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            disabled={isLoading}
          />
          <label htmlFor="is_published" className="ml-2 block text-sm text-gray-700">
            Published
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
          disabled={isLoading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : project ? 'Update Project' : 'Create Project'}
        </button>
      </div>
    </form>
  )
}