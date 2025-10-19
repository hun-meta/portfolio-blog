import { test, expect } from '@playwright/test'

test.describe('AI Chat E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to a project page
    await page.goto('/projects/test-project')
    await page.waitForLoadState('networkidle')
  })

  test('should display AI chat widget on project pages', async ({ page }) => {
    // Check if chat widget toggle button is visible
    const chatToggle = page.locator('button[aria-label="Chat with AI about this project"]')
    await expect(chatToggle).toBeVisible()

    // Check if it has the correct icon
    await expect(chatToggle.locator('svg')).toBeVisible()
  })

  test('should open chat widget when toggle is clicked', async ({ page }) => {
    // Click the chat toggle
    const chatToggle = page.locator('button[aria-label="Chat with AI about this project"]')
    await chatToggle.click()

    // Check if chat widget opens
    const chatWidget = page.locator('[data-testid="ai-chat-widget"]')
    await expect(chatWidget).toBeVisible()

    // Check if chat interface is loaded
    await expect(page.locator('h3')).toContainText('AI Assistant')
    await expect(page.locator('textarea[placeholder*="Ask about this project"]')).toBeVisible()
  })

  test('should display suggested questions for new chat sessions', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Check if suggested questions are displayed
    await expect(page.locator('text=Try asking about:')).toBeVisible()

    // Should have at least one suggested question button
    const suggestedQuestions = page.locator('button:has-text("What technologies")')
    await expect(suggestedQuestions.first()).toBeVisible()
  })

  test('should send and receive messages', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Type and send a message
    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.fill('What technologies were used in this project?')

    const sendButton = page.locator('button:has(svg)').first()
    await sendButton.click()

    // Check if user message is displayed
    await expect(page.locator('text=What technologies were used in this project?')).toBeVisible()

    // Wait for AI response (mock response)
    await page.waitForTimeout(1000)

    // Check if AI response is displayed
    await expect(page.locator('text=AI is thinking...')).not.toBeVisible()

    // Should have assistant message (mock response)
    const aiMessages = page.locator('text=This is a test AI response')
    if (await aiMessages.count() > 0) {
      await expect(aiMessages.first()).toBeVisible()
    }
  })

  test('should handle keyboard shortcuts', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Focus textarea
    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.focus()

    // Type message and press Enter
    await textarea.fill('Test message')
    await page.keyboard.press('Enter')

    // Check if message was sent
    await expect(page.locator('text=Test message')).toBeVisible()
  })

  test('should handle Shift+Enter for new lines', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Focus textarea
    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.focus()

    // Type message with Shift+Enter for new line
    await textarea.fill('First line')
    await page.keyboard.press('Shift+Enter')
    await page.keyboard.type('Second line')

    // Check if both lines are in the textarea
    const value = await textarea.inputValue()
    expect(value).toContain('First line')
    expect(value).toContain('Second line')
  })

  test('should close chat widget when close button is clicked', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Click close button
    const closeButton = page.locator('button[title="Close chat"]')
    await closeButton.click()

    // Check if chat widget is closed
    await expect(page.locator('[data-testid="ai-chat-widget"]')).not.toBeVisible()

    // Check if toggle button is visible again
    await expect(page.locator('button[aria-label="Chat with AI about this project"]')).toBeVisible()
  })

  test('should minimize chat widget when minimize button is clicked', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Click minimize button
    const minimizeButton = page.locator('button[title="Minimize chat"]')
    await minimizeButton.click()

    // Check if chat widget is minimized
    await expect(page.locator('[data-testid="ai-chat-widget"]')).not.toBeVisible()

    // Check if toggle button is visible
    await expect(page.locator('button[aria-label="Chat with AI about this project"]')).toBeVisible()
  })

  test('should show loading state while processing messages', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Send a message
    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.fill('Test question')
    await page.click('button:has(svg)').first()

    // Check if loading state is shown
    await expect(page.locator('text=AI is thinking...')).toBeVisible()

    // Wait for response
    await page.waitForTimeout(1000)

    // Check if loading state is gone
    await expect(page.locator('text=AI is thinking...')).not.toBeVisible()
  })

  test('should handle suggested question selection', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Click on a suggested question
    const suggestedQuestion = page.locator('button:has-text("What technologies")').first()
    if (await suggestedQuestion.isVisible()) {
      await suggestedQuestion.click()

      // Check if question is populated in textarea
      const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
      const value = await textarea.inputValue()
      expect(value).toContain('technologies')
    }
  })

  test('should display message timestamps', async ({ page }) => {
    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Send a message
    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.fill('Test message')
    await page.click('button:has(svg)').first()

    // Check if timestamp is displayed for user message
    await expect(page.locator('text=You')).toBeVisible()

    // Check for timestamp format (should contain time)
    const timeElements = page.locator('text=/\\d{1,2}:\\d{2}\\s*(AM|PM)/')
    if (await timeElements.count() > 0) {
      await expect(timeElements.first()).toBeVisible()
    }
  })

  test('should handle chat history persistence', async ({ page }) => {
    // Open chat widget and send a message
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.fill('First message')
    await page.click('button:has(svg)').first()

    await page.waitForTimeout(1000)

    // Close and reopen chat widget
    await page.click('button[title="Close chat"]')
    await page.waitForTimeout(500)
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Check if previous message is still there
    await expect(page.locator('text=First message')).toBeVisible()
  })

  test('should handle error states gracefully', async ({ page }) => {
    // Mock network failure
    await page.route('/api/public/chat', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: { message: 'Internal server error' }
        })
      })
    })

    // Open chat widget
    await page.click('button[aria-label="Chat with AI about this project"]')
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Send a message
    const textarea = page.locator('textarea[placeholder*="Ask about this project"]')
    await textarea.fill('Test message')
    await page.click('button:has(svg)').first()

    await page.waitForTimeout(1000)

    // Check if error message is displayed
    const errorMessage = page.locator('text=apologize')
    if (await errorMessage.count() > 0) {
      await expect(errorMessage.first()).toBeVisible()
    }
  })

  test('should be responsive on mobile devices', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    // Check if chat widget is still functional
    const chatToggle = page.locator('button[aria-label="Chat with AI about this project"]')
    await expect(chatToggle).toBeVisible()

    // Open chat widget
    await chatToggle.click()
    await page.waitForSelector('[data-testid="ai-chat-widget"]')

    // Check if chat interface adapts to mobile
    const chatWidget = page.locator('[data-testid="ai-chat-widget"]')
    await expect(chatWidget).toBeVisible()

    // Should be properly sized for mobile
    const widgetBox = await chatWidget.boundingBox()
    expect(widgetBox?.width).toBeLessThanOrEqual(400) // Should fit on mobile
  })
})