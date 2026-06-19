<?php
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

header('Content-Type: application/json; charset=UTF-8');

$email = trim($_GET['user'] ?? '');
if ($email === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Missing user']);
    exit;
}

$db = db_connect();
$stmt = $db->prepare('SELECT id FROM account WHERE useremail = ?');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
$exists = $stmt->num_rows > 0;
$stmt->close();

echo json_encode(['exists' => $exists]);
