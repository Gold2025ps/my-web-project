// storage.js - Centralized localStorage utilities and shared state

// Default data
const defaultUsers = [
    { username: "admin", password: "admin123", userType: "admin" },
    { username: "customer", password: "customer123", userType: "customer" },
    { username: "rider", password: "rider1234", userType: "delivery" }
];

const defaultMenuItems = [
    { id: 1, name: "Margherita Pizza", description: "Classic tomato and mozzarella", price: 350, category: "Pizza", available: true, image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=500&q=60" },
    { id: 2, name: "Pepperoni Pizza", description: "Spicy pepperoni with cheese", price: 400, category: "Pizza", available: true, image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=500&q=60" },
    { id: 3, name: "Chicken Burger", description: "Grilled chicken with lettuce and mayo", price: 250, category: "Burger", available: true, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=60" },
    { id: 4, name: "Veggie Burger", description: "Plant-based patty with fresh veggies", price: 200, category: "Burger", available: true, image: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=60" },
    { id: 5, name: "Caesar Salad", description: "Fresh greens with Caesar dressing", price: 180, category: "Salad", available: true, image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=60" },
    { id: 6, name: "Injera with Wot", description: "Traditional Ethiopian dish", price: 300, category: "Habesha Foods", available: true, image: "https://media.istockphoto.com/id/1182531336/photo/traditional-ethiopian-food.jpg?s=612x612&w=0&k=20&c=WdGozCqPNA8i3mO4j3UqjJ90h1yHh2f2vHk3r_QxV2o=" },
    { id: 7, name: "Coffee", description: "Fresh Ethiopian coffee", price: 50, category: "Beverages", available: true, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=500&q=60" },
    { id: 8, name: "Shiro", description: "Chickpea stew with injera", price: 280, category: "Habesha Foods", available: true, image: "https://media.istockphoto.com/id/1325372333/photo/shiro-wot-ethiopian-traditional-food.jpg?s=612x612&w=0&k=20&c=L2k3vj2x3x3x3x3x3x3x3x3x3x3x3x3x3x3x3x" }
];

// Shared state variables
export let users = [];
export let menuItems = [];
export let orders = [];
export let cart = {};
export let deliveryRiders = [];
export let currentUser = null;

// Helper functions for localStorage
export const getItem = (key) => JSON.parse(localStorage.getItem(key) || "null");
export const setItem = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export const initData = () => {
    users = getItem("users") || defaultUsers;
    menuItems = getItem("menuItems") || defaultMenuItems;
    orders = getItem("orders") || [];
    cart = getItem("cart") || {};
    deliveryRiders = getItem("deliveryRiders") || [];

    // Ensure critical users exist
    if (!users.find(u => u.username === "admin")) users.push({ username: "admin", password: "admin123", userType: "admin" });
    if (!users.find(u => u.username === "customer")) users.push({ username: "customer", password: "customer123", userType: "customer" });
    if (!users.find(u => u.username === "rider")) users.push({ username: "rider", password: "rider1234", userType: "delivery" });

    // Ensure default rider profile exists in deliveryRiders
    if (!deliveryRiders.find(r => r.name === "rider")) {
        deliveryRiders.push({
            id: deliveryRiders.length > 0 ? Math.max(...deliveryRiders.map(r => r.id)) + 1 : 1,
            name: "rider",
            phone: "+251 900 000000",
            deliveredCustomer: "N/A",
            orderId: "N/A",
            customerAddress: "Addis Ababa",
            assignedOrders: 0,
            status: "Active"
        });
    }

    saveData();
};

export const saveData = () => {
    setItem("users", users);
    setItem("menuItems", menuItems);
    setItem("orders", orders);
    setItem("cart", cart);
    setItem("deliveryRiders", deliveryRiders);
};

// State Setters
export function setCurrentUser(user) {
    currentUser = user;
    // Also expose to window for easier debugging if needed
    window.currentUser = user;
}

// Global Tab Switcher Helper
window.switchTab = (role, tabName) => {
    // Hide all tabs for this role
    document.querySelectorAll(`#${role}-dashboard .tab-content`).forEach(t => {
        t.style.display = 'none';
        t.classList.remove('active');
    });
    // Remove active class from nav items
    document.querySelectorAll(`#${role}-dashboard .nav-item`).forEach(n => {
        n.classList.remove('active');
    }); // This selector is a bit broad if multiple dashboards used similar classes, but structure implies separate dashboards.

    // Show specific tab
    const tab = document.getElementById(`${role}-${tabName}-tab`);
    if (tab) {
        tab.style.display = 'block';
        setTimeout(() => tab.classList.add('active'), 10);
    }
};
