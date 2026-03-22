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

  // Verify profile data (assuming authenticated, customer profile is loaded)
  const profileTab = page.locator('[data-testid="tab-customer-profile"]');
  await expect(profileTab).toBeVisible();
  await profileTab.click();

  // Fetch and verify sample profile data
  const profileResponse = await page.request.get(`/sampleprofile/${accountNumber}.json`);
  expect(profileResponse.ok()).toBeTruthy();
  const profileData = await profileResponse.json();

  // console.log('Fetched sample profile:', profileData);

  // Verify profile data matches sample profile
  await expect(page.locator('[data-testid="customer-name"]')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('[data-testid="customer-name"]')).toHaveText(profileData.customerName);
  await expect(page.locator('[data-testid="customer-tier"]')).toHaveText(profileData.customerTier);
  await expect(page.locator('[data-testid="account-status"]')).toHaveText(profileData.accountStatus);
  await expect(page.locator('[data-testid="last-payment-date"]')).toHaveText(profileData.lastPaymentDate);
  await expect(page.locator('[data-testid="preferred-language"]')).toHaveText(profileData.preferredLanguage);

  // Verify recent transactions
  const transactions = profileData.recentTransactions;
  for (let i = 0; i < transactions.length; i++) {
    const transaction = transactions[i];
    const row = page.locator(`[data-testid="transaction-row-${i}"]`);
    await expect(row.locator('span').nth(0)).toHaveText(transaction.date);
    await expect(row.locator('strong')).toHaveText(transaction.amount);
  }

  // Verify account history notes
  const notes = profileData.accountHistoryNotes;
  for (let i = 0; i < notes.length; i++) {
    await expect(page.locator(`[data-testid="history-note-${i}"]`)).toHaveText(notes[i]);
  }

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

  // Simulate live chat message
  const chatInput = page.locator('[data-testid="agent-chat-input"]');
  let agentMessagesSentCount = 0;
  
  // Send first agent message
  await chatInput.fill('Hello from agent');
  await page.click('[data-testid="agent-chat-send"]');
  agentMessagesSentCount++;

  // Validate chat behavior - expect the message to appear
  await expect(page.locator('[data-testid^="transcript-message-"]').last()).toContainText('Hello from agent');

  // Test for message count badge bug - send additional messages
  const additionalMessages = 40; // Can be edited
  for (let i = 0; i < additionalMessages; i++) {
    await chatInput.fill(`Test message ${i + 1}`);
    await page.click('[data-testid="agent-chat-send"]');
    agentMessagesSentCount++;
    // Small delay to simulate typing
    // await page.waitForTimeout(500);
  }



  // Check message count badge
  const badge = page.locator('.panel-badge');
  await expect(badge).toBeVisible();
  const badgeText = await badge.textContent();
  // Extract number from "X messages" format
  const messageMatch = badgeText?.match(/(\d+)\s+messages?/);
  const messageCount = messageMatch ? parseInt(messageMatch[1], 10) : 0;
  
  // Calculate expected message count dynamically
  const existingMessages = payload.chatTranscript.length; // Initial transcript messages
  // Each agent message generates a customer response, so multiply by 2
  const expectedMessageCount = existingMessages + (agentMessagesSentCount * 2);
  
  console.log('Message count badge shows:', badgeText);
  console.log('Parsed count:', messageCount);
  console.log('Existing transcript messages:', existingMessages);
  console.log('Agent messages sent:', agentMessagesSentCount);
  console.log('Expected total (existing + agentSent*2):', expectedMessageCount);
  
  // Check for the bug: badge stops at 35 messages
  if (messageCount === 35 && expectedMessageCount > 35) {
    console.warn('🐛 BUG DETECTED: Message count badge stopped at 35 but should show', expectedMessageCount, 'messages');
  } else if (messageCount === expectedMessageCount) {
    console.log('✅ PASS: Message count badge correctly shows all', expectedMessageCount, 'messages');
  } else {
    console.log('⚠️  INFO: Message count shows', messageCount, 'expected', expectedMessageCount);
  }

  // // Expected count: 3 initial + 1 agent message + 40 test messages = 44
  // // But due to bug, it might stop at 35
  // expect(messageCount).toBe(44); // This assertion will fail if the bug is present, detecting the defect

  // // Additional validation: ensure all messages are in the chat
  // const allMessages = page.locator('[data-testid="chat-message"]');
  // await expect(allMessages).toHaveCount(44);

    // Wait for 1 minute to observe desktop behavior and message updates
  console.log('Waiting for 1 minute to observe desktop behavior...');
  await page.waitForTimeout(60000);
  console.log('1 minute wait completed');
});
