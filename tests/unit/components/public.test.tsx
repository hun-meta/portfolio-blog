import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ProjectCard from '@/components/public/ProjectCard'
import ProjectGrid from '@/components/public/ProjectGrid'
import ProjectDetail from '@/components/public/ProjectDetail'
import SearchBar from '@/components/public/SearchBar'
import CategoryFilter from '@/components/public/CategoryFilter'
import TechnologyFilter from '@/components/public/TechnologyFilter'
import { PortfolioProject } from '@/types'

// Mock next/router
vi.mock('next/router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    query: {},
    pathname: '/',
  }),
}))

// Mock next/image
vi.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => <img {...props} />,
}))

const mockProject: PortfolioProject = {
  id: 'project-1',
  title: 'Sample Portfolio Project',
  overview: 'This is a sample project for testing portfolio components',
  category: 'web-app',
  technologies: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS'],
  media_files: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  links: [
    { title: 'GitHub', url: 'https://github.com/example/project', type: 'github' },
    { title: 'Live Demo', url: 'https://demo.example.com', type: 'demo' }
  ],
  video_embeds: [
    { title: 'Demo Video', url: 'https://youtube.com/watch?v=123' }
  ],
  content_embedding: [],
  is_published: true,
  sort_order: 1,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

const mockProjects: PortfolioProject[] = [
  mockProject,
  {
    ...mockProject,
    id: 'project-2',
    title: 'Second Project',
    overview: 'Another sample project',
    category: 'mobile-app',
    technologies: ['React Native', 'TypeScript'],
    media_files: [],
    links: [],
    video_embeds: [],
  },
]

describe('ProjectCard Component', () => {
  it('should render project information correctly', () => {
    render(<ProjectCard project={mockProject} />)

    expect(screen.getByText('Sample Portfolio Project')).toBeInTheDocument()
    expect(screen.getByText('This is a sample project for testing portfolio components')).toBeInTheDocument()
    expect(screen.getByText('Web Application')).toBeInTheDocument()
  })

  it('should display technologies', () => {
    render(<ProjectCard project={mockProject} />)

    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.getByText('Next.js')).toBeInTheDocument()
    expect(screen.getByText('Tailwind CSS')).toBeInTheDocument()
  })

  it('should show limited number of technologies with count', () => {
    const projectWithManyTechs = {
      ...mockProject,
      technologies: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'GraphQL', 'Node.js', 'PostgreSQL'],
    }

    render(<ProjectCard project={projectWithManyTechs} />)

    // Should show first 3 technologies
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.getByText('Next.js')).toBeInTheDocument()

    // Should show count for remaining
    expect(screen.getByText('+4')).toBeInTheDocument()
  })

  it('should render links correctly', () => {
    render(<ProjectCard project={mockProject} />)

    const githubLink = screen.getByRole('link', { name: /github/i })
    const demoLink = screen.getByRole('link', { name: /live demo/i })

    expect(githubLink).toHaveAttribute('href', 'https://github.com/example/project')
    expect(demoLink).toHaveAttribute('href', 'https://demo.example.com')
  })

  it('should display primary image if available', () => {
    render(<ProjectCard project={mockProject} />)

    const image = screen.getByRole('img')
    expect(image).toHaveAttribute('src', 'https://example.com/image1.jpg')
    expect(image).toHaveAttribute('alt', 'Sample Portfolio Project')
  })

  it('should show placeholder when no media files', () => {
    const projectWithoutMedia = { ...mockProject, media_files: [] }
    render(<ProjectCard project={projectWithoutMedia} />)

    expect(screen.getByText('No image available')).toBeInTheDocument()
  })

  it('should call onClick when clicked', () => {
    const mockOnClick = vi.fn()
    render(<ProjectCard project={mockProject} onClick={mockOnClick} />)

    fireEvent.click(screen.getByRole('article'))
    expect(mockOnClick).toHaveBeenCalledWith(mockProject)
  })

  it('should apply hover effects', () => {
    render(<ProjectCard project={mockProject} />)

    const card = screen.getByRole('article')
    expect(card).toHaveClass('hover:shadow-lg')
  })
})

describe('ProjectGrid Component', () => {
  it('should render projects in a grid', () => {
    render(<ProjectGrid projects={mockProjects} />)

    expect(screen.getByText('Sample Portfolio Project')).toBeInTheDocument()
    expect(screen.getByText('Second Project')).toBeInTheDocument()
  })

  it('should show loading state', () => {
    render(<ProjectGrid projects={[]} loading={true} />)

    expect(screen.getByText('Loading projects...')).toBeInTheDocument()
  })

  it('should show empty state when no projects', () => {
    render(<ProjectGrid projects={[]} />)

    expect(screen.getByText('No projects found')).toBeInTheDocument()
    expect(screen.getByText('Check back later for new portfolio projects')).toBeInTheDocument()
  })

  it('should render project cards', () => {
    render(<ProjectGrid projects={mockProjects} />)

    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(2)
  })

  it('should handle project clicks', () => {
    const mockOnClick = vi.fn()
    render(<ProjectGrid projects={mockProjects} onProjectClick={mockOnClick} />)

    const firstCard = screen.getAllByRole('article')[0]
    fireEvent.click(firstCard)

    expect(mockOnClick).toHaveBeenCalledWith(mockProjects[0])
  })
})

