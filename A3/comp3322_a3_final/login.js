document.addEventListener('DOMContentLoaded', function () {
    const loginPanel = document.getElementById('login-panel');
    const registerPanel = document.getElementById('register-panel');
    const showRegister = document.getElementById('show-register');
    const showLogin = document.getElementById('show-login');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginUser = document.getElementById('login-user');
    const loginPassword = document.getElementById('login-password');
    const registerUser = document.getElementById('register-user');
    const registerPassword = document.getElementById('register-password');
    const registerConfirm = document.getElementById('register-confirm');
    const loginMessage = document.getElementById('login-message');
    const registerMessage = document.getElementById('register-message');
    const initialForm = document.body.dataset.showForm || 'login';

    function switchForm(name) {
        if (name === 'register') {
            loginPanel.classList.add('hidden');
            registerPanel.classList.remove('hidden');
        } else {
            registerPanel.classList.add('hidden');
            loginPanel.classList.remove('hidden');
        }
    }

    function setMessage(node, text) {
        node.textContent = text;
    }

    function clearMessage(node) {
        node.textContent = '';
    }

    function validConnectEmail(email) {
        return /^[A-Za-z0-9._%+-]+@connect\.hku\.hk$/.test(email.trim());
    }

    async function checkEmail(email) {
        const response = await fetch('check.php?user=' + encodeURIComponent(email));
        if (!response.ok) {
            throw new Error('Request failed');
        }
        return response.json();
    }

    showRegister.addEventListener('click', function (e) {
        e.preventDefault();
        clearMessage(loginMessage);
        clearMessage(registerMessage);
        switchForm('register');
    });

    showLogin.addEventListener('click', function (e) {
        e.preventDefault();
        clearMessage(loginMessage);
        clearMessage(registerMessage);
        switchForm('login');
    });

    [loginUser, loginPassword].forEach(function (input) {
        input.addEventListener('input', function () {
            clearMessage(loginMessage);
        });
    });

    [registerUser, registerPassword, registerConfirm].forEach(function (input) {
        input.addEventListener('input', function () {
            clearMessage(registerMessage);
        });
    });

    loginUser.addEventListener('blur', async function () {
        const email = loginUser.value.trim();
        if (email === '') {
            return;
        }
        if (!validConnectEmail(email)) {
            setMessage(loginMessage, 'Please enter a valid HKU @connect email address.');
            return;
        }
        if (loginMessage.textContent === 'Please enter a valid HKU @connect email address.') {
            clearMessage(loginMessage);
        }
        try {
            const data = await checkEmail(email);
            if (!data.exists) {
                setMessage(loginMessage, 'Cannot find your email record.');
            } else if (loginMessage.textContent === 'Cannot find your email record.') {
                clearMessage(loginMessage);
            }
        } catch (e) {
        }
    });

    registerUser.addEventListener('blur', async function () {
        const email = registerUser.value.trim();
        if (email === '') {
            return;
        }
        if (!validConnectEmail(email)) {
            setMessage(registerMessage, 'Please enter a valid HKU @connect email address.');
            return;
        }
        if (registerMessage.textContent === 'Please enter a valid HKU @connect email address.') {
            clearMessage(registerMessage);
        }
        try {
            const data = await checkEmail(email);
            if (data.exists) {
                setMessage(registerMessage, 'This email has already been registered.');
            } else if (registerMessage.textContent === 'This email has already been registered.') {
                clearMessage(registerMessage);
            }
        } catch (e) {
        }
    });

    loginForm.addEventListener('submit', function (e) {
        const email = loginUser.value.trim();
        const password = loginPassword.value;

        if (!validConnectEmail(email)) {
            e.preventDefault();
            setMessage(loginMessage, 'Please enter a valid HKU @connect email address.');
            return;
        }

        if (email === '' || password === '') {
            e.preventDefault();
            setMessage(loginMessage, 'Please fill in all required information.');
        }
    });

    registerForm.addEventListener('submit', function (e) {
        const email = registerUser.value.trim();
        const password = registerPassword.value;
        const confirm = registerConfirm.value;

        if (!validConnectEmail(email)) {
            e.preventDefault();
            setMessage(registerMessage, 'Please enter a valid HKU @connect email address.');
            return;
        }

        if (email === '' || password === '' || confirm === '') {
            e.preventDefault();
            setMessage(registerMessage, 'Please fill in all required information.');
            return;
        }

        if (password !== confirm) {
            e.preventDefault();
            setMessage(registerMessage, 'The two passwords do not match.');
        }
    });

    switchForm(initialForm);
});
