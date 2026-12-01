# LocalWatch — Debugging & Code Quality Guide

## 1. Purpose

This document defines how an AI coding agent should debug and fix the LocalWatch project.

The agent's responsibility is to:

* Inspect the codebase.
* Identify bugs and implementation issues.
* Trace errors through the frontend and backend.
* Fix code-level problems.
* Review integration points.
* Check configuration.
* Review security issues.
* Review synchronization logic.
* Ensure the implementation follows the PRD.

### Important Rule

**The coding agent MUST NOT test or run the application.**

The developer will manually test the application after the agent completes the debugging work.

The agent must not:

* Start the backend server.
* Start the frontend development server.
* Open the application in a browser.
* Perform manual UI testing.
* Simulate users.
* Test WebSocket connections.
* Test media streaming.
* Run automated tests.
* Run build commands solely for verification.
* Claim that the application works based on execution.

The agent may perform **static code analysis and code inspection only**.

---

# 2. Project Context

LocalWatch is a locally hosted watch-party application.

Multiple users connected to the same Wi-Fi network can:

* Create a room.
* Join a room.
* Share a room link.
* Stream media from the host computer.
* Watch synchronized media.
* Chat in real time.
* See other participants.
* Use nickname-based profiles.
* Optionally use profile pictures.

The application is designed primarily for:

```text
Host Computer
      ↓
Local Wi-Fi
      ↓
Friends' Devices
```

The application does not require cloud media storage.

---

# 3. Expected Technology Stack

## Frontend

* React.js
* Vite
* JavaScript or TypeScript
* HTML5 Video API
* CSS
* WebSocket/STOMP client

## Backend

* Java
* Spring Boot
* Spring Web
* Spring WebSocket
* STOMP
* REST APIs
* Maven

## Storage

* Browser LocalStorage
* In-memory room state

---

# 4. Debugging Principles

The agent should follow these principles:

### 4.1 Fix Root Causes

Do not hide problems with temporary workarounds.

Bad:

```text
Disable error handling
Ignore failed WebSocket messages
Suppress exceptions
```

Good:

```text
Identify why the failure occurs
Fix the underlying implementation
Add appropriate error handling
```

---

### 4.2 Preserve Existing Functionality

Do not unnecessarily rewrite working parts of the project.

Before modifying a component:

1. Understand its responsibility.
2. Identify its dependencies.
3. Trace how it is used.
4. Make the smallest appropriate change.

---

### 4.3 Follow Existing Architecture

Do not introduce a completely different architecture unless the current architecture makes the required feature impossible or unsafe.

Prefer:

```text
Controller
    ↓
Service
    ↓
Repository / State
```

for backend business logic.

For frontend:

```text
Page
 ↓
Component
 ↓
Hook / Service
 ↓
API / WebSocket
```

---

# 5. Debugging Workflow

The agent should follow this sequence.

```text
1. Inspect project structure
        ↓
2. Inspect configuration
        ↓
3. Inspect backend
        ↓
4. Inspect frontend
        ↓
5. Trace REST communication
        ↓
6. Trace WebSocket communication
        ↓
7. Trace media streaming
        ↓
8. Review synchronization logic
        ↓
9. Review room management
        ↓
10. Review security
        ↓
11. Review error handling
        ↓
12. Fix identified issues
        ↓
13. Perform static code review
        ↓
14. Provide manual testing checklist
```

The agent must stop before actual execution/testing.

---

# 6. Project Structure Inspection

First inspect:

```text
Frontend
Backend
Configuration
Environment files
Maven configuration
Package configuration
WebSocket configuration
Media handling
Room management
```

Look for:

* Duplicate code.
* Unused files.
* Incorrect imports.
* Incorrect package names.
* Circular dependencies.
* Incorrect paths.
* Missing configuration.
* Hard-coded values.
* Incorrect API URLs.
* Incorrect WebSocket URLs.

---

# 7. Backend Debugging

## 7.1 Controller Review

Inspect all REST controllers.

Check:

* HTTP methods.
* Endpoint paths.
* Request parameters.
* Request bodies.
* Response types.
* HTTP status codes.
* Exception handling.
* Validation.

Example:

```java
@PostMapping("/api/rooms")
```

should correctly correspond to the frontend request.

---

# 8. Room Management Debugging

Inspect:

```text
Create Room
Join Room
Leave Room
Room Lookup
Room Cleanup
Participant Management
Host Management
```

Check that:

* Room IDs are unique.
* Invalid room IDs are rejected.
* Users are correctly added.
* Users are correctly removed.
* Host is correctly identified.
* Users cannot accidentally enter another room.
* Empty rooms are cleaned up where appropriate.
* Maximum room capacity is enforced if implemented.

