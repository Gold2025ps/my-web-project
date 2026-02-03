// auth.js - Handles authentication and application initialization
import { initData, saveData, users, currentUser } from './storage.js';
import { renderMenu, renderCart, renderCustomerOrders, setupCustomerListeners } from './customer.js';
import { renderAdminMenu, renderAdminOrders, renderAdminRiders, setupAdminListeners } from './admin.js';
import { renderDeliveryRiders, renderDeliveryOrders, setupDeliveryListeners } from './delivery.js';
import { showToast } from './toast.js';

let appCurrentUser = null;

/* ================= AUTH LOGIC ================= */

function setupPasswordToggle(toggleIconId, passwordInputId) {
    const toggleIcon = document.getElementById(toggleIconId);
    const passwordInput = document.getElementById(passwordInputId);

    if (!toggleIcon || !passwordInput) return;

    toggleIcon.addEventListener('click', () => {
        const isHidden = passwordInput.type === 'password';
        passwordInput.type = isHidden ? 'text' : 'password';
        toggleIcon.classList.toggle('fa-eye');
        toggleIcon.classList.toggle('fa-eye-slash');
    });
}

function showLoginPage() {
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('signup-page').style.display = 'none';
}

function showSignupPage() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('signup-page').style.display = 'flex';
}

function handleLogin(event) {
    event?.preventDefault();

    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!username || !password) {
        return showToast('Please enter both username and password', 'warning');
    }

    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
        // Set global user in storage (we need a setter, but for now we rely on the object reference if possible, 

        if (window.setCurrentUser) window.setCurrentUser(user);
        // Fallback hack for now: 
        import('./storage.js').then(module => {
            if (module.setCurrentUser) module.setCurrentUser(user);
        });

        // We also set it on the mutable exports if we refactor storage.

        document.getElementById('login-page').style.display = 'none';
        showToast(`Welcome back, ${user.username}!`, 'success');

        if (user.userType === 'customer') loadCustomerDashboard(user);
        else if (user.userType === 'admin') loadAdminDashboard(user);
        else if (user.userType === 'delivery') loadDeliveryDashboard(user);
    } else {
        showToast('Invalid username or password', 'error');
    }
}

function handleSignup() {
    const u = document.getElementById('signup-username').value.trim();
    const p = document.getElementById('signup-password').value.trim();
    const cp = document.getElementById('signup-confirm-password').value.trim();

    if (!u) return showToast('Please enter a username', 'warning');
    if (users.find(user => user.username === u)) return showToast('Username already taken', 'error');
    if (!p) return showToast('Please enter a password', 'warning');
    if (p !== cp) return showToast('Passwords do not match', 'error');

    users.push({ username: u, password: p, userType: 'customer' });
    saveData();
    showToast('Account created! Please login.', 'success');
    showLoginPage();
}

function handleLogout() {
    // currentUser = null; // Needs setter
    if (window.setCurrentUser) window.setCurrentUser(null);

    document.querySelectorAll('.dashboard').forEach(d => {
        d.classList.remove('active');
        d.style.display = 'none';
    });

    document.getElementById('username').value = '';
    document.getElementById('password').value = '';

    showLoginPage();
    showToast('Logged out successfully', 'info');
}

/* ================= DASHBOARD LOADERS ================= */

function loadCustomerDashboard(user) {
    const d = document.getElementById('customer-dashboard');
    if (d) {
        d.classList.add('active');
        d.style.display = 'block';
        const docUser = document.getElementById('customer-username');
        if (docUser) docUser.textContent = user.username;
        renderMenu();
        renderCart();
        renderCustomerOrders();
    }
}

function loadAdminDashboard() {
    const d = document.getElementById('admin-dashboard');
    if (d) {
        d.classList.add('active');
        d.style.display = 'block';
        renderAdminMenu();
        renderAdminOrders();
        renderAdminRiders();
    }
}

function loadDeliveryDashboard(user) {
    const d = document.getElementById('delivery-dashboard');
    if (d) {
        d.classList.add('active');
        d.style.display = 'block';

        // Update Rider Name in Header
        const riderNameEl = document.getElementById('rider-profile-name');
        if (riderNameEl) riderNameEl.textContent = user.username || 'Rider';

        renderDeliveryOrders();
    }
}

/* ================= INITIALIZATION ================= */

export function setupAuthListeners() {
    // Auth Buttons
    document.getElementById('login-btn')?.addEventListener('click', handleLogin);
    document.getElementById('signup-btn')?.addEventListener('click', showSignupPage);
    document.getElementById('create-account-btn')?.addEventListener('click', handleSignup);
    document.getElementById('back-to-login-btn')?.addEventListener('click', showLoginPage);

    // Logout Buttons
    document.getElementById('customer-logout')?.addEventListener('click', handleLogout);
    document.getElementById('admin-logout')?.addEventListener('click', handleLogout);
    document.getElementById('delivery-logout')?.addEventListener('click', handleLogout);

    // Toggles
    setupPasswordToggle('toggle-login-password', 'password');
    setupPasswordToggle('toggle-signup-password', 'signup-password');
    setupPasswordToggle('toggle-confirm-password', 'signup-confirm-password');

    // Setup Module Listeners ONCE

    setupCustomerListeners();
    setupAdminListeners();
    setupDeliveryListeners();
}

document.addEventListener('DOMContentLoaded', () => {
    initData();
    setupAuthListeners();
    showLoginPage();
});
