import { test, expect } from '@playwright/test'

test.describe('Project Management E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/api/auth/signin')
    await page.fill('input[name="email"]', 'admin@example.com')
    await page.fill('input[name="password"]', 'password')
    await page.click('button[type="submit"]')
    await page.waitForURL('/admin')
  })

  test('should display admin dashboard', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Admin Dashboard')
    await expect(page.locator('text=Dashboard Overview')).toBeVisible()
    await expect(page.locator('[data-testid="project-stats"]')).toBeVisible()
  })

  test('should navigate to projects page', async ({ page }) => {
    await page.click('text=Projects')
    await page.waitForURL('/admin/projects')
    await expect(page.locator('h1')).toContainText('Project Management')
  })

  test('should create a new project', async ({ page }) => {
    await page.goto('/admin/projects')
    await page.click('button:has-text("New Project")')

    // Fill project form
    await page.fill('input[name="title"]', 'E2E Test Project')
    await page.fill('textarea[name="overview"]', 'This is a test project created during E2E testing')
    await page.selectOption('select[name="category"]', 'web-app')

    // Add technologies
    await page.fill('input[placeholder="Add a technology"]', 'React')
    await page.click('button:has-text("Add")')
    await page.fill('input[placeholder="Add a technology"]', 'TypeScript')
    await page.click('button:has-text("Add")')

    // Add a link
    await page.click('button:has-text("Add Link")')
    await page.fill('input[placeholder="Link title"]', 'GitHub Repository')
    await page.fill('input[placeholder="https://example.com"]', 'https://github.com/test/project')
    await page.selectOption('select', 'github')

    // Submit form
    await page.click('button:has-text("Create Project")')

    // Verify success message
    await expect(page.locator('text=Project created successfully')).toBeVisible()

    // Verify project appears in list
    await expect(page.locator('text=E2E Test Project')).toBeVisible()
  })

  test('should edit an existing project', async ({ page }) => {
    // First create a project
    await page.goto('/admin/projects')
    await page.click('button:has-text("New Project")')

    await page.fill('input[name="title"]', 'Project to Edit')
    await page.fill('textarea[name="overview"]', 'Original overview')
    await page.selectOption('select[name="category"]', 'web-app')
    await page.fill('input[placeholder="Add a technology"]', 'Vue')
    await page.click('button:has-text("Add")')

    await page.click('button:has-text("Create Project")')
    await expect(page.locator('text=Project created successfully')).toBeVisible()

    // Now edit the project
    await page.click('text=Edit')

    // Update project details
    await page.fill('input[name="title"]', 'Updated Project Title')
    await page.fill('textarea[name="overview"]', 'Updated overview with more details')
    await page.selectOption('select[name="category"]', 'mobile-app')

    // Add more technologies
    await page.fill('input[placeholder="Add a technology"]', 'React Native')
    await page.click('button:has-text("Add")')

    // Submit update
    await page.click('button:has-text("Update Project")')

    // Verify success message
    await expect(page.locator('text=Project updated successfully')).toBeVisible()

    // Verify updated project appears in list
    await expect(page.locator('text=Updated Project Title')).toBeVisible()
    await expect(page.locator('text=Mobile Application')).toBeVisible()
  })

  test('should toggle project publication status', async ({ page }) => {
    // Create a draft project
    await page.goto('/admin/projects')
    await page.click('button:has-text("New Project")')

    await page.fill('input[name="title"]', 'Draft Project')
    await page.fill('textarea[name="overview"]', 'This project starts as a draft')
    await page.selectOption('select[name="category"]', 'web-app')
    await page.fill('input[placeholder="Add a technology"]', 'Angular')
    await page.click('button:has-text("Add")')

    await page.click('button:has-text("Create Project")')
    await expect(page.locator('text=Project created successfully')).toBeVisible()

    // Verify it shows as Draft
    await expect(page.locator('text=Draft')).toBeVisible()

    // Toggle to Published
    await page.click('text=Draft')
    await expect(page.locator('text=Project "Draft Project" published')).toBeVisible()
    await expect(page.locator('text=Published')).toBeVisible()

    // Toggle back to Draft
    await page.click('text=Published')
    await expect(page.locator('text=Project "Draft Project" unpublished')).toBeVisible()
    await expect(page.locator('text=Draft')).toBeVisible()
  })

  test('should filter projects', async ({ page }) => {
    // Create multiple projects with different categories
    await page.goto('/admin/projects')

    const projects = [
      { title: 'Web Project', category: 'web-app', published: true },
      { title: 'Mobile Project', category: 'mobile-app', published: false },
      { title: 'API Project', category: 'api', published: true },
    ]

    for (const project of projects) {
      await page.click('button:has-text("New Project")')
      await page.fill('input[name="title"]', project.title)
      await page.fill('textarea[name="overview"]', `Overview for ${project.title}`)
      await page.selectOption('select[name="category"]', project.category)
      await page.fill('input[placeholder="Add a technology"]', 'Test Tech')
      await page.click('button:has-text("Add")')

      if (project.published) {
        await page.check('input[name="is_published"]')
      }

      await page.click('button:has-text("Create Project")')
      await expect(page.locator('text=Project created successfully')).toBeVisible()
    }

    // Test category filter
    await page.selectOption('select[name="category"]', 'web-app')
    await expect(page.locator('text=Web Project')).toBeVisible()
    await expect(page.locator('text=Mobile Project')).not.toBeVisible()
    await expect(page.locator('text=API Project')).not.toBeVisible()

    // Test status filter
    await page.selectOption('select[name="category"]', 'all')
    await page.selectOption('select[name="status"]', 'published')
    await expect(page.locator('text=Web Project')).toBeVisible()
    await expect(page.locator('text=Mobile Project')).not.toBeVisible()
    await expect(page.locator('text=API Project')).toBeVisible()

    // Reset filters
    await page.selectOption('select[name="status"]', 'all')
    await page.selectOption('select[name="category"]', 'all')
    await expect(page.locator('text=Web Project')).toBeVisible()
    await expect(page.locator('text=Mobile Project')).toBeVisible()
    await expect(page.locator('text=API Project')).toBeVisible()
  })

  test('should search projects', async ({ page }) => {
    // Create projects
    await page.goto('/admin/projects')

    const searchProjects = [
      { title: 'React Portfolio Website', overview: 'A portfolio built with React and TypeScript' },
      { title: 'Vue Dashboard Application', overview: 'An admin dashboard built with Vue.js' },
      { title: 'Angular E-commerce Platform', overview: 'Online shopping platform with Angular' },
    ]

    for (const project of searchProjects) {
      await page.click('button:has-text("New Project")')
      await page.fill('input[name="title"]', project.title)
      await page.fill('textarea[name="overview"]', project.overview)
      await page.selectOption('select[name="category"]', 'web-app')
      await page.fill('input[placeholder="Add a technology"]', 'Test Tech')
      await page.click('button:has-text("Add")')
      await page.click('button:has-text("Create Project")')
      await expect(page.locator('text=Project created successfully')).toBeVisible()
    }

    // Search by title
    await page.fill('input[placeholder="Search projects..."]', 'React')
    await expect(page.locator('text=React Portfolio Website')).toBeVisible()
    await expect(page.locator('text=Vue Dashboard Application')).not.toBeVisible()
    await expect(page.locator('text=Angular E-commerce Platform')).not.toBeVisible()

    // Search by overview
    await page.fill('input[placeholder="Search projects..."]', 'dashboard')
    await expect(page.locator('text=React Portfolio Website')).not.toBeVisible()
    await expect(page.locator('text=Vue Dashboard Application')).toBeVisible()
    await expect(page.locator('text=Angular E-commerce Platform')).not.toBeVisible()

    // Clear search
    await page.fill('input[placeholder="Search projects..."]', '')
    await expect(page.locator('text=React Portfolio Website')).toBeVisible()
    await expect(page.locator('text=Vue Dashboard Application')).toBeVisible()
    await expect(page.locator('text=Angular E-commerce Platform')).toBeVisible()
  })

  test('should reorder projects', async ({ page }) => {
    // Create multiple projects
    await page.goto('/admin/projects')

    const reorderProjects = [
      { title: 'First Project', sort_order: 1 },
      { title: 'Second Project', sort_order: 2 },
      { title: 'Third Project', sort_order: 3 },
    ]

    for (const project of reorderProjects) {
      await page.click('button:has-text("New Project")')
      await page.fill('input[name="title"]', project.title)
      await page.fill('textarea[name="overview"]', `Overview for ${project.title}`)
      await page.selectOption('select[name="category"]', 'web-app')
      await page.fill('input[placeholder="Add a technology"]', 'Test Tech')
      await page.click('button:has-text("Add")')
      await page.click('button:has-text("Create Project")')
      await expect(page.locator('text=Project created successfully')).toBeVisible()
    }

    // Change sort order to see reorder option
    await page.selectOption('select[name="sortBy"]', 'sort_order')

    // Verify initial order
    const projectRows = page.locator('tbody tr')
    await expect(projectRows.nth(0).locator('text=First Project')).toBeVisible()
    await expect(projectRows.nth(1).locator('text=Second Project')).toBeVisible()
    await expect(projectRows.nth(2).locator('text=Third Project')).toBeVisible()

    // Drag and drop to reorder (drag first project to last position)
    const firstRow = projectRows.nth(0)
    const lastRow = projectRows.nth(2)

    await firstRow.dragTo(lastRow)

    // Wait for reorder to complete
    await page.waitForTimeout(1000)

    // Verify new order
    await expect(projectRows.nth(0).locator('text=Second Project')).toBeVisible()
    await expect(projectRows.nth(1).locator('text=Third Project')).toBeVisible()
    await expect(projectRows.nth(2).locator('text=First Project')).toBeVisible()
  })

  test('should delete a project', async ({ page }) => {
    // Create a project to delete
    await page.goto('/admin/projects')
    await page.click('button:has-text("New Project")')

    await page.fill('input[name="title"]', 'Project to Delete')
    await page.fill('textarea[name="overview"]', 'This project will be deleted')
    await page.selectOption('select[name="category"]', 'web-app')
    await page.fill('input[placeholder="Add a technology"]', 'Test Tech')
    await page.click('button:has-text("Add")')
    await page.click('button:has-text("Create Project")')
    await expect(page.locator('text=Project created successfully')).toBeVisible()

    // Delete the project
    await page.click('text=Delete')
    await page.waitForEvent('dialog')
    await expect(page.locator('.dialog')).toContainText('Are you sure you want to delete "Project to Delete"?')
    await page.click('.dialog button:has-text("OK")')

    // Verify success message
    await expect(page.locator('text=Project "Project to Delete" deleted successfully')).toBeVisible()

    // Verify project is no longer in list
    await expect(page.locator('text=Project to Delete')).not.toBeVisible()
  })

  test('should handle form validation errors', async ({ page }) => {
    await page.goto('/admin/projects')
    await page.click('button:has-text("New Project")')

    // Try to submit without required fields
    await page.click('button:has-text("Create Project")')

    // Should show validation errors
    await expect(page.locator('text=Title is required')).toBeVisible()
    await expect(page.locator('text=Overview is required')).toBeVisible()

    // Fill title but leave other fields empty
    await page.fill('input[name="title"]', 'Test Project')
    await page.click('button:has-text("Create Project")')

    // Should still show overview error
    await expect(page.locator('text=Title is required')).not.toBeVisible()
    await expect(page.locator('text=Overview is required')).toBeVisible()

    // Fill all required fields
    await page.fill('textarea[name="overview"]', 'Test overview')
    await page.fill('input[placeholder="Add a technology"]', 'Test Tech')
    await page.click('button:has-text("Add")')

    // Now should be able to submit
    await page.click('button:has-text("Create Project")')
    await expect(page.locator('text=Project created successfully')).toBeVisible()
  })

  test('should manage media assets for a project', async ({ page }) => {
    // Create a project first
    await page.goto('/admin/projects')
    await page.click('button:has-text("New Project")')

    await page.fill('input[name="title"]', 'Project with Media')
    await page.fill('textarea[name="overview"]', 'This project will have media assets')
    await page.selectOption('select[name="category"]', 'web-app')
    await page.fill('input[placeholder="Add a technology"]', 'React')
    await page.click('button:has-text("Add")')
    await page.click('button:has-text("Create Project")')
    await expect(page.locator('text=Project created successfully')).toBeVisible()

    // Navigate to media management
    await page.click('text=Edit')
    await page.click('text=Media Assets')

    // Verify media manager is displayed
    await expect(page.locator('h3:has-text("Upload Media")')).toBeVisible()
    await expect(page.locator('h3:has-text("Media Assets")')).toBeVisible()

    // Verify filter buttons
    await expect(page.locator('button:has-text("All")')).toBeVisible()
    await expect(page.locator('button:has-text("Image")')).toBeVisible()
    await expect(page.locator('button:has-text("Video")')).toBeVisible()
    await expect(page.locator('button:has-text("Document")')).toBeVisible()

    // Go back to project list
    await page.click('button:has-text("Back to List")')
    await expect(page.locator('h1:has-text("Project Management")')).toBeVisible()
  })
})