import { auth } from './api.js';

if (auth.isLoggedIn()) {
    window.location.href = 'discover.html';
}

function showError(formEl, msg) {
    const el = formEl.querySelector('.error-message');
    el.textContent = msg;
    el.classList.remove('hidden');
}

function hideError(formEl) {
    formEl.querySelector('.error-message').classList.add('hidden');
}

// Register
const registerForm = document.getElementById('register-form');
if (registerForm) {
    const submitBtn = registerForm.querySelector('button[type="submit"]');

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideError(registerForm);

        const email    = document.getElementById('email').value.trim();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Создаём аккаунт...';

        try {
            await auth.register(email, username, password);
            window.location.href = 'discover.html';
        } catch (err) {
            showError(registerForm, err.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Создать аккаунт';
        }
    });
}

// Login
const loginForm = document.getElementById('login-form');
if (loginForm) {
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideError(loginForm);

        const email    = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Входим...';

        try {
            await auth.login(email, password);
            window.location.href = 'discover.html';
        } catch (err) {
            const msg = err.message === 'Invalid credentials.'
                ? 'Неверный email или пароль'
                : err.message;
            showError(loginForm, msg);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Войти';
        }
    });
}
