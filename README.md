# OrderSync | Real-Time Database Change Notification System

OrderSync is a real-time order dashboard that demonstrates how to efficiently propagate database changes to connected clients without relying on constant polling. It uses an event-driven architecture directly from the database level all the way to the frontend.

## Architecture & Design Thinking

### The Problem with Polling
Traditional architectures often rely on the frontend polling the backend API (e.g., every 5 seconds) to check for updates, or the backend polling the database. This approach has several flaws:
1. **Inefficiency:** It wastes server resources and network bandwidth, especially when no data has changed.
2. **Latency:** Updates are never truly real-time; there's always a delay based on the polling interval.

### The Solution: MongoDB Change Streams
To solve this, OrderSync uses **MongoDB Change Streams**. 
1. **Database Layer:** MongoDB Change Streams allow applications to subscribe to real-time data changes for a single collection, database, or entire deployment. Whenever a document is inserted, updated, or deleted, MongoDB instantly emits an event.
2. **Backend Layer (Node.js):** The backend uses Mongoose to open a stream on the `orders` collection (`Order.watch()`). It listens for these events asynchronously. When an event occurs, it parses the change payload.
3. **Transport Layer (WebSockets):** The backend uses `Socket.IO` to maintain persistent, bidirectional WebSocket connections with all connected clients.
4. **Client Layer:** The frontend listens for the `database_change` event via WebSockets and updates the DOM dynamically without requiring a page refresh.

**Benefits of this architecture:**
* **Zero Polling:** The database *pushes* data to the backend, which *pushes* it to the frontend.
* **Instantaneous Updates:** Changes are propagated with millisecond latency.
* **Highly Scalable:** WebSockets are lightweight, and Change Streams are built on MongoDB's native oplog, making the system highly efficient.

## Tech Stack
* **Database:** MongoDB (requires Replica Set)
* **Backend:** Node.js, Express, Mongoose
* **WebSockets:** Socket.IO
* **Frontend:** Vanilla HTML, CSS, JavaScript (no framework overhead for simplicity)

---

## Getting Started

### Prerequisites
1. **Node.js** (v14+)
2. **MongoDB** running as a **Replica Set**. 
   > **Note:** Change streams *only* work on MongoDB Replica Sets, not standalone instances. If you do not have Docker installed to run the provided setup, the easiest alternative is to create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas), which provides a replica set by default.

### 1. Setup the Database (Using Docker)
If you have Docker installed, you can spin up a local replica set easily using the included compose file:

```bash
docker compose up -d
```
This will start MongoDB and automatically configure a single-node replica set named `rs0`.

### 2. Configure the Backend
Install the Node.js dependencies:

```bash
npm install
```

Configure your environment variables. Ensure the `.env` file exists in the root directory:

```env
PORT=3000
# If using the Docker setup:
MONGODB_URI=mongodb://localhost:27017/ordersync?replicaSet=rs0

# If using MongoDB Atlas, replace with your connection string:
# MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/ordersync
```

### 3. Run the Application

Start the Node.js server:

```bash
node server.js
```

The server will start on `http://localhost:3000`.

---

## How to Test the Real-Time Functionality

1. Open a browser and navigate to `http://localhost:3000`.
2. Open a **second tab** or a completely different browser window and navigate to the same URL.
3. In Tab A, click **"+ New Order"** and create an order.
4. Watch Tab B. You will instantly see the new order appear in the table, and a new event log will appear in the Real-Time Event Feed, **without any manual refresh**.
5. To further prove it's connected to the *database* (and not just intercepting the API request): 
   * Open MongoDB Compass (or the MongoDB Shell).
   * Connect to your database and find the `orders` collection.
   * Manually update a document's `status` directly in the database.
   * Watch your browser tabs instantly react to the underlying database change!
