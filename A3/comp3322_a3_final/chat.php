<?php
session_start();
if (!isset($_SESSION['useremail'], $_SESSION['username'])) {
    header('Location: login.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3322 Chatroom</title>
    <link rel="stylesheet" href="chat.css">
</head>
<body>
    <div class="chat-container">
        <div class="chat-title-row">
            <h1>3322 Chatroom</h1>
            <button id="logout-btn" type="button">Logout</button>
        </div>

        <div id="chat-window" class="chat-window"></div>
        <div id="chat-status" class="chat-status"></div>

        <div class="chat-input-row">
            <textarea id="chat-input" rows="3" maxlength="250"></textarea>
            <button id="send-btn" type="button">SEND</button>
        </div>
    </div>

    <script>
        window.currentUser = <?= json_encode($_SESSION['username']) ?>;
    </script>
    <script src="chat.js"></script>
</body>
</html>
