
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
      const desktopUrl = `/desktop/${data.runId}`;
  await page.goto(desktopUrl);
      return { accepted: true, runId: data.runId };
    } else {
      const errorText = await response.text();
      console.log(`Rejected - Error: ${errorText}`);
      return { accepted: false, error: errorText };
    }
  }

  // Base payload for individual field tests
  const basePayload = payload;


  // // Run all field validation tests
  // for (const test of fieldTests) {
  //   await testPayload(test.description, test.payload);
  // }

  // Helper to generate edge case payloads for a given field
  function edgeCasesForField(field, valid, cases) {
    return cases.map(({ description, value }) => ({
      description: `${field}: ${description}`,
      payload: {
        ...basePayload,
        interactionInformation: {
          ...basePayload.interactionInformation,
          [field]: value
        }
      }
    }));
  }

  // Helper for chatTranscript edge cases
  function chatTranscriptEdgeCases(cases) {
    return cases.map(({ description, value }) => ({
      description: `chatTranscript: ${description}`,
      payload: {
        ...basePayload,
        chatTranscript: value
      }
    }));
  }

  // Edge cases for each field
  const edgeCaseTests = [
    ...edgeCasesForField('interactionId', 'CHAT-10001', [
      { description: 'empty', value: '' },
      //interactionId: must not be blank"
      { description: 'very long', value: 'CHAT-' + '9'.repeat(10000) }
      //sucessfully accepted, but bad ui
    ]),
    ...edgeCasesForField('channel', 'Chat', [
      { description: 'empty', value: '' },
      { description: 'special chars', value: '!@#$%^&*()' },
      { description: 'very long', value: 'A'.repeat(500) }
    ]),//channel must be Chat
    ...edgeCasesForField('authenticationStatus', 'Authenticated', [
      { description: 'empty', value: '' },
      { description: 'invalid', value: 'InvalidStatus' }  
    ]),//authenticationStatus must be Authenticated or Not Authenticated
    ...edgeCasesForField('customerAccountNumber', '10003', [
      { description: 'empty', value: '' },
      { description: 'out of range (99999)', value: '99999' }
    ]),
    ...edgeCasesForField('journeyName', 'Billing Support', [
      { description: 'empty', value: '' },//journeyName: must not be blank
      { description: 'very long', value: 'J'.repeat(20000) }//sucess
    ]),
    ...edgeCasesForField('queueName', 'Billing Tier 1', [
      { description: 'empty', value: '' },//must not be blank
      { description: 'special chars', value: '!@#$%^&*()' },//sucess
      { description: 'very long', value: 'J'.repeat(20000) }//sucess
    ]),
    ...edgeCasesForField('agentDesktopStatus', 'Connected', [
      { description: 'empty', value: '' },//must not be blank
      { description: 'invalid', value: 'Disconnected' } // sucess
    ]),
    ...edgeCasesForField('startTime', '2026-03-11T10:30:00Z', [
      { description: 'empty', value: '' },//startTime: must not be null
      { description: 'invalid', value: 'invalid-date-format' }//Bad Request
    ]),
    ...chatTranscriptEdgeCases([
      { description: 'very long message', value: [{ sender: 'Customer', timestamp: '14:31:01', message: 'M'.repeat(10000000) }] },
      // "chatTranscript[0].message: size must be between 0 and 1000"
      { description: 'very long transcript ', value: Array.from({ length: 1000 }, (_, i) => ({ sender: i % 2 === 0 ? 'Customer' : 'Bot', timestamp: `14:${String(31 + (i % 29)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`, message: `Message ${i + 1}: ${'This is a test message. '.repeat(5)}` })) }
      // "details":["chatTranscript: size must be between 0 and 500"]
    ])
  ];

  for (const test of edgeCaseTests) {
    await testPayload(test.description, test.payload);
    await new Promise(res => setTimeout(res, 1000)); // Wait 1 second between requests
  }

  // console.log('\n--- API Validation Complete ---');
  //     // Wait for 1 minute to observe desktop behavior and message updates
  // console.log('Waiting for 1 minute to observe desktop behavior...');
  // await page.waitForTimeout(60000);
  // console.log('1 minute wait completed');
});


