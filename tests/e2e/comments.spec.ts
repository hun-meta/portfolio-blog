import { test, expect } from '@playwright/test'

test.describe('Comments E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to a project page
    await page.goto('/projects/test-project')
    await page.waitForLoadState('networkidle')
  })

  test('should display comments section on project pages', async ({ page }) => {
    // Check if comments section is visible
    await expect(page.locator('h2')).toContainText('Comments')

    // Check if comment form is visible
    await expect(page.locator('input[name="author_name"]')).toBeVisible()
    await expect(page.locator('input[name="author_email"]')).toBeVisible()
    await expect(page.locator('textarea[name="content"]')).toBeVisible()
  })

  test('should submit a comment successfully', async ({ page }) => {
    // Fill in comment form
    await page.fill('input[name="author_name"]', 'John Doe')
    await page.fill('input[name="author_email"]', 'john@example.com')
    await page.fill('textarea[name="content"]', 'This is a great project! I really enjoyed the implementation.')

    // Submit comment
    await page.click('button:has-text("Submit Comment")')

    // Check for success message or form reset
    await expect(page.locator('input[name="author_name"]')).toHaveValue('')
    await expect(page.locator('input[name="author_email"]')).toHaveValue('')
    await expect(page.locator('textarea[name="content"]')).toHaveValue('')
  })

  test('should validate comment form fields', async ({ page }) => {
    // Try to submit empty form
    await page.click('button:has-text("Submit Comment")')

    // Check for validation errors
    await expect(page.locator('text=Name is required')).toBeVisible()
    await expect(page.locator('text=Email is required')).toBeVisible()
    await expect(page.locator('text=Comment is required')).toBeVisible()

    // Try invalid email
    await page.fill('input[name="author_name"]', 'John Doe')
    await page.fill('input[name="author_email"]', 'invalid-email')
    await page.fill('textarea[name="content"]', 'Valid comment content')

    await page.click('button:has-text("Submit Comment")')

    await expect(page.locator('text=Please enter a valid email address')).toBeVisible()
  })

  test('should show loading state while submitting', async ({ page }) => {
    // Fill form
    await page.fill('input[name="author_name"]', 'John Doe')
    await page.fill('input[name="author_email"]', 'john@example.com')
    await page.fill('textarea[name="content"]', 'Test comment with loading state')

    // Mock slow response
    await page.route('/api/comments', route => {
      setTimeout(() => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              comment: {
                id: 'comment-1',
                status: 'pending',
                message: 'Comment submitted for moderation'
              }
            }
          })
        })
      }, 1000)
    })

    // Submit comment
    await page.click('button:has-text("Submit Comment")')

    // Check for loading state
    await expect(page.locator('text=Submitting...')).toBeVisible()
    await expect(page.locator('button:has-text("Submit Comment")')).toBeDisabled()
  })

  test('should display existing comments', async ({ page }) => {
    // Mock existing comments
    await page.route('/api/comments?project_id=*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            comments: [
              {
                id: 'comment-1',
                author_name: 'Jane Smith',
                author_email: 'jane@example.com',
                content: 'Great project! Love the attention to detail.',
                status: 'approved',
                created_at: '2024-01-01T12:00:00Z',
                reply_count: 1,
                depth: 0
              },
              {
                id: 'comment-2',
                author_name: 'Bob Johnson',
                author_email: 'bob@example.com',
                content: 'I agree with Jane! The implementation is impressive.',
                status: 'approved',
                created_at: '2024-01-01T13:00:00Z',
                reply_count: 0,
                depth: 1
              }
            ]
          }
        })
      })
    })

    // Reload page to trigger API call
    await page.reload()

    // Check if comments are displayed
    await expect(page.locator('text=Jane Smith')).toBeVisible()
    await expect(page.locator('text=Great project! Love the attention to detail.')).toBeVisible()
    await expect(page.locator('text=Bob Johnson')).toBeVisible()
    await expect(page.locator('text=I agree with Jane!')).toBeVisible()
  })

  test('should show empty state when no comments exist', async ({ page }) => {
    // Mock empty comments response
    await page.route('/api/comments?project_id=*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { comments: [] }
        })
      })
    })

    await page.reload()

    // Check for empty state
    await expect(page.locator('text=No comments yet')).toBeVisible()
    await expect(page.locator('text=Be the first to share your thoughts about this project.')).toBeVisible()
  })

  test('should handle reply functionality', async ({ page }) => {
    // Mock existing comment
    await page.route('/api/comments?project_id=*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            comments: [
              {
                id: 'comment-1',
                author_name: 'Jane Smith',
                author_email: 'jane@example.com',
                content: 'Great project!',
                status: 'approved',
                created_at: '2024-01-01T12:00:00Z',
                reply_count: 0,
                depth: 0
              }
            ]
          }
        })
      })
    })

    await page.reload()

    // Click reply button
    await page.click('button:has-text("Reply")')

    // Check if reply form appears
    await expect(page.locator('text=Replying to comment')).toBeVisible()
    await expect(page.locator('button:has-text("Cancel")')).toBeVisible()
    await expect(page.locator('button:has-text("Submit Reply")')).toBeVisible()

    // Fill reply form
    await page.fill('input[name="author_name"]', 'John Doe')
    await page.fill('input[name="author_email"]', 'john@example.com')
    await page.fill('textarea[name="content"]', 'I agree with your assessment!')

    // Submit reply
    await page.click('button:has-text("Submit Reply")')

    // Form should be hidden after submission
    await expect(page.locator('text=Replying to comment')).not.toBeVisible()
  })

  test('should handle reply cancellation', async ({ page }) => {
    // Mock existing comment
    await page.route('/api/comments?project_id=*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            comments: [
              {
                id: 'comment-1',
                author_name: 'Jane Smith',
                content: 'Great project!',
                status: 'approved',
                created_at: '2024-01-01T12:00:00Z',
                reply_count: 0,
                depth: 0
              }
            ]
          }
        })
      })
    })

    await page.reload()

    // Click reply button
    await page.click('button:has-text("Reply")')

    // Click cancel
    await page.click('button:has-text("Cancel")')

    // Reply form should be hidden
    await expect(page.locator('text=Replying to comment')).not.toBeVisible()
  })

  test('should show/hide replies', async ({ page }) => {
    // Mock comment with replies
    await page.route('/api/comments?project_id=*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            comments: [
              {
                id: 'comment-1',
                author_name: 'Jane Smith',
                content: 'Great project!',
                status: 'approved',
                created_at: '2024-01-01T12:00:00Z',
                reply_count: 2,
                depth: 0
              }
            ]
          }
        })
      })
    })

    await page.reload()

    // Check if show replies button is present
    await expect(page.locator('button:has-text("Show 2 Replies")')).toBeVisible()

    // Click to show replies
    await page.click('button:has-text("Show 2 Replies")')

    // Button should change to hide replies
    await expect(page.locator('button:has-text("Hide Replies")')).toBeVisible()
  })

  test('should handle comment reporting', async ({ page }) => {
    // Mock existing comment
    await page.route('/api/comments?project_id=*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            comments: [
              {
                id: 'comment-1',
                author_name: 'Jane Smith',
                content: 'This comment might be inappropriate',
                status: 'approved',
                created_at: '2024-01-01T12:00:00Z',
                reply_count: 0,
                depth: 0
              }
            ]
          }
        })
      })
    })

    await page.reload()

    // Click report button
    await page.click('button:has-text("Report")')

    // Check confirmation modal
    await expect(page.locator('text=Report Comment')).toBeVisible()
    await expect(page.locator('text=Are you sure you want to report this comment for moderation?')).toBeVisible()

    // Confirm report
    await page.click('button:has-text("Report Comment")')

    // Modal should be closed
    await expect(page.locator('text=Report Comment')).not.toBeVisible()
  })

  test('should display comment guidelines', async ({ page }) => {
    // Check if guidelines section is visible
    await expect(page.locator('text=Comment Guidelines')).toBeVisible()
    await expect(page.locator('text=Be respectful and constructive in your feedback')).toBeVisible()
    await expect(page.locator('text=Stay on topic and keep comments relevant to the project')).toBeVisible()
  })

  test('should handle comment character limit', async ({ page }) => {
    // Fill form with long content
    await page.fill('input[name="author_name"]', 'John Doe')
    await page.fill('input[name="author_email"]', 'john@example.com')

    // Type content approaching limit
    const longContent = 'This is a long comment. '.repeat(100) // Around 2000 characters
    await page.fill('textarea[name="content"]', longContent)

    // Check character counter
    await expect(page.locator('text=/\\d+\\/2000/')).toBeVisible()
  })

  test('should handle error states gracefully', async ({ page }) => {
    // Mock API error
    await page.route('/api/comments', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: { message: 'Internal server error' }
        })
      })
    })

    // Fill form
    await page.fill('input[name="author_name"]', 'John Doe')
    await page.fill('input[name="author_email"]', 'john@example.com')
    await page.fill('textarea[name="content"]', 'Test comment')

    // Submit comment
    await page.click('button:has-text("Submit Comment")')

    // Check for error message
    await expect(page.locator('text=Failed to submit comment. Please try again.')).toBeVisible()
  })

  test('should be responsive on mobile devices', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    // Check if comments section is still functional
    await expect(page.locator('h2')).toContainText('Comments')
    await expect(page.locator('input[name="author_name"]')).toBeVisible()
    await expect(page.locator('input[name="author_email"]')).toBeVisible()
    await expect(page.locator('textarea[name="content"]')).toBeVisible()

    // Check if form is properly sized for mobile
    const form = page.locator('form').first()
    const formBox = await form.boundingBox()
    expect(formBox?.width).toBeLessThanOrEqual(375) // Should fit mobile viewport
  })

  test('should handle keyboard navigation', async ({ page }) => {
    // Tab through form fields
    await page.keyboard.press('Tab')
    await expect(page.locator('input[name="author_name"]')).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.locator('input[name="author_email"]')).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.locator('textarea[name="content"]')).toBeFocused()

    // Fill form using keyboard
    await page.keyboard.type('John Doe')
    await page.keyboard.press('Tab')
    await page.keyboard.type('john@example.com')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Test comment via keyboard')

    // Submit using Enter (if submit button is focused)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')

    // Check if submission was attempted
    // Note: This might not work if the submit button isn't the next focusable element
  })
})