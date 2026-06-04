<div align="center">
  <div align="center">
    <img src="https://img.shields.io/badge/Status-Active-success?style=for-the-badge" alt="Status" />
    <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License" />
    <img src="https://img.shields.io/badge/Version-1.0.0-purple?style=for-the-badge" alt="Version" />
  </div>
  
  <br />
  <h1>⚡ OrderSync</h1>
  <p><strong>Real-Time Database Change Notification System</strong></p>
  <p><i>Zero polling. Instant updates. Premium UI.</i></p>
</div>

---

## 📖 Description

**OrderSync** is a modern, real-time dashboard that demonstrates how to efficiently propagate database changes directly to connected frontend clients without relying on resource-heavy HTTP polling. 

Using an event-driven architecture starting deep at the database level, OrderSync intercepts document inserts, updates, and deletes as they happen and pushes them instantly via WebSockets to a beautiful, glassmorphic user interface.

## ✨ Features
- **Zero-Polling Architecture**: Database pushes data to the backend, which pushes it to the frontend.
- **Sub-millisecond Latency**: Changes appear across all connected clients instantly.
- **Premium Glassmorphic UI**: Carefully crafted dark theme featuring translucent panels, glowing ambient orbs, micro-animations, and fluid typography.
- **Live Event Feed**: Watch raw JSON payload changes stream in real-time with an integrated syntax highlighter.
- **Robust Error Handling**: UI gracefully manages disconnects and backend API errors.

---

## 🛠 Tech Stack

| Layer | Technologies Used | Description |
| :--- | :--- | :--- |
| **Database** | `MongoDB` (Replica Set) | Native MongoDB Change Streams track database operations at the oplog level. |
| **Backend** | `Node.js`, `Express`, `Mongoose` | Listens to database events asynchronously and exposes a REST API for manual operations. |
| **Transport** | `Socket.IO` | Maintains persistent, bidirectional WebSocket connections to connected clients. |
| **Frontend** | `Vanilla HTML/CSS/JS` | Zero-framework frontend featuring a custom Glassmorphism design system. |

---

## 🔄 How It Works (The Workflow)

Traditional architectures force the frontend to ask the server "Did anything change?" every 5 seconds. OrderSync flips this paradigm:

1. **Database Event**: An order is created, updated, or deleted (either via the UI, API, or directly in MongoDB Compass).
2. **Change Stream Activation**: MongoDB instantly emits an event containing the `operationType` and the `fullDocument` to the connected Node.js application (`Order.watch()`).
3. **Socket Broadcast**: The backend formats the payload and emits a `database_change` event via `Socket.IO` to all connected clients.
4. **UI Reactivity**: The Vanilla JS frontend intercepts the socket event, updates the virtual `orders` array, injects the new JSON into the Event Feed, and highlights the updated row.

---

## 🚀 Getting Started

### Prerequisites
1. **Node.js** (v18+)
2. **Docker Desktop** (For running the MongoDB Replica Set easily)

> [!WARNING]  
> **MongoDB Change Streams require a Replica Set.** They will not work on standalone `mongod` instances. We have provided a `docker-compose` setup to automatically provision a 1-node replica set for local development.

### 1. Start the Database
Spin up the local MongoDB Replica Set (`rs0`) using Docker:
```bash
docker compose up -d
```
*(Note: It takes about 5 seconds for the setup script to initialize the replica set.)*

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Ensure your `.env` file looks like this:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/ordersync?replicaSet=rs0
```

### 4. Run the Application
Start the Node.js backend:
```bash
node server.js
```

### 5. Experience the Magic
1. Open your browser and navigate to `http://localhost:3000`.
2. Open a **second tab** or a completely different browser window and navigate to the same URL.
3. In Tab A, click **"+ New Order"** and create an order.
4. Watch Tab B! You will instantly see the new order appear in the table and the Real-Time Event Feed, **without any manual refresh**.

---

<div align="center">
  <p>Built with ❤️ using MongoDB & WebSockets</p>
</div>
