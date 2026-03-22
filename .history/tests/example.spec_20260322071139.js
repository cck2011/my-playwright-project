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
  const acceptInvite = page.locator('[data-testid="accept-chat-invite"]');

  // Helper to set status and check invite visibility
  async function setStatusAndCheck(status, shouldBeVisible) {
    await statusSelect.selectOption(status);
    await expect(statusSelect).toHaveValue(status);
    if (shouldBeVisible) {
      await expect(acceptInvite).toBeVisible({ timeout: 5000 });
    } else {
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
  await setStatusAndCheck('Not Ready', false);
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
    // ...edgeCasesForField('interactionId', 'CHAT-10001', [
    //   { description: 'empty', value: '' },
    //   //interactionId: must not be blank"
    //   { description: 'very long', value: 'CHAT-' + '9'.repeat(10000) }
    //   //sucessfully accepted, but bad ui
    // ]),
    
    // ...edgeCasesForField('channel', 'Chat', [
    //   { description: 'empty', value: '' },
    //   { description: 'special chars', value: '!@#$%^&*()' },
    //   { description: 'very long', value: 'A'.repeat(500) }
    // ]),//channel must be Chat
    // ...edgeCasesForField('authenticationStatus', 'Authenticated', [
    //   { description: 'empty', value: '' },
    //   { description: 'invalid', value: 'InvalidStatus' }
    // ]),//authenticationStatus must be Authenticated or Not Authenticated
    // ...edgeCasesForField('customerAccountNumber', '10003', [
    //   { description: 'empty', value: '' },
    //   { description: 'out of range (99999)', value: '99999' }
    // ]),
    // ...edgeCasesForField('journeyName', 'Billing Support', [
    //   { description: 'empty', value: '' },//journeyName: must not be blank
    //   { description: 'very long', value: 'J'.repeat(20000) }//sucess
    // ]),
    // ...edgeCasesForField('queueName', 'Billing Tier 1', [
    //   { description: 'empty', value: '' },//must not be blank
    //   { description: 'special chars', value: '!@#$%^&*()' },//sucess
    //   { description: 'very long', value: 'J'.repeat(20000) }//sucess
    // ]),
    ...edgeCasesForField('agentDesktopStatus', 'Connected', [
      { description: 'empty', value: '' },//must not be blank
      { description: 'invalid', value: 'Disconnected' } // sucess
    ]),
    // ...edgeCasesForField('startTime', '2026-03-11T10:30:00Z', [
    //   { description: 'empty', value: '' },//startTime: must not be null
    //   { description: 'invalid', value: 'invalid-date-format' }//Bad Request
    // ]),
    // ...chatTranscriptEdgeCases([
    //   { description: 'very long message', value: [{ sender: 'Customer', timestamp: '14:31:01', message: 'M'.repeat(10000000) }] },
    //   // "chatTranscript[0].message: size must be between 0 and 1000"
    //   { description: 'very long transcript ', value: Array.from({ length: 1000 }, (_, i) => ({ sender: i % 2 === 0 ? 'Customer' : 'Bot', timestamp: `14:${String(31 + (i % 29)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`, message: `Message ${i + 1}: ${'This is a test message. '.repeat(5)}` })) }
    //   // "details":["chatTranscript: size must be between 0 and 500"]
    // ])
  ];

  for (const test of edgeCaseTests) {
    await testPayload(test.description, test.payload);
    await new Promise(res => setTimeout(res, 1000)); // Wait 1 second between requests
  }

  console.log('\n--- API Validation Complete ---');
      // Wait for 1 minute to observe desktop behavior and message updates
  console.log('Waiting for 1 minute to observe desktop behavior...');
  await page.waitForTimeout(60000);
  console.log('1 minute wait completed');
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

  // Connection state should be displayed in header
  await expect(page.locator('[data-testid="connection-status"]')).toHaveText('Connected');

  // Always set agent status to Ready
  const statusSelect = page.locator('[data-testid="agent-status-select"]');
  const acceptInvite = page.locator('[data-testid="accept-chat-invite"]');

  // Helper to set status and check invite visibility
  async function setStatusAndCheck(status, shouldBeVisible) {
    await statusSelect.selectOption(status);
    await expect(statusSelect).toHaveValue(status);
    if (shouldBeVisible) {
      await expect(acceptInvite).toBeVisible({ timeout: 5000 });
    } else {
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
  await setStatusAndCheck('Not Ready', false);
});
