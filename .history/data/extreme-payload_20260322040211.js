module.exports = {
  "interactionInformation": {
    "interactionId": "", // Empty string
    "channel": "A very long channel name that exceeds normal length and might cause issues in the system or database when processing this interaction channel information for display and storage purposes", // Very long string
    "authenticationStatus": "InvalidStatus", // Invalid status
    "customerAccountNumber": "99999", // Out of range (assuming valid is 10001-10050)
    "journeyName": "", // Empty
    "queueName": "Queue with special chars: !@#$%^&*()", // Special characters
    "agentDesktopStatus": "Disconnected", // Different status
    "startTime": "invalid-date-format" // Invalid ISO format
  },
  "chatTranscript": [
    {
      "sender": "", // Empty sender
      "timestamp": "99:99:99", // Invalid time
      "message": "" // Empty message
    },
    {
      "sender": "Customer",
      "timestamp": "00:00:00",
      "message": "A extremely long message that contains a lot of text and might be used to test the limits of the chat system in terms of message length, display, storage, and performance. This message is intentionally made very long to simulate edge cases where users might send verbose messages or even copy-paste large amounts of text into the chat interface, potentially causing issues with rendering, scrolling, or backend processing if not handled properly by the application." // Very long message
    },
    // Empty object to test missing properties
    {},
    {
      "sender": "Bot",
      "timestamp": "14:31:09",
      "message": "Normal message"
    }
  ]
};