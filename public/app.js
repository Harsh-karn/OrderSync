const socket = io();
let orders = [];

// DOM Elements
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const ordersBody = document.getElementById('ordersBody');
const eventFeed = document.getElementById('eventFeed');
const orderModal = document.getElementById('orderModal');
const orderForm = document.getElementById('orderForm');

// Initialize
async function init() {
    await fetchOrders();
    renderOrders();
}

// Socket.IO Events
socket.on('connect', () => {
    statusDot.classList.add('connected');
    statusText.textContent = 'Connected (Real-time Active)';
});

socket.on('disconnect', () => {
    statusDot.classList.remove('connected');
    statusText.textContent = 'Disconnected';
});

// The core real-time listener!
socket.on('database_change', (payload) => {
    logEvent(payload);
    handleRealtimeUpdate(payload);
});

// REST API Calls
async function fetchOrders() {
    try {
        const res = await fetch('/api/orders');
        if (!res.ok) {
            console.error('API Error:', await res.text());
            orders = [];
            return;
        }
        orders = await res.json();
        if (!Array.isArray(orders)) {
            console.error('API returned non-array:', orders);
            orders = [];
        }
    } catch (err) {
        console.error('Failed to fetch orders:', err);
        orders = [];
    }
}

async function createOrder(data) {
    await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    // We don't manually add to 'orders' array here!
    // The Socket.IO database_change event will do it to prove it works.
}

async function updateOrderStatus(id, newStatus) {
    await fetch(`/api/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
    });
}

async function deleteOrder(id) {
    await fetch(`/api/orders/${id}`, {
        method: 'DELETE'
    });
}

// UI Logic
function handleRealtimeUpdate(payload) {
    if (payload.operation === 'insert') {
        orders.unshift(payload.document);
        renderOrders();
        highlightRow(payload.document._id);
    } 
    else if (payload.operation === 'update') {
        const index = orders.findIndex(o => o._id === payload.documentId);
        if (index !== -1) {
            orders[index] = { ...orders[index], ...payload.updatedFields };
            renderOrders();
            highlightRow(payload.documentId);
        }
    } 
    else if (payload.operation === 'delete') {
        orders = orders.filter(o => o._id !== payload.documentId);
        renderOrders();
    }
}

function renderOrders() {
    ordersBody.innerHTML = '';
    
    if (orders.length === 0) {
        ordersBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted)">No orders found</td></tr>';
        return;
    }

    orders.forEach(order => {
        const tr = document.createElement('tr');
        tr.id = `row-${order._id}`;
        
        tr.innerHTML = `
            <td style="font-family: monospace; font-size: 0.8rem">${order._id.substring(0,8)}...</td>
            <td style="font-weight: 600">${order.customer_name}</td>
            <td>${order.product_name}</td>
            <td>
                <select class="status-select status-${order.status}" onchange="updateOrderStatus('${order._id}', this.value)">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                </select>
            </td>
            <td>
                <button class="btn-action btn-delete" onclick="deleteOrder('${order._id}')">Delete</button>
            </td>
        `;
        ordersBody.appendChild(tr);
    });
}

function highlightRow(id) {
    const row = document.getElementById(`row-${id}`);
    if (row) {
        row.classList.remove('row-update');
        void row.offsetWidth; // trigger reflow
        row.classList.add('row-update');
    }
}

function logEvent(payload) {
    const div = document.createElement('div');
    div.className = `feed-item ${payload.operation}`;
    
    const time = new Date(payload.timestamp).toLocaleTimeString();
    
    div.innerHTML = `
        <div class="feed-time">${time}</div>
        <div class="feed-op ${payload.operation}">${payload.operation}</div>
        <div class="feed-data">
            <pre>${JSON.stringify(payload.document || payload.updatedFields || { _id: payload.documentId }, null, 2)}</pre>
        </div>
    `;
    
    eventFeed.insertBefore(div, eventFeed.firstChild);
    
    // Keep max 50 items
    if (eventFeed.children.length > 50) {
        eventFeed.removeChild(eventFeed.lastChild);
    }
}

// Modal Logic
function openModal() {
    orderModal.classList.add('active');
}

function closeModal() {
    orderModal.classList.remove('active');
    orderForm.reset();
}

orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
        customer_name: document.getElementById('customer_name').value,
        product_name: document.getElementById('product_name').value,
        status: document.getElementById('status').value
    };
    createOrder(data);
    closeModal();
});

// Boot
init();
