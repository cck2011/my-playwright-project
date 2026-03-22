// @ts-check
import { test, expect } from '@playwright/test';
const payload = require('../data/payload.js');
const extremePayload = require('../data/extreme-payload.js');

/**
 * @typedef {Object} InteractionInformation
 * @property {string} interactionId
 * @property {string} channel
 * @property {string} authenticationStatus
 * @property {string} customerAccountNumber
 * @property {string} journeyName
 * @property {string} queueName
 * @property {string} agentDesktopStatus
 * @property {string} startTime
 */

/**
 * @typedef {Object} ChatMessage
 * @property {string} sender
 * @property {string} timestamp
 * @property {string} message
 */

/**
 * @typedef {Object} Payload
 * @property {InteractionInformation} interactionInformation
 * @property {ChatMessage[]} chatTranscript
 */

/**
 * Function to validate all fields in the JSON payload
 * @param {Payload} payload
 */
function validatePayload(payload) {
  // Validate interactionInformation
  const interaction = payload.interactionInformation;
  expect(interaction).toBeDefined();
  expect(typeof interaction.interactionId).toBe('string');
  expect(interaction.interactionId).toMatch(/^CHAT-\d+$/);
  expect(typeof interaction.channel).toBe('string');
  expect(typeof interaction.authenticationStatus).toBe('string');
  expect(typeof interaction.customerAccountNumber).toBe('string');
  expect(interaction.customerAccountNumber).toMatch(/^\d+$/);
  const accountInt = parseInt(interaction.customerAccountNumber, 10);
  expect(accountInt).toBeGreaterThanOrEqual(10001);
  expect(accountInt).toBeLessThanOrEqual(10050);
  expect(typeof interaction.journeyName).toBe('string');
  expect(typeof interaction.queueName).toBe('string');
  expect(typeof interaction.agentDesktopStatus).toBe('string');
  expect(typeof interaction.startTime).toBe('string');
  expect(interaction.startTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

  // Validate chatTranscript
  const transcript = payload.chatTranscript;
  expect(Array.isArray(transcript)).toBe(true);
  transcript.forEach((msg, index) => {
    expect(typeof msg.sender).toBe('string');
    expect(typeof msg.timestamp).toBe('string');
    expect(msg.timestamp).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(typeof msg.message).toBe('string');
  });

  console.log('All fields in JSON payload validated successfully.');
}

test('Desktop Automation Test', async ({ page }) => {
  // Validate all fields in the payload
  // validatePayload(payload);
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
  



  // Test for message count badge bug - send test messages
  const amountOfTestMessages = 40;
  for (let i = 0; i < amountOfTestMessages; i++) {
    await chatInput.fill(`Test message ${i + 1}`);
    await page.click('[data-testid="agent-chat-send"]');
    // Small delay to simulate typing
    // await page.waitForTimeout(500);
  }
  // Validate chat behavior - expect the message to appear
  await expect(page.locator('[data-testid^="transcript-message-"]').last()).toContainText('Test message ' + amountOfTestMessages);


  // Check message count badge
  const badge = page.locator('.panel-badge');
  await expect(badge).toBeVisible();
  const badgeText = await badge.textContent();
  // Extract number from "X messages" format
  const messageMatch = badgeText?.match(/(\d+)\s+messages?/);
  const messageCount = messageMatch ? parseInt(messageMatch[1], 10) : 0;
  
  // Calculate expected message count
  // Each agent message generates a customer response
  const expectedMessageCount = transcript.length + (amountOfTestMessages * 2);
  
  console.log('Message count badge shows:', badgeText, '- Parsed count:', messageCount);
  console.log('Expected:', transcript.length + ' + ((' + amountOfTestMessages + ') * 2) =', expectedMessageCount);

  // Additional validation: ensure all messages are in the chat
  const allMessages = page.locator('[data-testid^="transcript-message-"]');
  await expect(allMessages).toHaveCount(expectedMessageCount);

    // Wait for 1 minute to observe desktop behavior and message updates
  // console.log('Waiting for 1 minute to observe desktop behavior...');
  // await page.waitForTimeout(60000);
  // console.log('1 minute wait completed');
});

test('API Validation with Extreme Payload', async ({ page }) => {
  // Helper function to test a payload and log results
  async function testPayload(description, testPayload) {
    console.log(`\n--- Testing: ${description} ---`);
    const response = await page.request.post('/api/testrun', {
      data: testPayload,
      headers: { 'Content-Type': 'application/json' }
    });

    console.log(`Status: ${response.status()}`);
    if (response.ok()) {
      const data = await response.json();
      console.log(`Accepted - runId: ${data.runId}`);
      return { accepted: true, runId: data.runId };
    } else {
      const errorText = await response.text();
      console.log(`Rejected - Error: ${errorText}`);
      return { accepted: false, error: errorText };
    }
  }

  // Base payload for individual field tests
  const basePayload = {
    interactionInformation: {
      interactionId: 'CHAT-10001',
      channel: 'Chat',
      authenticationStatus: 'Authenticated',
      customerAccountNumber: '10003',
      journeyName: 'Billing Support',
      queueName: 'Billing Tier 1',
      agentDesktopStatus: 'Connected',
      startTime: '2026-03-11T10:30:00Z'
    },
    chatTranscript: [{
      sender: 'Customer',
      timestamp: '14:31:01',
      message: 'Test message'
    }]
  };

  // Individual field validation tests
  const fieldTests = [
    {
      description: 'Empty interactionId',
      payload: {
        ...basePayload,
        interactionInformation: { ...basePayload.interactionInformation, interactionId: '' }
      }
    },
    {
      description: 'Invalid startTime format',
      payload: {
        ...basePayload,
        interactionInformation: { ...basePayload.interactionInformation, startTime: 'invalid-date' }
      }
    },
    {
      description: 'Out of range account number (99999)',
      payload: {
        ...basePayload,
        interactionInformation: { ...basePayload.interactionInformation, customerAccountNumber: '99999' }
      }
    },
    {
      description: 'Empty chat message',
      payload: {
        ...basePayload,
        chatTranscript: [{ sender: 'Customer', timestamp: '14:31:01', message: '' }]
      }
    },
    {
      description: 'Invalid timestamp (99:99:99)',
      payload: {
        ...basePayload,
        chatTranscript: [{ sender: 'Customer', timestamp: '99:99:99', message: 'Test' }]
      }
    },
    {
      description: 'Very long channel (500 chars)',
      payload: {
        ...basePayload,
        interactionInformation: { ...basePayload.interactionInformation, channel: 'A'.repeat(500) }
      }
    },
    {
      description: 'Authentication status: Not Authenticated',
      payload: {
        ...basePayload,
        interactionInformation: { ...basePayload.interactionInformation, authenticationStatus: 'Not Authenticated' }
      }
    },
    {
      description: 'Agent desktop status: Offline',
      payload: {
        ...basePayload,
        interactionInformation: { ...basePayload.interactionInformation, agentDesktopStatus: 'Offline' }
      }
    },
    {
      description: 'Very long chat transcript (100 messages)',
      payload: {
        ...basePayload,
        chatTranscript: Array.from({ length: 100 }, (_, i) => ({
          sender: i % 2 === 0 ? 'Customer' : 'Agent',
          timestamp: `14:${String(31 + (i % 29)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`,
          message: `Message ${i + 1}: ${'This is a test message. '.repeat(5)}`
        }))
      }
    }
  ];

  // Run all field validation tests
  for (const test of fieldTests) {
    await testPayload(test.description, test.payload);
  }

  // Edge case tests for all JSON fields
  const edgeCaseTests = [
    // interactionId
    { description: 'interactionId: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, interactionId: '' } } },
    { description: 'interactionId: very long', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, interactionId: 'CHAT-' + '9'.repeat(100) } } },
    // channel
    { description: 'channel: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, channel: '' } } },
    { description: 'channel: special chars', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, channel: '!@#$%^&*()' } } },
    { description: 'channel: very long', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, channel: 'A'.repeat(500) } } },
    // authenticationStatus
    { description: 'authenticationStatus: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, authenticationStatus: '' } } },
    { description: 'authenticationStatus: invalid', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, authenticationStatus: 'InvalidStatus' } } },
    // customerAccountNumber
    { description: 'customerAccountNumber: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, customerAccountNumber: '' } } },
    { description: 'customerAccountNumber: out of range (99999)', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, customerAccountNumber: '99999' } } },
    // journeyName
    { description: 'journeyName: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, journeyName: '' } } },
    { description: 'journeyName: very long', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, journeyName: 'J'.repeat(200) } } },
    // queueName
    { description: 'queueName: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, queueName: '' } } },
    { description: 'queueName: special chars', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, queueName: '!@#$%^&*()' } } },
    // agentDesktopStatus
    { description: 'agentDesktopStatus: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, agentDesktopStatus: '' } } },
    { description: 'agentDesktopStatus: invalid', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, agentDesktopStatus: 'Disconnected' } } },
    // startTime
    { description: 'startTime: empty', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, startTime: '' } } },
    { description: 'startTime: invalid', payload: { ...basePayload, interactionInformation: { ...basePayload.interactionInformation, startTime: 'invalid-date-format' } } },
    // chatTranscript: empty array
    { description: 'chatTranscript: empty array', payload: { ...basePayload, chatTranscript: [] } },
    // chatTranscript: missing fields
    { description: 'chatTranscript: missing fields', payload: { ...basePayload, chatTranscript: [{}] } },
    // chatTranscript: empty sender
    { description: 'chatTranscript: empty sender', payload: { ...basePayload, chatTranscript: [{ sender: '', timestamp: '14:31:01', message: 'msg' }] } },
    // chatTranscript: empty timestamp
    { description: 'chatTranscript: empty timestamp', payload: { ...basePayload, chatTranscript: [{ sender: 'Customer', timestamp: '', message: 'msg' }] } },
    // chatTranscript: invalid timestamp
    { description: 'chatTranscript: invalid timestamp', payload: { ...basePayload, chatTranscript: [{ sender: 'Customer', timestamp: '99:99:99', message: 'msg' }] } },
    // chatTranscript: empty message
    { description: 'chatTranscript: empty message', payload: { ...basePayload, chatTranscript: [{ sender: 'Customer', timestamp: '14:31:01', message: '' }] } },
    // chatTranscript: very long message
    { description: 'chatTranscript: very long message', payload: { ...basePayload, chatTranscript: [{ sender: 'Customer', timestamp: '14:31:01', message: 'M'.repeat(1000) }] } },
  ];

  for (const test of edgeCaseTests) {
    await testPayload(test.description, test.payload);
  }

  console.log('\n--- API Validation Complete ---');
});