---

# 9. Room Isolation

This is a critical security and functionality requirement.

Verify statically that events are broadcast only to the correct room.

Correct conceptual flow:

```text
Room A
   ↓
Room A subscribers only

Room B
   ↓
Room B subscribers only
```

The following must never happen:

```text
Room A event
      ↓
All connected users
```

---

# 10. WebSocket Debugging

Inspect:

* WebSocket configuration.
* STOMP endpoint.
* Message broker configuration.
* Subscription destinations.
* Publish destinations.
* Room-specific destinations.
* Connection handling.
* Disconnect handling.
* Reconnection handling.
* Message DTOs.

Check that frontend and backend use matching destinations.

Example:

```text
Frontend:
 /topic/rooms/{roomId}

Backend:
 /topic/rooms/{roomId}
```

A mismatch should be treated as a bug.

---

# 11. WebSocket Event Review

Review all expected events:

```text
USER_JOINED
USER_LEFT

PLAY
PAUSE
SEEK

MEDIA_CHANGED

CHAT_MESSAGE

ROOM_STATE

HOST_CHANGED
ROOM_CLOSED
```

Check that:

* Event names are consistent.
* Payload structures match.
* Required fields are present.
* Room ID is included where required.
* User ID is included where required.
* Timestamps are handled consistently.
* Invalid events are rejected or safely ignored.

---

# 12. Playback Synchronization Debugging

Playback synchronization is a critical component.

Inspect:

```text
Play
Pause
Seek
Current Position
Timestamp
Room State
New User Synchronization
```

The server should maintain an authoritative playback state.

Conceptually:

```text
Room State

media
playing
position
lastUpdated
```

---

# 13. Play Event

When the host starts playback:

```text
Host
 ↓
PLAY event
 ↓
Backend
 ↓
Room broadcast
 ↓
Participants
```

Check statically that:

* The event contains the required position.
* The event contains timing information when required.
* The event is broadcast only to the correct room.
* Clients correctly interpret the event.
* The host does not accidentally receive duplicated events if the architecture does not require it.

---

# 14. Pause Event

Check that pause events contain the correct playback position.

Conceptually:

```json
{
  "type": "PAUSE",
  "position": 125.4
}
```

Ensure clients do not calculate a completely unrelated position after receiving the pause event.

---

# 15. Seek Event

Check:

```text
SEEK
 ↓
position
 ↓
broadcast
 ↓
client video.currentTime
```

Ensure:

* Position is numeric.
* Position is not negative.
* Invalid positions are handled.
* Events are associated with the correct room.

---

# 16. New Participant Synchronization

A new participant must receive the current room state.

Expected flow:

```text
User joins
    ↓
Server gets current room state
    ↓
Server sends state
    ↓
Client sets media position
    ↓
Client applies playing/paused state
```

Check for race conditions between:

```text
Media loading
Room state reception
Video metadata availability
Playback start
```

The implementation should avoid attempting to set video state before the media element is ready when that would cause incorrect behavior.

---

# 17. Media Streaming Debugging

Media streaming is separate from WebSocket synchronization.

The architecture should be:

```text
HTTP
 ↓
Media Streaming

WebSocket
 ↓
Playback Synchronization
```

Do not attempt to send video bytes through WebSocket.

---

# 18. HTTP Range Request Review

The media endpoint should support partial content.

Check for handling of:

```text
Range
Content-Range
Accept-Ranges
Content-Length
Content-Type
```

The implementation should correctly handle:

```text
bytes=start-end
bytes=start-
```

where appropriate.

The server should return:

```text
206 Partial Content
```

for valid range requests.

---

# 19. Media Memory Usage

Check that the backend does not unnecessarily do:

```java
byte[] entireMovie = Files.readAllBytes(...)
```

for large media files.

Avoid loading an entire movie into memory.

Prefer streaming/file-based resource handling.

---

# 20. Media Path Security

This is a critical security area.

Inspect media file path handling.

The application must prevent:

```text
../
../../
absolute filesystem paths
```

from being used to access arbitrary files.

A user should never be able to manipulate a media URL to access:

```text
C:\Users\...
/etc/...
application.properties
```

or other unrelated files.

---

# 21. Media Authorization

Check that media requests are associated with a valid room.

Conceptually:

```text
Media Request
     ↓
Validate Room
     ↓
Validate User/Session
     ↓
Validate Media
     ↓
Stream Media
```

Do not expose a global unrestricted filesystem endpoint.

---

# 22. Frontend API Debugging