test('Agent status transitions and accept-chat-invite visibility', async ({ page }) => {
  // Go to desktop page (simulate a valid runId, or use a known valid one)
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

  const statusSelect = page.locator('[data-testid="agent-status-select"]');
  await expect(statusSelect).toBeVisible();
  const acceptInvite = page.locator('[data-testid="accept-chat-invite"]');

  // Helper to set status and check invite visibility
  async function setStatusAndCheck(status, shouldBeVisible) {
    await statusSelect.selectOption(status);
    await expect(statusSelect).toHaveValue(status);
    if (shouldBeVisible) {
      console.log(`Checking visibility for status: ${status}`);
      await expect(acceptInvite).toBeVisible({ timeout: 5000 });
    } else {
      console.log(`Checking invisibility for status: ${status}`);
      await expect(acceptInvite).toBeHidden();
    }
  }

  // Start at Ready
  await setStatusAndCheck('Ready', true);
  // Ready -> Not Ready
  await setStatusAndCheck('Not Ready', false);
  // Not Ready -> Ready
  await setStatusAndCheck('Ready', true);
  // Ready -> Offline
  await setStatusAndCheck('Offline', false);
  // Offline -> Ready
  await setStatusAndCheck('Ready', true);
  // Not Ready -> Offline
  await setStatusAndCheck('Not Ready', false);
  await setStatusAndCheck('Offline', false);
  // Offline -> Not Ready
  await setStatusAndCheck('Not Ready', false);//Bug: acceptInvite is visible for Not Ready
});

