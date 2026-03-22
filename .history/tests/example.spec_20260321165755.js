// @ts-check
import { test, expect } from '@playwright/test';
const payload = require('../data/payload.js');

test('Desktop Automation Test', async ({ page }) => {
    "interactionInformation": {
      "interactionId": "CHAT-10001",
      "channel": "Chat",
      "authenticationStatus": "Authenticated",
      "customerAccountNumber": "10012",
      "journeyName": "Billing Support",
      "queueName": "Billing Tier 1",
      "agentDesktopStatus": "Connected",
      "startTime": "2026-03-11T10:30:00Z"
    },
    "chatTranscript": [
      {
        "sender": "Customer",
        "timestamp": "14:31:01",
        "message": "I was charged twice this month."
      },
      {
        "sender": "Bot",
        "timestamp": "14:31:09",
        "message": "I can help with billing issues."
      },
      {
        "sender": "System",
        "timestamp": "14:31:50",
        "message": "Handoff to Billing Tier 1"
      }
    ]
  };

  // Create test run
  const response = await page.request.post('/api/testrun', {
    data: payload,
    headers: { 'Content-Type': 'application/json' }
  });
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  const runId = data.runId;
  expect(runId).toBeDefined();

  // Open the desktop
  await page.goto(`/desktop/${runId}`);

  // Handle initial agent status - assume status shows "Connected"
  await expect(page.locator('[data-testid="agent-status"]')).toHaveText('Connected');

  // Wait for chat invite to appear
  await page.waitForSelector('[data-testid="chat-invite"]');

  // Accept the chat invite
  await page.click('[data-testid="accept-chat"]');

  // Verify interaction information
  await expect(page.locator('[data-testid="interaction-id"]')).toHaveText('CHAT-10001');
  await expect(page.locator('[data-testid="channel"]')).toHaveText('Chat');
  await expect(page.locator('[data-testid="authentication-status"]')).toHaveText('Authenticated');
  await expect(page.locator('[data-testid="customer-account-number"]')).toHaveText('10012');
  await expect(page.locator('[data-testid="journey-name"]')).toHaveText('Billing Support');
  await expect(page.locator('[data-testid="queue-name"]')).toHaveText('Billing Tier 1');
  await expect(page.locator('[data-testid="agent-desktop-status"]')).toHaveText('Connected');

  // Verify profile data (assuming authenticated, customer profile is loaded)
  await expect(page.locator('[data-testid="customer-profile"]')).toBeVisible();
  // Assuming profile shows account number
  await expect(page.locator('[data-testid="profile-account"]')).toContainText('10012');

  // Verify chat transcript
  const messages = page.locator('[data-testid="chat-message"]');
  await expect(messages).toHaveCount(3);
  await expect(messages.nth(0)).toContainText('I was charged twice this month.');
  await expect(messages.nth(0)).toContainText('Customer');
  await expect(messages.nth(1)).toContainText('I can help with billing issues.');
  await expect(messages.nth(1)).toContainText('Bot');
  await expect(messages.nth(2)).toContainText('Handoff to Billing Tier 1');
  await expect(messages.nth(2)).toContainText('System');

  // Simulate live chat message
  const chatInput = page.locator('[data-testid="chat-input"]');
  await chatInput.fill('Hello from agent');
  await page.click('[data-testid="send-button"]');

  // Validate chat behavior - expect the message to appear
  await expect(page.locator('[data-testid="chat-message"]').last()).toContainText('Hello from agent');

  // Test for message count badge bug - send 40 more messages
  for (let i = 0; i < 40; i++) {
    await chatInput.fill(`Test message ${i + 1}`);
    await page.click('[data-testid="send-button"]');
    // Small delay to simulate typing
    await page.waitForTimeout(50);
  }

  // Check message count badge
  const badge = page.locator('[data-testid="message-count-badge"]');
  await expect(badge).toBeVisible();
  const badgeText = await badge.textContent();
  const messageCount = parseInt(badgeText || '0');

  // Expected count: 3 initial + 1 agent message + 40 test messages = 44
  // But due to bug, it might stop at 35
  expect(messageCount).toBe(44); // This assertion will fail if the bug is present, detecting the defect

  // Additional validation: ensure all messages are in the chat
  const allMessages = page.locator('[data-testid="chat-message"]');
  await expect(allMessages).toHaveCount(44);
});
