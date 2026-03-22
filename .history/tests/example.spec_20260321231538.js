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
  const desktopUrl = `/desktop/${runId}`;
  await page.goto(desktopUrl);
  console.log(`Navigated to desktop with full URL: ${page.url()}`);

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

  // Verify profile data (assuming authenticated, customer profile is loaded)
  await expect(page.locator('[data-testid="tab-customer-profile"]')).toBeVisible();

  // Fetch and verify sample profile data
  const profileResponse = await page.request.get(`/sampleprofile/${interaction.customerAccountNumber}.json`);
  expect(profileResponse.ok()).toBeTruthy();
  const profileData = await profileResponse.json();
  console.log('Fetched sample profile:', profileData);

  // Verify profile data matches sample profile
  // Assuming the profile shows name or other info from sample profile
  if (profileData.name) {
    await expect(page.locator('#root > div > div > div > section.workspace-side > div > div.tab-panel > section > div.detail-grid.compact > div:nth-child(1) > strong')).toHaveText(profileData.name);
  }
  // Verify interaction information using payload values

  const interaction = payload.interactionInformation;
  await expect(page.locator('[data-testid="interaction-id"]')).toHaveText(interaction.interactionId);
  await expect(page.locator('[data-testid="channel"]')).toHaveText(interaction.channel);
  await expect(page.locator('[data-testid="auth-status"]')).toHaveText(interaction.authenticationStatus);
  await expect(page.locator('[data-testid="customer-account-number"]')).toHaveText(interaction.customerAccountNumber);
  await expect(page.locator('[data-testid="journey-name"]')).toHaveText(interaction.journeyName);
  await expect(page.locator('[data-testid="queue-name"]')).toHaveText(interaction.queueName);
  await expect(page.locator('[data-testid="desktop-status"]')).toHaveText(interaction.agentDesktopStatus);
  await expect(page.locator('[data-testid="start-time"]')).toHaveText(interaction.startTime);

  

  // Verify chat transcript using payload data
  const transcript = payload.chatTranscript;
  const messages = page.locator('[data-testid^="transcript-message-"]');

  await expect(messages).toHaveCount(transcript.length);

  for (let i = 0; i < transcript.length; i++) {
    const message = transcript[i];
    // console.log(`Validating transcript message ${i}:`, message);
    await expect(page.locator(`[data-testid="transcript-sender-${i}"]`)).toHaveText(message.sender);
    await expect(page.locator(`[data-testid="transcript-timestamp-${i}"]`)).toHaveText(message.timestamp);
    await expect(page.locator(`[data-testid="transcript-text-${i}"]`)).toHaveText(message.message);
  }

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
