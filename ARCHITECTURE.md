# Architecture Notes

This document covers the high-level design decisions for the OrderSync real-time notification system.

## 1. Problem Statement

A common approach for real-time updates is HTTP short-polling (e.g., checking for updates every 5 seconds). This is inefficient because it places unnecessary read load on the database and wastes bandwidth when data hasn't changed.

**Solution:** Use an event-driven architecture that pushes updates from the server to the client only when the database changes.

## 2. Database Tracking (MongoDB Change Streams)

To push updates, the backend must detect database changes.

- **App-level Emitting:** Firing WebSocket events in the API routes is brittle. If a background worker or direct DB modification occurs, the UI falls out of sync.
- **Change Streams:** Tapping into MongoDB's native oplog via `collection.watch()` ensures that all changes (inserts, updates, deletes) are captured regardless of the source.

## 3. Transport Layer (WebSockets)

- **WebSockets (Socket.IO):** Chosen over Server-Sent Events (SSE) primarily for persistent, bidirectional connections and lack of browser connection limits (SSE over HTTP/1.x is limited to ~6 connections).

## 4. Frontend Implementation

The frontend uses standard Vanilla JS.
- The UI waits for the WebSocket event before rendering new rows to ensure data was actually committed to the DB.
- Updates are granular; the UI modifies only the specific row that changed rather than reloading the entire dataset.

## 5. Scaling Considerations

For a multi-instance backend deployment, WebSockets require sticky sessions or a Pub/Sub layer. Introducing a Redis adapter for Socket.IO would allow instances to share MongoDB events and broadcast them to clients connected across different nodes.
