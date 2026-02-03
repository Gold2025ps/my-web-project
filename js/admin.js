// admin.js - Management of Menu, Orders, and Riders
import { menuItems, orders, deliveryRiders, users, saveData } from './storage.js';
import { showToast } from './toast.js';

let selectedMenuItemId = null;
let selectedOrderForUpdate = null;

/* ================= MODAL UTILITIES ================= */

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
    }
}

/* ================= MENU MANAGEMENT ================= */

export function renderAdminMenu() {
    const tbody = document.getElementById('admin-menu-table');
    if (!tbody) return;

    tbody.innerHTML = '';
    menuItems.forEach(item => {
        const tr = document.createElement('tr');
        tr.dataset.id = item.id;
        tr.className = 'menu-row';
        tr.innerHTML = `
            <td>${item.id}</td>
            <td class="font-bold">${item.name}</td>
            <td>${item.price.toFixed(2)}</td>
            <td>${item.category}</td>
            <td>
                <img src="${item.image}" alt="Img" style="width:40px; height:40px; object-fit:cover; border-radius:4px;"/>
            </td>
            <td>
                <span class="badge ${item.available ? 'badge-success' : 'badge-danger'}">
                    ${item.available ? 'Active' : 'Hidden'}
                </span>
            </td>
        `;
        // We use delegation on the table, so no onclick here
        tr.style.cursor = 'pointer';
        tbody.appendChild(tr);
    });
}

function fillAdminForm(item) {
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-price').value = item.price;
    document.getElementById('item-category').value = item.category;
    document.getElementById('item-image').value = item.image;
    document.getElementById('item-description').value = item.description || '';
    document.getElementById('item-available').checked = item.available;
    selectedMenuItemId = item.id;

    showToast(`Editing "${item.name}"`, 'info');

    // Scroll to form
    document.querySelector('.admin-controls').scrollIntoView({ behavior: 'smooth' });
}

function clearAdminForm() {
    selectedMenuItemId = null;
    document.getElementById('item-name').value = '';
    document.getElementById('item-price').value = '';
    document.getElementById('item-category').value = '';
    document.getElementById('item-image').value = '';
    document.getElementById('item-description').value = '';
    document.getElementById('item-available').checked = true;
}

function addMenuItem() {
    const name = document.getElementById('item-name').value.trim();
    const priceVal = document.getElementById('item-price').value;
    const category = document.getElementById('item-category').value.trim();
    const image = document.getElementById('item-image').value.trim();
    const description = document.getElementById('item-description').value.trim();
    const available = document.getElementById('item-available').checked;

    // Validation
    if (!name || !priceVal || !category) {
        return showToast('Name, Price, and Category are required', 'error');
    }

    const price = parseFloat(priceVal);
    if (isNaN(price) || price <= 0) {
        return showToast('Please enter a valid price', 'error');
    }

    const newItem = {
        id: menuItems.length > 0 ? Math.max(...menuItems.map(i => i.id)) + 1 : 1,
        name,
        price,
        category,
        image: image || 'https://via.placeholder.com/150',
        description,
        available
    };

    menuItems.push(newItem);
    saveData();
    renderAdminMenu();
    clearAdminForm();
    showToast(`"${name}" added to menu`, 'success');
}

function updateMenuItem() {
    if (!selectedMenuItemId) {
        return showToast('No item selected for update', 'warning');
    }

    const item = menuItems.find(i => i.id === selectedMenuItemId);
    if (!item) return;

    const name = document.getElementById('item-name').value.trim();
    const priceVal = document.getElementById('item-price').value;

    if (!name || !priceVal) {
        return showToast('Name and Price are required', 'error');
    }

    item.name = name;
    item.price = parseFloat(priceVal);
    item.category = document.getElementById('item-category').value.trim();
    item.image = document.getElementById('item-image').value.trim();
    item.description = document.getElementById('item-description').value.trim();
    item.available = document.getElementById('item-available').checked;

    saveData();
    renderAdminMenu();
    clearAdminForm();
    showToast('Menu item updated successfully', 'success');
}