Inspect all API calls.

Check:

* Correct HTTP method.
* Correct endpoint.
* Correct request body.
* Correct headers.
* Correct response handling.
* Error handling.
* Loading states.
* API base URL.

Look for hard-coded:

```text
localhost
127.0.0.1
```

where a LAN-accessible URL is required.

---

# 23. LAN Networking Requirement

The application must work when the host and participants are connected to the same Wi-Fi.

The backend should not bind only to:

```text
127.0.0.1
```

or:

```text
localhost
```

when LAN access is required.

The server should be configured to listen on a network-accessible interface.

Conceptually:

```text
0.0.0.0
```

The generated room URL should use the host's LAN IP.

Example:

```text
http://192.168.1.10:8080/room/ABX72K
```

---

# 24. LAN URL Debugging

Check the logic that generates the shareable room URL.

It should not generate:

```text
http://localhost:8080/room/ABX72K
```

for sharing with another device.

It should generate something based on the host's local IP:

```text
http://192.168.x.x:8080/room/ABX72K
```

The port must match the server configuration.

---

# 25. WebSocket LAN URL

Check that WebSocket connection URLs also work through the LAN address.

For example:

```text
ws://192.168.1.10:8080/...
```

or the appropriate STOMP/WebSocket endpoint configuration.

Avoid accidentally forcing the participant's browser to connect to:

```text
ws://localhost:8080/...
```

because `localhost` on the participant's device refers to the participant's own device.

---

# 26. Profile Debugging

Check:

```text
Nickname
Profile Picture
Local Storage
User ID
Room Identity
```

Requirements:

* Nickname cannot be empty.
* Nickname should be sanitized.
* Profile picture should be optional.
* Profile image size should be limited.
* Supported image types should be validated.
* User identity should remain consistent during the session.

---

# 27. Chat Debugging

Inspect:

```text
Message Input
WebSocket Send
Server Broadcast
Room Subscription
Message Rendering
```

Check:

* Empty messages are rejected.
* Message length is limited.
* Correct room is used.
* Correct sender is associated.
* Messages are sanitized.
* HTML/script injection is prevented.

Never render raw user chat content as trusted HTML.

---

# 28. Participant Presence

Inspect:

```text
USER_JOINED
USER_LEFT
DISCONNECT
RECONNECT
```

Check that stale users are removed.

Avoid situations where:

```text
Actual users: 3
Displayed users: 7
```

because disconnected sessions remain in memory.

---

# 29. Host Management

The host should be clearly identified by a server-controlled user/room relationship.

Do not trust a client-provided value such as:

```json
{
  "isHost": true
}
```

for authorization.

The server should determine whether the user is the host.

---

# 30. Host Authorization

Only the host should be allowed to perform host-only operations.

Examples:

```text
Change media
Play
Pause
Seek
End room
```

Do not rely solely on frontend UI hiding buttons.

Authorization should exist on the backend/event-processing layer where appropriate.

---

# 31. Error Handling

Inspect both frontend and backend error handling.

Backend should avoid exposing unnecessary internal information.

Bad:

```text
java.lang.NullPointerException
C:\Users\...
database credentials...
```

Prefer a safe error response.

Example:

```json
{
  "message": "Unable to process the request."
}
```

Frontend should provide useful user-facing error messages.

---

# 32. Null Handling

Search for possible null values involving:

```text
room
user
host
media
playbackState
chatMessage
WebSocket session
```

Do not assume these objects always exist.

---

# 33. Concurrency Review

Rooms may contain multiple users simultaneously.

Inspect shared state for potential race conditions.

Potentially affected operations:

```text
Create Room
Join Room
Leave Room
Update Playback
Change Media
Close Room
```

Ensure shared collections/state are handled safely where concurrent access is possible.

---

# 34. Room Cleanup

Check whether inactive rooms are removed.

Potential situations:

```text
Host closes room
Host disconnects
All participants leave
Server receives stale session
```

The implementation should not keep abandoned rooms forever.

---

# 35. Configuration Review

Inspect:

```text
application.properties
application.yml
.env
vite configuration
package.json
pom.xml
```

Look for:

* Incorrect ports.
* Incorrect API URLs.
* Incorrect WebSocket URLs.
* CORS configuration.
* Server binding configuration.
* Maximum room size.
* Media configuration.
* Development-only values.

---

# 36. CORS Review

If frontend and backend use different origins/ports, inspect CORS configuration.

Ensure that CORS is configured intentionally.

Avoid blindly using:

```text
allowedOrigins("*")
```

together with credentials if the architecture does not support it safely.

---

# 37. Frontend State Management

