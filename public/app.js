const socket = io();
let orders = [];

// DOM Elements
const statusDot = document.getElementById('statusDot');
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
        ordersBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--text-tertiary); padding: 3rem 1rem;">No active orders found</td></tr>';
        return;
    }

    orders.forEach(order => {
        const tr = document.createElement('tr');
        tr.id = `row-${order._id}`;
        
        tr.innerHTML = `
            <td class="order-id">${order._id.substring(0,8)}...</td>
            <td class="customer-name">${order.customer_name}</td>
            <td class="product-name">${order.product_name}</td>
            <td>
                <div class="custom-select-wrapper">
                    <select class="status-select status-${order.status}" onchange="updateOrderStatus('${order._id}', this.value)">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                    </select>
                    <svg class="select-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
                </div>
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

// Simple JSON syntax highlighter
function syntaxHighlight(json) {
    if (typeof json != 'string') {
         json = JSON.stringify(json, undefined, 2);
    }
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
        var cls = 'number';
        if (/^"/.test(match)) {
            if (/:$/.test(match)) {
                cls = 'key';
            } else {
                cls = 'string';
            }
        } else if (/true|false/.test(match)) {
            cls = 'boolean';
        } else if (/null/.test(match)) {
            cls = 'null';
        }
        return '<span class="' + cls + '">' + match + '</span>';
    });
}

function getOpIcon(op) {
    if (op === 'insert') return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>';
    if (op === 'update') return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>';
    if (op === 'delete') return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>';
    return '';
}

function logEvent(payload) {
    const div = document.createElement('div');
    div.className = `feed-item ${payload.operation}`;
    
    const time = new Date(payload.timestamp).toLocaleTimeString();
    const dataObj = payload.document || payload.updatedFields || { _id: payload.documentId };
    
    div.innerHTML = `
        <div class="feed-header">
            <div class="feed-op ${payload.operation}">
                ${getOpIcon(payload.operation)}
                ${payload.operation}
            </div>
            <div class="feed-time">${time}</div>
        </div>
        <div class="feed-data">
            <pre>${syntaxHighlight(dataObj)}</pre>
        </div>
    `;
    
    eventFeed.insertBefore(div, eventFeed.firstChild);
    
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
