// ===== API helper =====
const API_BASE = '/api';

const Auth = {
    token: () => localStorage.getItem('ep_token'),
    user:  () => { try { return JSON.parse(localStorage.getItem('ep_user')); } catch { return null; } },
    set(token, user) {
        localStorage.setItem('ep_token', token);
        localStorage.setItem('ep_user', JSON.stringify(user));
    },
    clear() {
        localStorage.removeItem('ep_token');
        localStorage.removeItem('ep_user');
    },
    isLoggedIn() { return !!this.token(); },
    isAdmin() { const u = this.user(); return u && u.role === 'admin'; }
};

async function api(path, { method = 'GET', body, raw = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const token = Auth.token();
    if (token) headers.Authorization = `Bearer ${token}`;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(API_BASE + path, opts);
    if (raw) return res;
    if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
}

// ===== Navigation guard =====
function renderNavbar() {
    const navEl = document.getElementById('main-nav');
    if (!navEl) return;
    const u = Auth.user();
    let html = `
        <a href="/index.html">Home</a>
        <a href="/pages/events.html">Events</a>
    `;
    if (Auth.isLoggedIn()) {
        html += `<a href="/pages/dashboard.html">My Tickets</a>`;
        if (Auth.isAdmin()) {
            html += `<a href="/pages/admin.html">Admin</a>`;
            html += `<a href="/pages/scanner.html">Scanner</a>`;
        }
        html += `<div class="user-info"><span>👋 ${u.name}</span>
                 <button class="btn btn-sm btn-outline" onclick="logout()">Logout</button></div>`;
    } else {
        html += `<a href="/pages/login.html">Login</a>`;
        html += `<a href="/pages/register.html" class="btn btn-accent btn-sm">Sign Up</a>`;
    }
    navEl.innerHTML = html;
}

function logout() {
    Auth.clear();
    window.location.href = '/index.html';
}

function requireAuth() {
    if (!Auth.isLoggedIn()) {
        alert('Please login to continue');
        window.location.href = '/pages/login.html';
    }
}
function requireAdmin() {
    if (!Auth.isAdmin()) {
        alert('Admin access required');
        window.location.href = '/index.html';
    }
}

// ===== Helpers =====
function formatDate(dt) {
    if (!dt) return '';
    const d = new Date(dt.replace(' ', 'T'));
    return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}
function categoryIcon(cat) {
    return ({ fest: '🎉', workshop: '🛠️', hackathon: '💻', seminar: '🎤' })[cat] || '📅';
}
function showAlert(target, msg, type = 'success') {
    const el = document.getElementById(target);
    if (!el) return alert(msg);
    el.className = `alert alert-${type}`;
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 4500);
}

document.addEventListener('DOMContentLoaded', renderNavbar);