Inspect room-related state.

Look for:

* Duplicate state sources.
* Stale room state.
* Incorrect state updates.
* Race conditions.
* Unnecessary re-renders.
* WebSocket listeners that are never removed.

Particularly inspect React effects.

Potential problem:

```javascript
useEffect(() => {
    socket.subscribe(...);
}, []);
```

without proper cleanup.

---

# 38. WebSocket Subscription Cleanup

When a user leaves a room or component unmounts:

```text
unsubscribe
disconnect where appropriate
remove event listeners
clear room state
```

Avoid duplicate subscriptions after navigation or reconnection.

---

# 39. Video Event Loop Prevention

Check for feedback loops.

Bad architecture:

```text
Host PLAY
 ↓
Client receives PLAY
 ↓
Client fires PLAY event
 ↓
Server broadcasts PLAY
 ↓
Client receives PLAY again
 ↓
...
```

Remote playback events should not unintentionally trigger another outbound synchronization event.

---

# 40. Playback Drift

Inspect whether the synchronization logic can gradually drift.

Consider:

```text
Network latency
Browser scheduling
Video buffering
Different playback rates
```

The implementation should have a reasonable mechanism for correcting significant position differences.

Do not continuously force `currentTime` every few milliseconds unless there is a clear reason.

---

# 41. Reconnection Logic

If WebSocket connection drops:

```text
Connection Lost
      ↓
Reconnect
      ↓
Rejoin/restore session
      ↓
Receive latest room state
      ↓
Synchronize playback
```

Inspect the implementation for:

* Duplicate connections.
* Duplicate subscriptions.
* Lost user identity.
* Lost room identity.
* Incorrect playback state after reconnection.

---

# 42. Input Validation

Validate user input on both client and server.

Validate:

```text
Nickname
Room ID
Chat message
Media identifier
File name/path
Profile image
Playback position
```

Never rely only on frontend validation.

---

# 43. XSS Protection

User-controlled values include:

```text
Nickname
Chat message
Room information
File names
```

These values must not be inserted into the DOM as unsafe HTML.

Pay particular attention to:

```javascript
dangerouslySetInnerHTML
```

Avoid it unless there is a strong reason and proper sanitization.

---

# 44. Path Traversal Protection

Search the codebase for:

```text
Paths.get(...)
File(...)
Resource(...)
```

and inspect any code where a request parameter becomes a filesystem path.

Ensure user-controlled paths cannot escape the intended media directory.

---

# 45. Resource Cleanup

Check cleanup for:

```text
InputStream
OutputStream
WebSocket sessions
Subscriptions
Timers
Intervals
Event listeners
```

Use appropriate resource-management patterns.

---

# 46. Memory Leak Review

Look for:

* Rooms never removed.
* Users never removed.
* WebSocket sessions retained forever.
* Timers never cleared.
* React subscriptions never cleaned.
* Large media buffers retained.
* Chat history growing without limits.

---

# 47. Logging

Logs should help diagnose problems without exposing sensitive information.

Useful:

```text
Room created: ABX72K
User joined room: ABX72K
Playback event: PLAY
User disconnected
```

Avoid logging:

```text
Entire media contents
Sensitive filesystem information
Private user data
Credentials
Tokens
```

---

# 48. Dependency Review

Inspect:

```text
pom.xml
package.json
```

Look for:

* Duplicate dependencies.
* Unused dependencies.
* Obsolete configuration.
* Version mismatches.
* Conflicting WebSocket libraries.
* Conflicting React packages.

Do not upgrade dependencies unnecessarily during debugging unless the current version is clearly responsible for a problem.

---

# 49. Code Quality

Check for:

* Dead code.
* Unused imports.
* Duplicate methods.
* Huge components.
* Huge service classes.
* Magic numbers.
* Hard-coded URLs.
* Hard-coded ports.
* Hard-coded room IDs.
* Poor naming.
* Missing error handling.

Prefer clear and maintainable code.

---

# 50. Do Not Overengineer

This is a local-network MVP.

Do not introduce unnecessary:

* Microservices.
* Redis.
* Kafka.
* Kubernetes.
* Cloud storage.
* Authentication providers.
* External streaming infrastructure.

unless explicitly required.

A simple architecture is preferred:

```text
React
  ↓
Spring Boot
  ├── REST API
  ├── WebSocket
  ├── Room State
  └── Media Streaming
```

---

# 51. Common Bugs to Look For

## Bug 1 — Friends cannot open link

Possible causes:

```text
Backend bound to localhost
Wrong LAN IP
Wrong port
Firewall
Frontend uses localhost API
Frontend uses localhost WebSocket
```