function deleteMenuItem() {
    if (!selectedMenuItemId) {
        return showToast('No item selected to delete', 'warning');
    }

    if (!confirm('Are you sure you want to delete this item?')) return;

    const index = menuItems.findIndex(i => i.id === selectedMenuItemId);
    if (index !== -1) {
        menuItems.splice(index, 1);
        saveData();
        renderAdminMenu();
        clearAdminForm();
        showToast('Item deleted from menu', 'info');
    }
}

/* ================= ORDER MANAGEMENT ================= */

export function renderAdminOrders() {
    const tbody = document.getElementById('admin-orders-table');
    if (!tbody) return;

    tbody.innerHTML = '';
    orders.forEach(o => {
        const itemCount = o.cart ? Object.values(o.cart).reduce((sum, i) => sum + i.quantity, 0) : 0;
        const tr = document.createElement('tr');
        tr.dataset.id = o.id;
        tr.className = selectedOrderForUpdate === o.id ? 'selected-row' : '';
        tr.style.background = selectedOrderForUpdate === o.id ? 'rgba(212, 175, 55, 0.1)' : '';

        tr.innerHTML = `
            <td>#${o.id}</td>
            <td>${o.date || 'N/A'}</td>
            <td>${o.username}</td>
            <td>${itemCount} items</td>
            <td>${o.total.toFixed(2)}</td>
            <td>${o.address || 'N/A'}</td>
            <td>${o.paymentMethod || 'N/A'}</td>
            <td>
                <span class="badge badge-${o.paymentStatus.toLowerCase()}">${o.paymentStatus}</span>
            </td>
            <td>
                <span class="badge badge-${o.status.toLowerCase().replace(/\s/g, '-')}">${o.status}</span>
            </td>
        `;
        tr.style.cursor = 'pointer';
        tbody.appendChild(tr);
    });
}

function selectOrder(orderId) {
    selectedOrderForUpdate = orderId;
    renderAdminOrders(); // Re-render to show selection highlight

    const order = orders.find(o => o.id === orderId);
    if (order) {
        // Pre-select dropdowns match the order status
        const statusSelect = document.getElementById('order-status');
        const paymentSelect = document.getElementById('payment-status');
        if (statusSelect) statusSelect.value = order.status;
        if (paymentSelect) paymentSelect.value = order.paymentStatus;

        showToast(`Order #${orderId} selected`, 'info');
    }
}

function updateOrderStatus() {
    if (!selectedOrderForUpdate) {
        return showToast('Select an order from the table first', 'warning');
    }

    const order = orders.find(x => x.id === selectedOrderForUpdate);
    if (!order) return;

    const newStatus = document.getElementById('order-status').value;
    const newPayment = document.getElementById('payment-status').value;

    order.status = newStatus;
    order.paymentStatus = newPayment;

    saveData();
    renderAdminOrders();
    showToast(`Order #${order.id} updated to ${newStatus}`, 'success');
}

/* ================= RIDER MANAGEMENT ================= */

