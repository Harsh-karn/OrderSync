require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Connect to MongoDB (Requires Replica Set for Change Streams!)
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => {
        console.error('Failed to connect to MongoDB', err);
        console.warn('\n!!! MAKE SURE YOU ARE CONNECTING TO A MONGODB REPLICA SET !!!');
        console.warn('Change streams do not work on standalone MongoDB instances.\n');
    });

// Define Order Schema
const orderSchema = new mongoose.Schema({
    customer_name: { type: String, required: true },
    product_name: { type: String, required: true },
    status: { type: String, enum: ['pending', 'shipped', 'delivered'], default: 'pending' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const Order = mongoose.model('Order', orderSchema);

// Setup MongoDB Change Stream
const db = mongoose.connection;
db.once('open', () => {
    console.log('Setting up MongoDB Change Stream on Orders collection...');
    
    const changeStream = Order.watch();
    
    changeStream.on('change', (change) => {
        console.log('Database changed:', change.operationType);
        
        let payload = {
            operation: change.operationType,
            timestamp: new Date().toISOString()
        };

        if (change.operationType === 'insert') {
            payload.document = change.fullDocument;
        } else if (change.operationType === 'update') {
            // Include full document if available (requires fullDocument: 'updateLookup' in watch() normally, 
            // but for simplicity we will just emit the update fields and document key)
            payload.documentId = change.documentKey._id;
            payload.updatedFields = change.updateDescription.updatedFields;
        } else if (change.operationType === 'delete') {
            payload.documentId = change.documentKey._id;
        }

        // Broadcast the change to all connected clients
        io.emit('database_change', payload);
    });

    changeStream.on('error', (err) => {
        console.error('Change stream error:', err);
    });
});

// REST API Endpoints for testing

app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find().sort({ created_at: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const order = new Order(req.body);
        await order.save();
        res.status(201).json(order);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.put('/api/orders/:id', async (req, res) => {
    try {
        const order = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(order);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/orders/:id', async (req, res) => {
    try {
        await Order.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Socket.IO Connection Handling
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
