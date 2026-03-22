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

1. **Message Count Badge Stops at 35**
   - **Steps to Reproduce**: Send more than 35 messages in the chat (initial 3 + 1 agent + 31+ test messages)
   - **Expected Result**: Badge should show the total number of messages (e.g., 44 after sending 40 additional messages)
   - **Actual Result**: Badge stops incrementing at 35, even though messages continue to appear in the chat window
   - **Impact**: Agents may not be aware of new messages beyond the 35th

## Report Summary

The automation successfully creates deterministic test runs, navigates the desktop UI, validates submitted data against rendered content, and simulates agent interactions. The test includes assertions that detect the message count badge bug by verifying the badge value after sending multiple messages. This allows for re-running the tests to confirm bug fixes (e.g., against `/desktopv2` endpoint).

All core features were tested: API integration, UI navigation, data validation, and chat functionality. One defect was reliably detected and reported.