export function renderAdminRiders() {
    const tbody = document.getElementById('riders-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    deliveryRiders.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${r.id}</td>
            <td>${r.name}</td>
            <td>${r.phone}</td>
            <td>${r.deliveredCustomer || '-'}</td>
            <td>${r.orderId || '-'}</td>
            <td>${r.customerAddress || '-'}</td>
            <td>${r.assignedOrders}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
            <td>
                <button class="btn-delete-rider btn btn-secondary" data-id="${r.id}" style="padding:5px 10px; font-size:0.8rem; background:var(--danger-color); border:none; color:white;">
                    Delete
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    // Update Stats
    const totalRidersEl = document.getElementById('total-riders');
    const totalOrdersEl = document.getElementById('total-orders');

    if (totalRidersEl) totalRidersEl.textContent = deliveryRiders.length;
    // Updated as per user request: Show TOTAL orders instead of active
    if (totalOrdersEl) totalOrdersEl.textContent = orders.length;
}

function addRider() {
    const name = document.getElementById('rider-name').value.trim();
    const phone = document.getElementById('rider-phone').value.trim();
    const deliveredCustomer = document.getElementById('delivered-customer-name').value.trim();
    const orderId = document.getElementById('rider-order-id').value.trim();
    const customerAddress = document.getElementById('rider-customer-address').value.trim();
    const status = document.getElementById('rider-status').value;
    const initialOrders = parseInt(document.getElementById('initial-orders').value) || 0;

    if (!name || !phone) {
        return showToast('Rider Name and Phone are required', 'error');
    }

    // Check if user exists to prevent duplicates (since we use name as username)
    if (users.find(u => u.username === name)) {
        return showToast('A user with this name already exists', 'error');
    }

    // Create Login Account for Rider
    users.push({
        username: name,
        password: '1234', // Default password
        userType: 'delivery'
    });

    const newRider = {
        id: deliveryRiders.length > 0 ? Math.max(...deliveryRiders.map(r => r.id)) + 1 : 1,
        name,
        phone,
        deliveredCustomer,
        orderId,
        customerAddress,
        assignedOrders: initialOrders,
        status
    };

    deliveryRiders.push(newRider);
    saveData();
    renderAdminRiders();
    closeModal('add-rider-modal');

    // Clear form
    document.getElementById('rider-name').value = '';
    document.getElementById('rider-phone').value = '';
    document.getElementById('delivered-customer-name').value = '';
    document.getElementById('rider-order-id').value = '';
    document.getElementById('rider-customer-address').value = '';

    showToast('New rider added successfully', 'success');
}

function deleteRider(riderId) {
    if (!confirm('Delete this rider profile?')) return;

    const index = deliveryRiders.findIndex(r => r.id === riderId);
    if (index !== -1) {
        deliveryRiders.splice(index, 1);
        saveData();
        renderAdminRiders();
        showToast('Rider deleted', 'info');
    }
}

/* ================= INITIALIZATION ================= */

export function setupAdminListeners() {
    // Menu Actions
    document.getElementById('add-item-btn')?.addEventListener('click', addMenuItem);
    document.getElementById('update-item-btn')?.addEventListener('click', updateMenuItem);
    document.getElementById('delete-item-btn')?.addEventListener('click', deleteMenuItem);

    // Order Actions
    document.getElementById('update-order-btn')?.addEventListener('click', updateOrderStatus);

    // Rider Actions
    document.getElementById('add-rider-modal-btn')?.addEventListener('click', () => openModal('add-rider-modal'));
    document.getElementById('save-rider-btn')?.addEventListener('click', addRider);

    // Modal Close Actions
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            // Close parent modal
            const modal = btn.closest('.modal-overlay');
            if (modal) modal.classList.remove('show');
        });
    });

    // Delegation: Menu Table Selection
    const menuTable = document.getElementById('admin-menu-table');
    if (menuTable) {
        menuTable.addEventListener('click', (e) => {
            const row = e.target.closest('tr');
            if (row) {
                const id = parseInt(row.dataset.id);
                const item = menuItems.find(i => i.id === id);
                if (item) fillAdminForm(item);
            }
        });
    }

    // Delegation: Order Table Selection
    const orderTable = document.getElementById('admin-orders-table');
    if (orderTable) {
        orderTable.addEventListener('click', (e) => {
            const row = e.target.closest('tr');
            if (row) {
                const id = parseInt(row.dataset.id);
                selectOrder(id);
            }
        });
    }

    // Delegation: Delete Rider
    const riderTable = document.getElementById('riders-table-body');
    if (riderTable) {
        riderTable.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-delete-rider');
            if (btn) {
                deleteRider(parseInt(btn.dataset.id));
            }
        });
    }
}
