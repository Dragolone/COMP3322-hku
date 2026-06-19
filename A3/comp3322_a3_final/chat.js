document.addEventListener('DOMContentLoaded', function () {
    const chatWindow = document.getElementById('chat-window');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const chatStatus = document.getElementById('chat-status');
    let lastTime = 0;

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function formatTime(time) {
        const date = new Date(Number(time));
        const hh = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        const ss = String(date.getSeconds()).padStart(2, '0');
        return hh + ':' + mm + ':' + ss;
    }

    function appendMessage(msg) {
        const row = document.createElement('div');
        const mine = msg.person === window.currentUser;
        row.className = 'message-row ' + (mine ? 'mine' : 'other');
        row.innerHTML =
            '<div class="message-bubble">' +
                '<div class="message-meta">' + escapeHtml(msg.person) + ' &nbsp; ' + formatTime(msg.time) + '</div>' +
                '<div class="message-text">' + escapeHtml(msg.message).replace(/\n/g, '<br>') + '</div>' +
            '</div>';
        chatWindow.appendChild(row);
        chatWindow.scrollTop = chatWindow.scrollHeight;
        lastTime = Math.max(lastTime, Number(msg.time));
    }

    async function loadMessages(firstLoad) {
        const since = firstLoad ? Date.now() - 3600 * 1000 : lastTime;
        try {
            const response = await fetch('chatmsg.php?since=' + encodeURIComponent(since));
            if (response.status === 401) {
                window.location.href = 'login.php';
                return;
            }
            const data = await response.json();
            if (firstLoad) {
                chatWindow.innerHTML = '';
            }
            data.messages.forEach(function (msg) {
                appendMessage(msg);
            });
            chatStatus.textContent = '';
        } catch (e) {
            chatStatus.textContent = 'Unable to load messages.';
        }
    }

    async function sendMessage() {
        const message = chatInput.value.trim();
        if (message === '') {
            return;
        }

        try {
            const response = await fetch('chatmsg.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: 'message=' + encodeURIComponent(message)
            });

            if (response.status === 401) {
                window.location.href = 'login.php';
                return;
            }

            const data = await response.json();
            if (data.ok) {
                appendMessage(data.message);
                chatInput.value = '';
                chatStatus.textContent = '';
            }
        } catch (e) {
            chatStatus.textContent = 'Unable to send message.';
        }
    }

    sendBtn.addEventListener('click', sendMessage);

    chatInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    logoutBtn.addEventListener('click', function () {
        window.location.href = 'login.php?action=signout';
    });

    loadMessages(true);
    setInterval(function () {
        loadMessages(false);
    }, 5000);
});
