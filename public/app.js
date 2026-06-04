const socket = io();
let orders = [];

// DOM Elements
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const ordersBody = document.getElementById('ordersBody');
const eventFeed = document.getElementById('eventFeed');
const orderModal = document.getElementById('orderModal');
const orderForm = document.getElementById('orderForm');
const orderCount = document.getElementById('orderCount');

// Initialize
async function init() {
    await fetchOrders();
    renderOrders();
}

// Socket.IO Events
socket.on('connect', () => {
    statusIndicator.classList.add('connected');
    statusIndicator.classList.remove('disconnected');
    statusText.textContent = 'Connected';
});

socket.on('disconnect', () => {
    statusIndicator.classList.remove('connected');
    statusIndicator.classList.add('disconnected');
    statusText.textContent = 'Disconnected';
});

// Real-time listener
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
            return;
        }
        orders = await res.json();
    } catch (err) {
        console.error('Failed to fetch orders:', err);
    }
}

async function createOrder(data) {
    await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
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
    
    if (orderCount) {
        orderCount.textContent = orders.length;
    }
    
    if (orders.length === 0) {
        ordersBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No data</td></tr>';
        return;
    }

    orders.forEach(order => {
        const tr = document.createElement('tr');
        tr.id = `row-${order._id}`;
        
        tr.innerHTML = `
            <td>${order._id.substring(0,8)}...</td>
            <td>${order.customer_name}</td>
            <td>${order.product_name}</td>
            <td>
                <select onchange="updateOrderStatus('${order._id}', this.value)">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>pending</option>
                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>shipped</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>delivered</option>
                </select>
            </td>
            <td>
                <button class="btn-delete" onclick="deleteOrder('${order._id}')">Delete</button>
            </td>
        `;
        ordersBody.appendChild(tr);
    });
}

function highlightRow(id) {
    const row = document.getElementById(`row-${id}`);
    if (row) {
        row.classList.remove('updated');
        void row.offsetWidth; // trigger reflow
        row.classList.add('updated');
    }
}

function logEvent(payload) {
    const div = document.createElement('div');
    div.className = 'feed-item';
    
    const time = new Date(payload.timestamp).toLocaleTimeString();
    const dataObj = payload.document || payload.updatedFields || { _id: payload.documentId };
    
    div.innerHTML = `
        <div class="feed-meta">
            [${time}] <span class="op-${payload.operation}">${payload.operation.toUpperCase()}</span>
        </div>
        <pre class="feed-data">${JSON.stringify(dataObj, null, 2)}</pre>
    `;
    
    eventFeed.insertBefore(div, eventFeed.firstChild);
    
    // Keep max 50 items
    if (eventFeed.children.length > 50) {
        eventFeed.removeChild(eventFeed.lastChild);
    }
}

// Modal Logic
function openModal() {
    orderModal.classList.add('show');
}

function closeModal() {
    orderModal.classList.remove('show');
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

init();
