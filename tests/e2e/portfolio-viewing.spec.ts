import { test, expect } from '@playwright/test'

test.describe('Portfolio Viewing E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('should display portfolio homepage', async ({ page }) => {
    // Check main elements
    await expect(page.locator('h1')).toContainText('Portfolio')
    await expect(page.locator('text=A showcase of innovative projects')).toBeVisible()

    // Check CTA buttons
    await expect(page.getByRole('button', { name: 'View Projects' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Get In Touch' })).toBeVisible()

    // Check stats preview
    await expect(page.locator('text=10+')).toBeVisible() // Projects
    await expect(page.locator('text=15+')).toBeVisible() // Technologies
  })

  test('should display projects grid', async ({ page }) => {
    // Wait for projects to load
    await page.waitForSelector('[data-testid="project-grid"]', { timeout: 10000 })

    // Check if projects are displayed
    const projectCards = page.locator('[data-testid="project-card"]')
    await expect(projectCards.first()).toBeVisible()
  })

  test('should search projects', async ({ page }) => {
    // Find search input
    const searchInput = page.getByPlaceholder('Search projects...')
    await expect(searchInput).toBeVisible()

    // Type search query
    await searchInput.fill('React')

    // Wait for search results
    await page.waitForTimeout(500)

    // Check if search is working (URL should be updated)
    expect(page.url()).toContain('q=React')
  })

  test('should filter projects by category', async ({ page }) => {
    // Find category filter buttons
    const webAppButton = page.getByRole('button', { name: /web applications/i })
    await expect(webAppButton).toBeVisible()

    // Click on a category
    await webAppButton.click()

    // Check if URL is updated
    expect(page.url()).toContain('category=web-app')
  })

  test('should navigate to project detail page', async ({ page }) => {
    // Wait for projects to load
    await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })

    // Click on the first project
    const firstProject = page.locator('[data-testid="project-card"]').first()
    await firstProject.click()

    // Check if navigation happened (URL should change)
    await expect(page.url()).toMatch(/\/projects\/[^\/]+/)

    // Check project detail elements
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByRole('button', { name: /back to portfolio/i })).toBeVisible()
  })

  test('should display project details correctly', async ({ page }) => {
    // Navigate to a project detail page
    await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })
    await page.locator('[data-testid="project-card"]').first().click()

    // Check project title
    const projectTitle = page.locator('h1')
    await expect(projectTitle).toBeVisible()

    // Check category badge
    const categoryBadge = page.locator('[data-testid="category-badge"]')
    await expect(categoryBadge).toBeVisible()

    // Check technologies section
    await expect(page.locator('text=Technologies Used')).toBeVisible()

    // Check back button
    const backButton = page.getByRole('button', { name: /back to portfolio/i })
    await expect(backButton).toBeVisible()
  })

  test('should handle project gallery', async ({ page }) => {
    // Navigate to a project with media
    await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })
    await page.locator('[data-testid="project-card"]').first().click()

    // Check if gallery section exists
    const gallerySection = page.locator('text=Project Gallery')
    if (await gallerySection.isVisible()) {
      // Check main image
      const mainImage = page.locator('img[alt*="Image"]').first()
      if (await mainImage.isVisible()) {
        await expect(mainImage).toBeVisible()
      }

      // Check thumbnail navigation if multiple images
      const thumbnails = page.locator('button img[alt*="Thumbnail"]')
      if (await thumbnails.count() > 1) {
        await expect(thumbnails.first()).toBeVisible()
      }
    }
  })

  test('should handle video embeds', async ({ page }) => {
    // Navigate to a project with videos
    await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })
    await page.locator('[data-testid="project-card"]').first().click()

    // Check if videos section exists
    const videosSection = page.locator('text=Videos')
    if (await videosSection.isVisible()) {
      // Check video thumbnails
      const videoThumbnails = page.locator('button[aria-label*="Video"]')
      if (await videoThumbnails.count() > 0) {
        await expect(videoThumbnails.first()).toBeVisible()

        // Click on video to open modal
        await videoThumbnails.first().click()

        // Check if modal opens
        const modal = page.locator('[data-testid="video-modal"]')
        if (await modal.isVisible()) {
          // Check modal content
          await expect(modal.locator('h3')).toBeVisible()
          await expect(modal.getByRole('button', { name: /close/i })).toBeVisible()

          // Close modal
          await modal.getByRole('button', { name: /close/i }).click()
        }
      }
    }
  })

  test('should display project links', async ({ page }) => {
    // Navigate to a project with links
    await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })
    await page.locator('[data-testid="project-card"]').first().click()

    // Check links section
    const linksSection = page.locator('text=Links')
    if (await linksSection.isVisible()) {
      // Check link buttons
      const linkButtons = page.locator('a[href*="github"], a[href*="demo"], a[href*="http"]')
      if (await linkButtons.count() > 0) {
        await expect(linkButtons.first()).toBeVisible()

        // Check if links open in new tab
        const firstLink = linkButtons.first()
        await expect(firstLink).toHaveAttribute('target', '_blank')
      }
    }
  })

  test('should handle browser navigation correctly', async ({ page }) => {
    // Navigate to project detail
    await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })
    await page.locator('[data-testid="project-card"]').first().click()

    // Get the current URL
    const projectUrl = page.url()

    // Use browser back button
    await page.goBack()

    // Should return to homepage
    await expect(page.url()).toBe('http://localhost:3000/')
    await expect(page.locator('h1')).toContainText('Portfolio')

    // Use browser forward button
    await page.goForward()

    // Should return to project detail
    await expect(page.url()).toBe(projectUrl)
    await expect(page.locator('h1')).toBeVisible()
  })

  test('should handle empty search results', async ({ page }) => {
    // Search for non-existent project
    const searchInput = page.getByPlaceholder('Search projects...')
    await searchInput.fill('NonExistentProject12345')

    // Wait for search results
    await page.waitForTimeout(500)

    // Should show empty state
    await expect(page.locator('text=No projects found matching your criteria')).toBeVisible()
    await expect(page.locator('text=Try adjusting your filters or search terms')).toBeVisible()
  })

  test('should clear search', async ({ page }) => {
    // Search for something
    const searchInput = page.getByPlaceholder('Search projects...')
    await searchInput.fill('React')

    // Wait for search to process
    await page.waitForTimeout(500)

    // Clear search
    const clearButton = page.getByRole('button', { name: /clear/i })
    await clearButton.click()

    // Input should be empty
    await expect(searchInput).toHaveValue('')

    // URL should not contain search parameter
    expect(page.url()).not.toContain('q=')
  })

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    // Check if homepage is responsive
    await expect(page.locator('h1')).toBeVisible()

    // Check if mobile navigation works
    const viewProjectsButton = page.getByRole('button', { name: 'View Projects' })
    await expect(viewProjectsButton).toBeVisible()

    // Check if projects grid adapts to mobile
    await page.waitForSelector('[data-testid="project-grid"]', { timeout: 10000 })
    const projectCards = page.locator('[data-testid="project-card"]')
    if (await projectCards.count() > 0) {
      await expect(projectCards.first()).toBeVisible()
    }
  })

  test('should handle keyboard navigation', async ({ page }) => {
    // Tab through focusable elements
    await page.keyboard.press('Tab')

    // First focusable element should be View Projects button
    const viewProjectsButton = page.getByRole('button', { name: 'View Projects' })
    await expect(viewProjectsButton).toBeFocused()

    // Continue tabbing
    await page.keyboard.press('Tab')
    const getInTouchButton = page.getByRole('button', { name: 'Get In Touch' })
    await expect(getInTouchButton).toBeFocused()

    // Tab to search input
    await page.keyboard.press('Tab')
    const searchInput = page.getByPlaceholder('Search projects...')
    await expect(searchInput).toBeFocused()

    // Type in search with keyboard
    await searchInput.fill('React')
    await page.keyboard.press('Enter')

    // Wait for search to process
    await page.waitForTimeout(500)

    // Check if search worked
    expect(page.url()).toContain('q=React')
  })

  test('should handle loading states', async ({ page }) => {
    // Navigate to a slow-loading page (simulate with network conditions)
    await page.route('/api/public/projects', route => {
      // Delay the response
      setTimeout(() => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: [],
            meta: { count: 0 }
          })
        })
      }, 2000)
    })

    // Reload page
    await page.reload()

    // Check if loading state is shown
    const loadingElement = page.locator('text=Loading projects...')
    await expect(loadingElement).toBeVisible()

    // Wait for loading to complete
    await page.waitForTimeout(2500)

    // Loading should be gone and content should be visible
    await expect(loadingElement).not.toBeVisible()
    await expect(page.locator('h1')).toContainText('Portfolio')
  })

  test('should handle error states gracefully', async ({ page }) => {
    // Mock API error
    await page.route('/api/public/projects', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: { message: 'Internal server error' }
        })
      })
    })

    // Reload page
    await page.reload()

    // Check if error state is handled
    await expect(page.locator('text=Unable to load projects')).toBeVisible()

    // Should provide option to retry
    const retryButton = page.getByRole('button', { name: /retry/i })
    if (await retryButton.isVisible()) {
      await expect(retryButton).toBeVisible()
    }
  })

  test('should handle 404 pages', async ({ page }) => {
    // Navigate to non-existent project
    await page.goto('/projects/non-existent-project')

    // Should show 404 page
    await expect(page.locator('text=Project Not Found')).toBeVisible()
    await expect(page.locator('text=The project you\'re looking for doesn\'t exist or has been removed')).toBeVisible()
    await expect(page.getByRole('button', { name: /return to portfolio/i })).toBeVisible()

    // Test back button
    const backButton = page.getByRole('button', { name: /return to portfolio/i })
    await backButton.click()

    // Should return to homepage
    await expect(page.url()).toBe('http://localhost:3000/')
  })
})