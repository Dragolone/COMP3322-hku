<?php
session_start();

function get_db() {
    $host = 'localhost';
    $dbname = 'db3322';
    $user = 'root';
    $pass = 'root';
    static $pdo = null;

    if ($pdo === null) {
        $dsn = "mysql:host=$host;dbname=$dbname;charset=utf8mb4";
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
    }
    return $pdo;
}

function end_session() {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
}

function reject_401() {
    http_response_code(401);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

if (!isset($_SESSION['useremail'], $_SESSION['username'])) {
    reject_401();
}

if (isset($_SESSION['last_message_time']) && time() - $_SESSION['last_message_time'] > 120) {
    end_session();
    reject_401();
}

header('Content-Type: application/json; charset=UTF-8');
$db = get_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $since = isset($_GET['since']) ? (int)$_GET['since'] : (time() - 3600) * 1000;
    $minTime = (time() - 3600) * 1000;
    if ($since < $minTime) {
        $since = $minTime;
    }

    $stmt = $db->prepare('SELECT msgid, time, message, person FROM message WHERE time > ? ORDER BY time ASC, msgid ASC');
    $stmt->execute([$since]);
    echo json_encode(['messages' => $stmt->fetchAll()]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $message = trim($_POST['message'] ?? '');

    if ($message === '') {
        echo json_encode(['ok' => false, 'error' => 'Empty message']);
        exit;
    }

    if (mb_strlen($message) > 250) {
        $message = mb_substr($message, 0, 250);
    }

    $time = (int)round(microtime(true) * 1000);
    $stmt = $db->prepare('INSERT INTO message (time, message, person) VALUES (?, ?, ?)');
    $stmt->execute([$time, $message, $_SESSION['username']]);
    $_SESSION['last_message_time'] = time();

    echo json_encode([
        'ok' => true,
        'message' => [
            'msgid' => (int)$db->lastInsertId(),
            'time' => $time,
            'message' => $message,
            'person' => $_SESSION['username']
        ]
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
