# OrderSync

A basic real-time dashboard demonstrating how to push MongoDB changes to frontend clients using WebSockets.

## Overview

OrderSync uses an event-driven approach. Instead of the frontend polling the backend for updates, the backend listens to MongoDB's oplog via Change Streams and pushes data via Socket.IO.

## Features
- **Push Architecture**: Changes are pushed from DB -> Backend -> Frontend.
- **Change Streams**: Uses MongoDB native change streams (`collection.watch()`).
- **Live Feed**: Shows raw JSON payloads of DB changes.

## Tech Stack
- **Database**: MongoDB (Replica Set required)
- **Backend**: Node.js, Express, Mongoose
- **Transport**: Socket.IO
- **Frontend**: Vanilla HTML/JS

## Setup

### Prerequisites
- Node.js
- Docker

### 1. Database
Change streams require a replica set. A docker-compose file is provided.
```bash
docker compose up -d
```

### 2. Install
```bash
npm install
```

### 3. Environment
Ensure `.env` exists:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/ordersync?replicaSet=rs0
```

### 4. Run
```bash
node server.js
```
Open `http://localhost:3000` in multiple tabs to test the real-time sync.
