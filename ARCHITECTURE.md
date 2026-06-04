# Architecture & Design Thinking

This document outlines the thought process, architectural decisions, and trade-offs considered when designing the OrderSync real-time notification system. The goal of this architecture is to provide a highly scalable, low-latency, and efficient mechanism for propagating database state changes to frontend clients.

---

## 1. The Problem Space: Why Not Polling?

The most naive approach to real-time updates is **Short Polling**—having the frontend client send an HTTP GET request to the backend every *N* seconds to check for new data.

**Why this was rejected:**
- **Inefficiency:** If 1,000 clients poll every 5 seconds, the server must handle 200 requests per second. If the database hasn't changed, 100% of these requests are wasted CPU cycles and bandwidth.
- **Latency:** Updates are never truly "real-time." There is always an artificial delay bounded by the polling interval.
- **Database Load:** Continuous polling places unnecessary read pressure on the database.

**The Solution:** An **Event-Driven Push Architecture** where the system sits completely idle until a state change occurs, at which point the change is actively pushed to interested clients.

---

## 2. Database Layer: MongoDB Change Streams

To implement a push architecture, the backend must know *exactly* when the database changes. 

**Alternative Approaches Considered:**
1. **Application-Level Broadcasting:** The easiest method is to emit a WebSocket event inside the REST API's POST/PUT handlers. 
   - *Flaw:* If another microservice, a CRON job, or a developer modifying data directly in the database (e.g., via MongoDB Compass) changes a record, the Node.js API never fires the event, and the UI becomes out of sync.

**Chosen Approach: Database-Level Tracking**
I utilized **MongoDB Change Streams**. Change Streams tap directly into MongoDB's native internal oplog (operations log). 
- **Benefits:** It guarantees that *every* change to the `orders` collection is captured, regardless of what application or user made the change. It provides a robust, single source of truth for data mutations.

---

## 3. Transport Layer: WebSockets vs. SSE

Once the Node.js backend receives the event from MongoDB, it must push it to the frontend.

**Alternative Approaches Considered:**
1. **Server-Sent Events (SSE):** Excellent for unidirectional (server-to-client) data flow.
   - *Trade-off:* SSE operates over standard HTTP, which is great, but browsers heavily limit the number of concurrent open HTTP connections per domain (usually 6).

**Chosen Approach: WebSockets (via Socket.IO)**
I selected **Socket.IO** (WebSockets) for the transport layer.
- **Benefits:** WebSockets provide a persistent, bidirectional TCP connection. A single Node.js server can handle tens of thousands of concurrent WebSocket connections with minimal overhead. Socket.IO specifically provides automatic reconnections, connection state recovery, and fallback to HTTP long-polling if corporate firewalls block WebSockets.

---

## 4. Frontend Reactivity

The frontend is built using Vanilla JavaScript to demonstrate a deep understanding of DOM manipulation without relying on framework magic (like React or Vue).

**Design Decisions:**
- **Optimistic UI vs. Truthful UI:** The UI does *not* optimistically add a row when the user submits the form. Instead, the form submission merely fires a standard REST API request and waits. The UI only updates when the WebSocket receives the `database_change` event. This proves the system is "Truthful"—if you see it on the screen, it is guaranteed to have been committed to the database.
- **Granular Updates:** Instead of re-fetching the entire `/api/orders` list upon every WebSocket event, the client parses the operation type (`insert`, `update`, `delete`) and surgically modifies only the affected rows in the DOM. This ensures O(1) rendering performance for updates.

---

## 5. Future Scalability & Trade-offs

While the current architecture is robust for a single-server deployment, a real-world enterprise system would need to scale horizontally.

**How this system scales:**
1. **Horizontal Backend Scaling:** If we scale the Node.js backend to 5 instances behind a Load Balancer, WebSockets require "sticky sessions" or a Pub/Sub adapter. We would introduce a **Redis Adapter** for Socket.IO. When an instance receives a MongoDB change event, it would publish it to Redis, allowing all 5 Node.js instances to broadcast the event to their uniquely connected clients.
2. **Missed Events:** WebSockets can drop. While Socket.IO reconnects automatically, events that occurred during the brief disconnection window might be missed. A production system would implement a `lastSyncTimestamp` mechanism on the client. Upon reconnecting, the client would request a delta of all changes that occurred since its connection dropped.

---

## Summary

By combining MongoDB's native oplog tracking with persistent WebSockets, OrderSync achieves a true, low-latency, event-driven architecture. It eliminates wasted CPU cycles, scales efficiently, and handles external database mutations flawlessly.
