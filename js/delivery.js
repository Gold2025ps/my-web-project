// delivery.js - Handles delivery dispatch UI
import { orders, deliveryRiders, users, saveData } from './storage.js';
import { showToast } from './toast.js';

/* ================= RIDER RENDERING ================= */

// NOTE: This function targets the Admin Dashboard table. 

export function renderDeliveryRiders() {
    renderRiderProfile();
}

function renderRiderProfile() {
    const container = document.getElementById('rider-profile-details');
    const nameEl = document.getElementById('rider-profile-name');
    const username = nameEl ? nameEl.textContent.trim() : '';

    if (!container) return;

    if (deliveryRiders.length === 0) {
        container.innerHTML = `<div style="grid-column:span 2; color:red;">Error: No riders loaded from storage. (Count: 0)</div>`;
        return;
    }

    // Clear grid styling
    container.style.display = 'block';

    // SPECIAL VIEW FOR DEFAULT 'rider' ACCOUNT:
    // Show HISTORY of all created riders (List View)
    if (username.toLowerCase() === 'rider') {
        const rows = deliveryRiders.map(r => `
            <tr>
                <td>${r.name}</td>
                <td>${r.phone}</td>
                <td>${r.orderId || '<span class="text-muted">-</span>'}</td>
                <td>${r.customerAddress || '<span class="text-muted">-</span>'}</td>
                <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
            </tr>
        `).join('');

        container.innerHTML = `
            <div class="table-responsive">
                <h4 style="margin-bottom:15px; color:var(--text-muted);">All Registered Riders (History)</h4>
                <table class="table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>ID</th>
                            <th>Address</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                </table>
            </div>
        `;
        return;
    }


    // Find rider in the list that matches the username
    const rider = deliveryRiders.find(r => r.name.toLowerCase() === username.toLowerCase());

    if (!rider) {
        container.innerHTML = `<div class="text-danger p-3">Profile not found for "${username}".</div>`;
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table">
                <thead>
                    <tr>
                        <th style="width: 40%;">Property</th>
                        <th>Details</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Name</strong></td>
                        <td>${rider.name}</td>
                    </tr>
                    <tr>
                        <td><strong>Phone</strong></td>
                        <td>${rider.phone}</td>
                    </tr>
                    <tr>
                        <td><strong>ID</strong></td>
                        <td>${rider.orderId || '<span class="text-muted">None</span>'}</td>
                    </tr>
                    <tr>
                        <td><strong>Delivered Customer</strong></td>
                        <td>${rider.deliveredCustomer || '<span class="text-muted">None</span>'}</td>
                    </tr>
                    <tr>
                        <td><strong>Address</strong></td>
                        <td>${rider.customerAddress || '<span class="text-muted">None</span>'}</td>
                    </tr>
                    <tr>
                        <td><strong>Assigned Count</strong></td>
                        <td>${rider.assignedOrders}</td>
                    </tr>
                    <tr>
                        <td><strong>Current Status</strong></td>
                        <td><span class="badge badge-${rider.status.toLowerCase()}">${rider.status}</span></td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

/* ================= ORDER DISPATCH ================= */

export function renderDeliveryOrders() {
    const container = document.getElementById('delivery-orders-list');

    // Also update profile whenever we render orders (likely implies a reload/tab switch)
    renderRiderProfile();

    if (!container) return;

    container.innerHTML = '';
    const filter = document.getElementById('delivery-filter').value;

    // Filter orders
    const visibleOrders = orders.filter(o => {
        if (filter === 'pending') return o.status === 'Pending' || o.status === 'Out for Delivery';
        if (filter === 'out-for-delivery') return o.status === 'Out for Delivery';
        if (filter === 'delivered') return o.status === 'Delivered';
        return true; // 'all'
    });

    if (visibleOrders.length === 0) {
        container.innerHTML = `
            <div class="text-center p-4 text-muted">
                <i class="fas fa-box-open fa-2x mb-3"></i>
                <p>No orders found for this filter.</p>
            </div>
        `;
        return;
    }

    visibleOrders.forEach(o => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.padding = '20px';

        // Determine button state
        const isDelivered = o.status === 'Delivered';
        const btnClass = isDelivered ? 'btn-secondary' : 'btn-primary';
        const btnText = isDelivered ? '<i class="fas fa-check"></i> Delivered' : 'Mark Delivered';
        const btnDisabled = isDelivered ? 'disabled style="opacity:0.6; cursor:not-allowed;"' : '';

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:15px;">
                <h3 style="margin:0; font-size:1.2rem;">Order #${o.id}</h3>
                <span class="badge badge-${o.status.toLowerCase().replace(/\s/g, '-')}">${o.status}</span>
            </div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; font-size:0.95rem; margin-bottom:15px;">
                <div>
                    <span class="text-muted">Customer:</span><br>
                    <strong>${o.username}</strong>
                </div>
                <div>
                    <span class="text-muted">Total:</span><br>
                    <strong>${o.total.toFixed(2)} Birr</strong>
                </div>
                <div style="grid-column: span 2;">
                    <span class="text-muted">Items:</span><br>
                    ${Object.values(o.cart).map(i => `${i.quantity}x ${i.name}`).join(', ')}
                </div>
                <div style="grid-column: span 2;">
                    <span class="text-muted">Address:</span><br>
                    ${o.address}
                </div>
            </div>

            <button class="btn-mark-delivered btn ${btnClass}" data-id="${o.id}" ${btnDisabled} style="width:100%;">
                ${btnText}
            </button>
        `;
        container.appendChild(div);
    });

    // Update Rider Stats
    updateRiderStats();
}

function updateRiderStats() {
    // Calculate stats just for display
    const pending = orders.filter(o => o.status === 'Pending' || o.status === 'Out for Delivery').length;
    const completed = orders.filter(o => o.status === 'Delivered').length;
    // Mock earnings calculation: 10% of delivered orders total
    const deliveredOrders = orders.filter(o => o.status === 'Delivered');

    const pendingEl = document.getElementById('rider-pending-count');
    const deliveredEl = document.getElementById('rider-delivered-count');

    if (pendingEl) pendingEl.textContent = pending;
    if (deliveredEl) deliveredEl.textContent = completed;
}

function markDelivered(orderId) {
    const order = orders.find(o => o.id === orderId);

    if (order && order.status !== 'Delivered') {
        order.status = 'Delivered';
        saveData();
        renderDeliveryOrders();
        showToast(`Order #${orderId} marked as Delivered`, 'success');
    }
}

/* ================= EVENT LISTENERS ================= */

export function setupDeliveryListeners() {
    const filterSelect = document.getElementById('delivery-filter');
    if (filterSelect) {
        filterSelect.addEventListener('change', renderDeliveryOrders);
    }

    // Listener for Profile Tab to ensure it updates when clicked
    const profileTab = document.getElementById('tab-rider-profile');
    if (profileTab) {
        profileTab.addEventListener('click', () => {
            // Slight delay to ensure tab switch logic finishes or DOM is ready
            setTimeout(renderRiderProfile, 50);
        });
    }

    // Delegation for "Mark Delivered"
    const listContainer = document.getElementById('delivery-orders-list');
    if (listContainer) {
        listContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-mark-delivered');
            if (btn && !btn.hasAttribute('disabled')) {
                const id = parseInt(btn.dataset.id);
                markDelivered(id);
            }
        });
    }

    // Stats Click Functionality
    const pendingBox = document.getElementById('rider-pending-count')?.closest('.stat-box');
    const completedBox = document.getElementById('rider-delivered-count')?.closest('.stat-box');

    if (pendingBox) {
        pendingBox.style.cursor = 'pointer';
        pendingBox.title = 'Click to show pending orders';
        pendingBox.addEventListener('click', () => {
            if (filterSelect) {
                filterSelect.value = 'pending';
                renderDeliveryOrders();
            }
        });
    }

    if (completedBox) {
        completedBox.style.cursor = 'pointer';
        completedBox.title = 'Click to show completed orders';
        completedBox.addEventListener('click', () => {
            if (filterSelect) {
                filterSelect.value = 'delivered';
                renderDeliveryOrders();
            }
        });
    }
}