describe('ProjectDetail Component', () => {
  it('should render project details', () => {
    render(<ProjectDetail project={mockProject} />)

    expect(screen.getByRole('heading', { name: 'Sample Portfolio Project' })).toBeInTheDocument()
    expect(screen.getByText('This is a sample project for testing portfolio components')).toBeInTheDocument()
    expect(screen.getByText('Web Application')).toBeInTheDocument()
  })

  it('should display all technologies', () => {
    render(<ProjectDetail project={mockProject} />)

    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.getByText('Next.js')).toBeInTheDocument()
    expect(screen.getByText('Tailwind CSS')).toBeInTheDocument()
  })

  it('should render project links', () => {
    render(<ProjectDetail project={mockProject} />)

    const githubLink = screen.getByRole('link', { name: /github/i })
    const demoLink = screen.getByRole('link', { name: /live demo/i })

    expect(githubLink).toHaveAttribute('href', 'https://github.com/example/project')
    expect(demoLink).toHaveAttribute('href', 'https://demo.example.com')
  })

  it('should render video embeds', () => {
    render(<ProjectDetail project={mockProject} />)

    expect(screen.getByText('Demo Video')).toBeInTheDocument()
  })

  it('should render media gallery when multiple images', () => {
    const projectWithMultipleImages = {
      ...mockProject,
      media_files: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg', 'https://example.com/image3.jpg'],
    }

    render(<ProjectDetail project={projectWithMultipleImages} />)

    expect(screen.getByText('Project Gallery')).toBeInTheDocument()

    const images = screen.getAllByRole('img')
    expect(images).toHaveLength(3)
  })

  it('should show loading state', () => {
    render(<ProjectDetail project={null} loading={true} />)

    expect(screen.getByText('Loading project details...')).toBeInTheDocument()
  })

  it('should show error state', () => {
    render(<ProjectDetail project={null} error="Project not found" />)

    expect(screen.getByText('Project not found')).toBeInTheDocument()
    expect(screen.getByText('Return to portfolio')).toBeInTheDocument()
  })

  it('should format date correctly', () => {
    render(<ProjectDetail project={mockProject} />)

    expect(screen.getByText(/January 1, 2024/)).toBeInTheDocument()
  })
})

describe('SearchBar Component', () => {
  it('should render search input', () => {
    render(<SearchBar onSearch={vi.fn()} />)

    const searchInput = screen.getByPlaceholderText('Search projects...')
    expect(searchInput).toBeInTheDocument()
  })

  it('should call onSearch when value changes', async () => {
    const mockOnSearch = vi.fn()
    render(<SearchBar onSearch={mockOnSearch} />)

    const searchInput = screen.getByPlaceholderText('Search projects...')
    fireEvent.change(searchInput, { target: { value: 'React' } })

    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith('React')
    })
  })

  it('should debounce search calls', async () => {
    const mockOnSearch = vi.fn()
    render(<SearchBar onSearch={mockOnSearch} debounceMs={100} />)

    const searchInput = screen.getByPlaceholderText('Search projects...')

    fireEvent.change(searchInput, { target: { value: 'R' } })
    fireEvent.change(searchInput, { target: { value: 'Re' } })
    fireEvent.change(searchInput, { target: { value: 'Rea' } })
    fireEvent.change(searchInput, { target: { value: 'React' } })

    // Should only call once after debounce
    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledTimes(1)
      expect(mockOnSearch).toHaveBeenCalledWith('React')
    }, { timeout: 200 })
  })

  it('should show search button', () => {
    render(<SearchBar onSearch={vi.fn()} />)

    const searchButton = screen.getByRole('button', { name: /search/i })
    expect(searchButton).toBeInTheDocument()
  })

  it('should show clear button when value exists', () => {
    render(<SearchBar onSearch={vi.fn()} value="React" />)

    const clearButton = screen.getByRole('button', { name: /clear/i })
    expect(clearButton).toBeInTheDocument()
  })

  it('should clear search when clear button clicked', () => {
    const mockOnSearch = vi.fn()
    render(<SearchBar onSearch={mockOnSearch} value="React" />)

    const clearButton = screen.getByRole('button', { name: /clear/i })
    fireEvent.click(clearButton)

    expect(mockOnSearch).toHaveBeenCalledWith('')
  })
})