---

## Bug 2 — Chat works for wrong room

Possible causes:

```text
Global WebSocket subscription
Incorrect room destination
Missing room ID
Incorrect server broadcast
```

---

## Bug 3 — Video works on host but not friends

Possible causes:

```text
Media URL uses localhost
Media endpoint only accepts local requests
Incorrect LAN binding
CORS/network configuration
Media authorization problem
Incorrect file path
Range request handling
```

---

## Bug 4 — Playback does not synchronize

Possible causes:

```text
WebSocket not connected
Wrong STOMP destination
Incorrect event type
Incorrect payload
Event listener not registered
Video not ready
Timestamp/position calculation error
Event feedback loop
```

---

## Bug 5 — New user starts at wrong position

Possible causes:

```text
Room state not sent
Incorrect current position
Missing lastUpdated timestamp
Media metadata not loaded
State received before video initialization
```

---

## Bug 6 — Duplicate chat messages

Possible causes:

```text
Duplicate STOMP subscriptions
Message sent twice
React effect executed multiple times
Reconnect creates another subscription
```

---

## Bug 7 — Host controls do not work

Possible causes:

```text
Host identity mismatch
Client does not recognize host
Backend rejects event
Incorrect WebSocket destination
Playback event payload mismatch
```

---

# 52. Static Verification Checklist

Before finishing the debugging task, the agent should inspect:

```text
[ ] Backend package structure
[ ] Frontend structure
[ ] REST endpoints
[ ] WebSocket endpoints
[ ] STOMP destinations
[ ] Room management
[ ] Participant management
[ ] Host authorization
[ ] Media endpoint
[ ] HTTP Range handling
[ ] Media path security
[ ] LAN URL generation
[ ] LAN WebSocket URL
[ ] CORS
[ ] Profile handling
[ ] Chat handling
[ ] Playback synchronization
[ ] Reconnection logic
[ ] Cleanup logic
[ ] Error handling
[ ] Input validation
[ ] XSS protection
[ ] Path traversal protection
[ ] Memory usage
[ ] Configuration
[ ] Dependency consistency
```

---

# 53. Required Agent Output

After static debugging, the agent should provide a concise report containing:

## Issues Found

```text
1. [Issue]
   Location:
   Severity:
   Cause:
```

## Changes Made

```text
1. [Fix]
   File:
   What changed:
```

## Potential Remaining Issues

Mention anything that could not be verified without running the application.

Example:

```text
WebSocket synchronization was reviewed statically but
was not executed because runtime testing is explicitly
handled by the developer.
```

## Manual Testing Checklist

The agent should provide steps for the developer to test manually.

Example:

```text
[ ] Start backend
[ ] Start frontend
[ ] Open app on host
[ ] Create profile
[ ] Create room
[ ] Copy LAN link
[ ] Connect phone to same Wi-Fi
[ ] Open LAN link on phone
[ ] Join room
[ ] Select media
[ ] Test playback
[ ] Test pause
[ ] Test seek
[ ] Test chat
[ ] Test multiple participants
[ ] Test leaving/rejoining
[ ] Test host disconnect
```

The agent must **not perform these tests itself**.

---

# 54. Strict No-Testing Rule

This rule has the highest priority within this debugging document.

The coding agent must **not execute the application**.

Do not:

```text
npm run dev
npm start
mvn spring-boot:run
java -jar ...
npm test
mvn test
npm run build
```

Do not open:

```text
localhost
127.0.0.1
LAN application URL
```

Do not use browser automation to test the application.

Do not claim:

```text
"Tested successfully"
"Application works"
"WebSocket works"
"Media streaming works"
```

unless the developer explicitly performs and reports those tests.

The agent may only conclude:

```text
"Code was statically inspected."
"Potential issue was identified."
"Implementation was corrected."
```

---

# 55. Final Debugging Philosophy

LocalWatch has four critical technical areas:

```text
             LocalWatch
                 │
     ┌───────────┼───────────┐
     │           │           │
     ▼           ▼           ▼
  Streaming   WebSocket    Rooms
     │           │           │
     └───────────┼───────────┘
                 │
                 ▼
             LAN Network
```

The agent should prioritize these areas in this order:

1. **LAN connectivity**
2. **Media streaming**
3. **Playback synchronization**
4. **Room isolation**
5. **Real-time chat**
6. **User presence**
7. **Security**
8. **Error handling**
9. **Code quality**

The goal is not to rewrite the project.

The goal is to **identify actual problems, fix their root causes, preserve the intended architecture, and leave runtime testing to the developer.**