// --- API behavior and performance validation ---
test('API behavior and performance validation', async ({ page }) => {
  const basePayload = require('../data/payload.js');

  // Helper: generate edge case payloads for a field
  function edgeCasesForPayloadField(field, cases) {
    return cases.map(({ description, value }) => {
      if (field === 'chatTranscript') {
        return {
          description: `chatTranscript: ${description}`,
          payload: {
            ...basePayload,
            chatTranscript: value
          }
        };
      } else {
        return {
          description: `${field}: ${description}`,
          payload: {
            ...basePayload,
            interactionInformation: {
              ...basePayload.interactionInformation,
              [field]: value
            }
          }
        };
      }
    });
  }

  // Helper: send API and check response
  async function testPayloadWithTiming(description, testPayload) {
    const start = Date.now();
    const response = await page.request.post('/api/testrun', {
      data: testPayload,
      headers: { 'Content-Type': 'application/json' }
    });
    const duration = Date.now() - start;
    let result;
    try {
      result = await response.json();
    } catch {
      result = await response.text();
    }
    console.log(`\n[${description}] Status: ${response.status()} | Time: ${duration}ms | Body:`, result);
    return { status: response.status(), duration, body: result };
  }

  // 1. Field edge case validation
  const edgeCaseTests = [
    ...edgeCasesForPayloadField('interactionId', [
      { description: 'empty', value: '' },
      //interactionId: must not be blank"
      { description: 'very long', value: 'CHAT-' + '9'.repeat(10000) }
      //successfully accepted, but bad ui
    ]),
    ...edgeCasesForPayloadField('channel', [
      { description: 'empty', value: '' },
      { description: 'special chars', value: '!@#$%^&*()' },
      { description: 'very long', value: 'A'.repeat(500) }
    ]),//channel must be Chat
    ...edgeCasesForPayloadField('authenticationStatus', [
      { description: 'empty', value: '' },
      { description: 'invalid', value: 'InvalidStatus' }
    ]),//authenticationStatus must be Authenticated or Not Authenticated
    ...edgeCasesForPayloadField('customerAccountNumber', [
      { description: 'empty', value: '' },
      { description: 'out of range (99999)', value: '99999' }
    ]),
    ...edgeCasesForPayloadField('journeyName', [
      { description: 'empty', value: '' },//journeyName: must not be blank
      { description: 'very long', value: 'J'.repeat(20000) }//success
    ]),
    ...edgeCasesForPayloadField('queueName', [
      { description: 'empty', value: '' },//must not be blank
      { description: 'special chars', value: '!@#$%^&*()' },//success
      { description: 'very long', value: 'J'.repeat(20000) }//success
    ]),
    ...edgeCasesForPayloadField('agentDesktopStatus', [
      { description: 'empty', value: '' },//must not be blank
      { description: 'invalid', value: 'Disconnected' } // success
    ]),
    ...edgeCasesForPayloadField('startTime', [
      { description: 'empty', value: '' },//startTime: must not be null
      { description: 'invalid', value: 'invalid-date-format' }//Bad Request
    ]),
    ...edgeCasesForPayloadField('chatTranscript', [
      { description: 'very long message', value: [{ sender: 'Customer', timestamp: '14:31:01', message: 'M'.repeat(10000000) }] },
      // "chatTranscript[0].message: size must be between 0 and 1000"
      { description: 'very long transcript ', value: Array.from({ length: 1000 }, (_, i) => ({ sender: i % 2 === 0 ? 'Customer' : 'Bot', timestamp: `14:${String(31 + (i % 29)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`, message: `Message ${i + 1}: ${'This is a test message. '.repeat(5)}` })) }
      // "details":["chatTranscript: size must be between 0 and 500"]
    ])
  ];

  for (const test of edgeCaseTests) {
    const result = await testPayloadWithTiming(test.description, test.payload);
    // Status code check
    if (test.description.includes('empty') || test.description.includes('invalid') || test.description.includes('very long message')) {
      if (result.status && result.status >= 400) {
        console.log('✔ Correctly rejected invalid payload');
      } else {
        console.error('❌ Should reject invalid payload, got:', result.status);
      }
    } else {
      if (result.status && result.status === 200) {
        console.log('✔ Accepted valid payload');
      } else {
        console.error('❌ Should accept valid payload, got:', result.status);
      }
    }
    // Response time
    if (result.duration > 2000) {
      console.warn('⚠️ Response time > 2s:', result.duration, 'ms');
    }
    // Structure check
    if (result.status === 200 && (!result.body.runId || typeof result.body.runId !== 'string')) {
      console.error('❌ Response missing runId');
    }
    await new Promise(res => setTimeout(res, 300));
  }

  // 2. invalid JSON
  const invalidJson = '{"interactionInformation": {"interactionId": "CHAT-10001"'; // missing closing
  const startInvalid = Date.now();
  const invalidResponse = await page.request.fetch('/api/testrun', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: invalidJson
  });
  const invalidDuration = Date.now() - startInvalid;
  const invalidText = await invalidResponse.text();
  console.log(`\n[Invalid JSON] Status: ${invalidResponse.status()} | Time: ${invalidDuration}ms | Body:`, invalidText);
  if (invalidResponse.status() >= 400) {
    console.log('✔ Correctly rejected invalid JSON');
  } else {
    console.error('❌ Should reject invalid JSON');
  }

  // 3. duplicate request
  const dupPayload = JSON.parse(JSON.stringify(basePayload));
  const dupResult1 = await testPayloadWithTiming('Duplicate request 1', dupPayload);
  const dupResult2 = await testPayloadWithTiming('Duplicate request 2', dupPayload);
  if (dupResult2.status && dupResult2.status >= 400) {
    console.log('✔ Duplicate request correctly rejected or flagged');
  } else {
    console.warn('⚠️ Duplicate request not rejected, status:', dupResult2.status);
  }

  // 4. rate limit
  const rateLimitPayload = JSON.parse(JSON.stringify(basePayload));
  let rateLimitHit = false;
  for (let i = 0; i < 10; i++) {
    const rateResult = await testPayloadWithTiming(`Rate limit test #${i+1}`, rateLimitPayload);
    if (rateResult.status && rateResult.status >= 429) {
      rateLimitHit = true;
      console.log('✔ Rate limit triggered at request', i+1);
      break;
    }
    await new Promise(res => setTimeout(res, 100));
  }
  if (!rateLimitHit) {
    console.warn('⚠️ Rate limit not triggered (within 10 requests)');
  }
});