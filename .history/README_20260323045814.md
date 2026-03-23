# Desktop Automation Testing Take-Home

This project contains Playwright automation tests for validating a mock agent desktop web application.

## Prerequisites

- Node.js installed
- The mock desktop application running on `http://localhost:3000`

## Installation

```bash
npm install
```

## Running the Tests

To run the tests in headless mode:

```bash
npm test
```

To run with browser visible:

```bash
npm run test:headed
```

To run with Playwright UI mode:

```bash
npm run test:ui
```

To run specific test:

npm run test:headed -- --grep "Desktop Automation Test"

npx playwright test tests/example.spec.js -g "API behavior and performance validation"

npx playwright test tests/example.spec.js --grep "Agent status transitions and accept-chat-invite visibility" --headed



## Test Coverage

The automation covers:

- Creating a test run via API
- Opening the desktop with the generated runId
- Handling agent status and accepting chat invites
- Validating interaction information and customer profile data
- Verifying chat transcript content
- Simulating live chat messages
- Testing for message count badge defects

## Bugs Detected

After running the automation, the following bugs were identified:

1. **Message Count Badge Stops at 35(Provided)**
   - **Steps to Reproduce**: Send more than 35 messages in the chat (initial 3 + 1 agent + 31+ test messages)
   - **Expected Result**: Badge should show the total number of messages (e.g., 44 after sending 40 additional messages)
   - **Actual Result**: Badge stops incrementing at 35, even though messages continue to appear in the chat window
   - **Impact**: Agents may not be aware of new messages beyond the 35th

2. **Chat Accept Button Visible After Status Change**
   - **Steps to Reproduce**: Change agent status from Offline to Not Ready.
   - **Expected Result**: The chat accept button should remain hidden when not Ready.
   - **Actual Result**: The chat accept button becomes visible.
   - **Impact**: Agents may accept chats when not supposed to, violating workflow rules.

3. **Chat Disconnects Unexpectedly After 3 Minutes Idle**
   - **Steps to Reproduce**: Remain idle in the chat for 3 minutes.
   - **Expected Result**: Chat session should remain active unless explicitly ended.
   - **Actual Result**: Chat disconnects automatically after 3 minutes of inactivity.
   - **Impact**: Agents and customers may lose ongoing conversations unexpectedly.

4. **Chat Message Timestamps in Different Timezones**
   - **Observation**: The timestamps of chat messages appear in different timezones.
   - **Expected Result**: All chat message timestamps should be consistent and use the same timezone (e.g., UTC or local time).
   - **Actual Result**: Some messages display timestamps in a different timezone than others.
   - **Impact**: This may cause confusion for agents and customers when reviewing chat history.
   - **Note**: Unsure if this is intended or a bug, but it affects clarity.

5. **Very Long Field Inputs Break UI**
   - **Observation**: Fields such as `journeyName` and `queueName` can be set to very long strings in the payload JSON.
   - **Expected Result**: The UI should gracefully handle long field values (e.g., truncate, wrap, or scroll).
   - **Actual Result**: Very long values can break or overflow the UI layout, impacting usability.
   - **Impact**: Poor user experience and possible layout issues for agents and customers.

6. **Website Functions When agentDesktopStatus is Disconnected**
   - **Observation**: The website continues to function even when `agentDesktopStatus` is set to `Disconnected` in the payload.
   - **Expected Result**: The UI should restrict or block actions when the agent is disconnected.
   - **Actual Result**: All features remain accessible, which may not be intended.
   - **Impact**: Agents may perform actions when they should not be able to, violating workflow or business rules.

## Report Summary

The automation suite thoroughly validates the mock agent desktop web application, covering:
- API integration and payload validation (including edge cases and schema compliance)
- UI navigation and agent status workflows
- Customer profile and transaction data rendering
- Chat transcript accuracy and live message simulation
- Robust error handling and edge case detection
- Idle simulation and session timeout behavior

Multiple bugs and UX issues were detected, including:
- Message count badge stops incrementing after 35
- Chat accept button visible after status change from Offline to Not Ready
- Chat disconnects unexpectedly after 3 minutes idle
- Chat message timestamps appear in different timezones
- Very long field inputs (e.g., journeyName, queueName) break UI layout
- Website remains functional when agentDesktopStatus is Disconnected

The tests assert both functional correctness and user experience, providing actionable feedback for improving reliability, workflow enforcement, and UI robustness. All core features and edge cases were exercised, and the results are documented above for review and remediation.