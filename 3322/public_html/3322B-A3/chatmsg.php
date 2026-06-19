<?php
session_start();

function db_connect() {
    static $db = null;
    if ($db !== null) {
        return $db;
    }

    mysqli_report(MYSQLI_REPORT_OFF);

    $dbname = getenv('MYSQL_DATABASE') ?: 'db3322';

    $credentialSets = [];
    if (getenv('MYSQL_USER') !== false || getenv('MYSQL_PASSWORD') !== false) {
        $credentialSets[] = [getenv('MYSQL_USER') ?: 'dummy', getenv('MYSQL_PASSWORD') ?: 'c3322b'];
    }
    $credentialSets[] = ['dummy', 'c3322b'];
    $credentialSets[] = ['root', 'root3322'];
    $credentialSets[] = ['root', 'root'];
    $credentialSets[] = ['root', ''];

    $hosts = [];
    if (getenv('MYSQL_HOST')) { $hosts[] = getenv('MYSQL_HOST'); }
    $hosts = array_merge($hosts, ['c3322-db', 'mydb', 'db', 'mysql', '127.0.0.1', 'localhost']);
    $hosts = array_values(array_unique(array_filter($hosts)));

    foreach ($credentialSets as $credential) {
        [$user, $pass] = $credential;
        foreach ($hosts as $host) {
            $conn = @new mysqli($host, $user, $pass, $dbname);
            if (!$conn->connect_errno) {
                $conn->set_charset('utf8mb4');
                $db = $conn;
                return $db;
            }
        }
    }

    http_response_code(500);
    die(json_encode(['error' => 'Database connection failed.']));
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
$db = db_connect();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $since = isset($_GET['since']) ? (int)$_GET['since'] : (time() - 3600) * 1000;
    $minTime = (time() - 3600) * 1000;
    if ($since < $minTime) {
        $since = $minTime;
    }

    $stmt = $db->prepare('SELECT msgid, time, message, person FROM message WHERE time > ? ORDER BY time ASC, msgid ASC');
    $stmt->bind_param('i', $since);
    $stmt->execute();
    $result = $stmt->get_result();

    $messages = [];
    while ($row = $result->fetch_assoc()) {
        $row['msgid'] = (int)$row['msgid'];
        $row['time'] = (int)$row['time'];
        $messages[] = $row;
    }
    $stmt->close();

    echo json_encode(['messages' => $messages]);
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

    $time = (int) round(microtime(true) * 1000);
    $person = $_SESSION['username'];

    $stmt = $db->prepare('INSERT INTO message (time, message, person) VALUES (?, ?, ?)');
    $stmt->bind_param('iss', $time, $message, $person);
    $stmt->execute();
    $msgid = $db->insert_id;
    $stmt->close();

    $_SESSION['last_message_time'] = time();

    echo json_encode([
        'ok' => true,
        'message' => [
            'msgid' => (int)$msgid,
            'time' => $time,
            'message' => $message,
            'person' => $person
        ]
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