describe('CategoryFilter Component', () => {
  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'web-app', label: 'Web Applications' },
    { value: 'mobile-app', label: 'Mobile Applications' },
  ]

  it('should render category options', () => {
    render(<CategoryFilter categories={categories} onFilterChange={vi.fn()} />)

    categories.forEach(category => {
      expect(screen.getByText(category.label)).toBeInTheDocument()
    })
  })

  it('should call onFilterChange when category selected', () => {
    const mockOnFilterChange = vi.fn()
    render(<CategoryFilter categories={categories} onFilterChange={mockOnFilterChange} />)

    const webAppOption = screen.getByText('Web Applications')
    fireEvent.click(webAppOption)

    expect(mockOnFilterChange).toHaveBeenCalledWith('web-app')
  })

  it('should highlight selected category', () => {
    render(<CategoryFilter categories={categories} onFilterChange={vi.fn()} selectedCategory="web-app" />)

    const webAppOption = screen.getByText('Web Applications')
    const allOption = screen.getByText('All Categories')

    expect(webAppOption).toHaveClass('bg-blue-600', 'text-white')
    expect(allOption).not.toHaveClass('bg-blue-600', 'text-white')
  })

  it('should show project counts when provided', () => {
    const categoriesWithCounts = [
      { value: 'all', label: 'All Categories', count: 10 },
      { value: 'web-app', label: 'Web Applications', count: 5 },
      { value: 'mobile-app', label: 'Mobile Applications', count: 3 },
    ]

    render(<CategoryFilter categories={categoriesWithCounts} onFilterChange={vi.fn()} />)

    expect(screen.getByText('All Categories (10)')).toBeInTheDocument()
    expect(screen.getByText('Web Applications (5)')).toBeInTheDocument()
    expect(screen.getByText('Mobile Applications (3)')).toBeInTheDocument()
  })
})

describe('TechnologyFilter Component', () => {
  const technologies = ['React', 'TypeScript', 'Next.js', 'Vue', 'Angular']

  it('should render technology pills', () => {
    render(<TechnologyFilter technologies={technologies} onFilterChange={vi.fn()} />)

    technologies.forEach(tech => {
      expect(screen.getByText(tech)).toBeInTheDocument()
    })
  })

  it('should call onFilterChange when technology selected', () => {
    const mockOnFilterChange = vi.fn()
    render(<TechnologyFilter technologies={technologies} onFilterChange={mockOnFilterChange} />)

    const reactPill = screen.getByText('React')
    fireEvent.click(reactPill)

    expect(mockOnFilterChange).toHaveBeenCalledWith(['React'])
  })

  it('should allow multiple technology selection', () => {
    const mockOnFilterChange = vi.fn()
    render(<TechnologyFilter technologies={technologies} onFilterChange={mockOnFilterChange} />)

    const reactPill = screen.getByText('React')
    const typescriptPill = screen.getByText('TypeScript')

    fireEvent.click(reactPill)
    expect(mockOnFilterChange).toHaveBeenCalledWith(['React'])

    fireEvent.click(typescriptPill)
    expect(mockOnFilterChange).toHaveBeenCalledWith(['React', 'TypeScript'])
  })

  it('should toggle technology selection', () => {
    const mockOnFilterChange = vi.fn()
    render(<TechnologyFilter technologies={technologies} onFilterChange={mockOnFilterChange} />)

    const reactPill = screen.getByText('React')

    fireEvent.click(reactPill)
    expect(mockOnFilterChange).toHaveBeenCalledWith(['React'])

    fireEvent.click(reactPill)
    expect(mockOnFilterChange).toHaveBeenCalledWith([])
  })

  it('should highlight selected technologies', () => {
    render(<TechnologyFilter technologies={technologies} onFilterChange={vi.fn()} selectedTechnologies={['React', 'TypeScript']} />)

    const reactPill = screen.getByText('React')
    const typescriptPill = screen.getByText('TypeScript')
    const vuePill = screen.getByText('Vue')

    expect(reactPill).toHaveClass('bg-blue-600', 'text-white')
    expect(typescriptPill).toHaveClass('bg-blue-600', 'text-white')
    expect(vuePill).not.toHaveClass('bg-blue-600', 'text-white')
  })

  it('should show clear all button when technologies selected', () => {
    render(<TechnologyFilter technologies={technologies} onFilterChange={vi.fn()} selectedTechnologies={['React']} />)

    const clearButton = screen.getByRole('button', { name: /clear all/i })
    expect(clearButton).toBeInTheDocument()
  })

  it('should clear all selected technologies', () => {
    const mockOnFilterChange = vi.fn()
    render(<TechnologyFilter technologies={technologies} onFilterChange={mockOnFilterChange} selectedTechnologies={['React', 'TypeScript']} />)

    const clearButton = screen.getByRole('button', { name: /clear all/i })
    fireEvent.click(clearButton)

    expect(mockOnFilterChange).toHaveBeenCalledWith([])
  })
})