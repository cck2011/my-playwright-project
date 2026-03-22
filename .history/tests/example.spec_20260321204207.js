// @ts-check
import { test, expect } from '@playwright/test';
const payload = require('../data/payload.js');

test('Desktop Automation Test', async ({ page }) => {
  // Validate payload before creating test run
  const accountNumber = payload.interactionInformation?.customerAccountNumber;
  expect(accountNumber).toBeDefined();
  expect(accountNumber).not.toBe('');
  const accountInt = parseInt(accountNumber, 10);
  expect(accountInt).toBeGreaterThanOrEqual(10001);
  expect(accountInt).toBeLessThanOrEqual(10050);
  console.log('Payload validation passed for customerAccountNumber:', accountNumber);
  

  // Create test run
  const response = await page.request.post('/api/testrun', {
    data: payload,
    headers: { 'Content-Type': 'application/json' }
  });
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  console.log('Test run created with response:', data);
  const runId = data.runId;
  expect(runId).toBeDefined();

  // Open the desktop
  await page.goto(`/desktop/${runId}`);
  console.log(`Navigated to desktop with runId: ${runId}`);

  // Connection state should be displayed in header
  await expect(page.locator('[data-testid="connection-status"]')).toHaveText('Connected');

  // Always set agent status to Ready
  const statusSelect = page.locator('[data-testid="agent-status-select"]');
  console.log('Setting agent status to Ready', statusSelect);
  await expect(statusSelect).toBeVisible();
  await statusSelect.selectOption('Ready');
  await expect(statusSelect).toHaveValue('Ready');

  // Click accept chat invite once the agent is Ready
  const acceptButton = page.locator('[data-testid="accept-chat-invite"]');
  await expect(acceptButton).toBeVisible({ timeout: 15000 });
  await acceptButton.click();

  // // Wait until chat waiting state clears or changes
  // await page.waitForFunction(() => {
  //   const waiting = document.querySelector('[data-testid="chat-waiting"]');
  //   return !waiting || waiting.offsetParent === null;
  // }, null, { timeout: 15000 });

  // Verify interaction information using payload values (not hardcoded)
  const interaction = payload.interactionInformation;
  await expect(page.locator('[data-testid="interaction-id"]')).toHaveText(interaction.interactionId);
  await expect(page.locator('[data-testid="channel"]')).toHaveText(interaction.channel);
  await expect(page.locator('[data-testid="auth-status"]')).toHaveText(interaction.authenticationStatus);
  await expect(page.locator('[data-testid="customer-account-number"]')).toHaveText(interaction.customerAccountNumber);
  await expect(page.locator('[data-testid="journey-name"]')).toHaveText(interaction.journeyName);
  await expect(page.locator('[data-testid="queue-name"]')).toHaveText(interaction.queueName);
  await expect(page.locator('[data-testid="desktop-status"]')).toHaveText(interaction.agentDesktopStatus);

  // Verify profile data (assuming authenticated, customer profile is loaded)
  await expect(page.locator('[data-testid="tab-customer-profile"]')).toBeVisible();
  await expect(page.locator('#root > div > div > div > section.workspace-side > div > div.tab-panel > section > div.detail-grid.compact > div:nth-child(2) > strong')).toContainText(interaction.customerAccountNumber);

  // // Verify chat transcript
  // const messages = page.locator('[data-testid="chat-message"]');
  // await expect(messages).toHaveCount(3);
  // await expect(messages.nth(0)).toContainText('I was charged twice this month.');
  // await expect(messages.nth(0)).toContainText('Customer');
  // await expect(messages.nth(1)).toContainText('I can help with billing issues.');
  // await expect(messages.nth(1)).toContainText('Bot');
  // await expect(messages.nth(2)).toContainText('Handoff to Billing Tier 1');
  // await expect(messages.nth(2)).toContainText('System');

  // // Simulate live chat message
  // const chatInput = page.locator('[data-testid="chat-input"]');
  // await chatInput.fill('Hello from agent');
  // await page.click('[data-testid="send-button"]');

  // // Validate chat behavior - expect the message to appear
  // await expect(page.locator('[data-testid="chat-message"]').last()).toContainText('Hello from agent');

  // // Test for message count badge bug - send 40 more messages
  // for (let i = 0; i < 40; i++) {
  //   await chatInput.fill(`Test message ${i + 1}`);
  //   await page.click('[data-testid="send-button"]');
  //   // Small delay to simulate typing
  //   await page.waitForTimeout(50);
  // }

  // // Check message count badge
  // const badge = page.locator('[data-testid="message-count-badge"]');
  // await expect(badge).toBeVisible();
  // const badgeText = await badge.textContent();
  // const messageCount = parseInt(badgeText || '0');

  // // Expected count: 3 initial + 1 agent message + 40 test messages = 44
  // // But due to bug, it might stop at 35
  // expect(messageCount).toBe(44); // This assertion will fail if the bug is present, detecting the defect

  // // Additional validation: ensure all messages are in the chat
  // const allMessages = page.locator('[data-testid="chat-message"]');
  // await expect(allMessages).toHaveCount(44);
});
