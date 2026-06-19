<?php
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

function valid_connect_email($email) {
    return preg_match('/^[A-Za-z0-9._%+-]+@connect\.hku\.hk$/', $email) === 1;
}

header('Content-Type: application/json; charset=UTF-8');

$email = trim($_GET['user'] ?? '');
if ($email === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Missing user']);
    exit;
}

$db = get_db();
$stmt = $db->prepare('SELECT id FROM account WHERE useremail = ?');
$stmt->execute([$email]);
$exists = $stmt->fetch() ? true : false;

echo json_encode([
    'exists' => $exists,
    'validDomain' => valid_connect_email($email)
]);
