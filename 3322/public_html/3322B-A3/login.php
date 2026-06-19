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
    die('Database connection failed.');
}

function valid_connect_email($email) {
    return preg_match('/^[A-Za-z0-9._%+-]+@connect\.hku\.hk$/', $email) === 1;
}

function username_from_email($email) {
    $pos = strpos($email, '@');
    return $pos === false ? $email : substr($email, 0, $pos);
}

function h($text) {
    return htmlspecialchars((string)$text, ENT_QUOTES, 'UTF-8');
}

function create_tables() {
    $db = db_connect();

    $sql1 = "CREATE TABLE IF NOT EXISTS account (
        id SMALLINT NOT NULL AUTO_INCREMENT,
        useremail VARCHAR(60) NOT NULL,
        password VARCHAR(255) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_useremail (useremail)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $sql2 = "CREATE TABLE IF NOT EXISTS message (
        msgid INT NOT NULL AUTO_INCREMENT,
        time BIGINT NOT NULL,
        message VARCHAR(250) NOT NULL,
        person VARCHAR(20) NOT NULL,
        PRIMARY KEY (msgid)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $db->query($sql1);
    $db->query($sql2);
}

function end_session() {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
}

create_tables();

if (isset($_SESSION['useremail']) && (!isset($_GET['action']) || $_GET['action'] !== 'signout')) {
    header('Location: chat.php');
    exit;
}

if (isset($_GET['action']) && $_GET['action'] === 'signout') {
    end_session();
    header('Location: login.php');
    exit;
}

$showForm = 'login';
$loginMessage = '';
$registerMessage = '';
$loginUser = '';
$registerUser = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $type = $_POST['type'] ?? '';
    $email = trim($_POST['user'] ?? '');
    $password = $_POST['password'] ?? '';
    $confirm = $_POST['confirm'] ?? '';
    $db = db_connect();

    if ($type === 'login') {
        $showForm = 'login';
        $loginUser = $email;

        if ($email === '' || $password === '') {
            $loginMessage = 'Please fill in all required information.';
        } elseif (!valid_connect_email($email)) {
            $loginMessage = 'Please enter a valid HKU @connect email address.';
        } else {
            $stmt = $db->prepare('SELECT password FROM account WHERE useremail = ?');
            $stmt->bind_param('s', $email);
            $stmt->execute();
            $stmt->bind_result($storedPassword);
            $found = $stmt->fetch();
            $stmt->close();

            if (!$found) {
                $loginMessage = 'Failed to login. Unknown user!';
            } elseif (!password_verify($password, $storedPassword)) {
                $loginMessage = 'Failed to login. Incorrect password!';
            } else {
                session_regenerate_id(true);
                $_SESSION['useremail'] = $email;
                $_SESSION['username'] = username_from_email($email);
                $_SESSION['last_message_time'] = time();
                header('Location: chat.php');
                exit;
            }
        }
    } elseif ($type === 'register') {
        $showForm = 'register';
        $registerUser = $email;

        if ($email === '' || $password === '' || $confirm === '') {
            $registerMessage = 'Please fill in all required information.';
        } elseif (!valid_connect_email($email)) {
            $registerMessage = 'Please enter a valid HKU @connect email address.';
        } elseif ($password !== $confirm) {
            $registerMessage = 'The two passwords do not match.';
        } else {
            $stmt = $db->prepare('SELECT id FROM account WHERE useremail = ?');
            $stmt->bind_param('s', $email);
            $stmt->execute();
            $stmt->store_result();
            $exists = $stmt->num_rows > 0;
            $stmt->close();

            if ($exists) {
                $showForm = 'login';
                $loginMessage = 'Registration failed. This email has already been registered.';
            } else {
                $hash = password_hash($password, PASSWORD_DEFAULT);
                $stmt = $db->prepare('INSERT INTO account (useremail, password) VALUES (?, ?)');
                $stmt->bind_param('ss', $email, $hash);
                $stmt->execute();
                $stmt->close();

                session_regenerate_id(true);
                $_SESSION['useremail'] = $email;
                $_SESSION['username'] = username_from_email($email);
                $_SESSION['last_message_time'] = time();
                header('Location: chat.php');
                exit;
            }
        }
    } else {
        $loginMessage = 'Invalid request.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3322 Chatroom</title>
    <link rel="stylesheet" href="login.css">
</head>
<body data-show-form="<?= h($showForm) ?>">
    <div class="login-page">
        <h1>3322 Chatroom</h1>

        <div id="login-panel" class="form-panel">
            <h2>Login to Chatroom</h2>
            <form id="login-form" action="login.php" method="post" novalidate>
                <input type="hidden" name="type" value="login">
                <div class="field-row">
                    <label for="login-user">Email</label>
                    <input type="email" id="login-user" name="user" value="<?= h($loginUser) ?>">
                </div>
                <div class="field-row">
                    <label for="login-password">Password</label>
                    <input type="password" id="login-password" name="password">
                </div>
                <div class="button-row">
                    <button type="submit">login</button>
                </div>
                <p class="switch-line">Click <a href="#" id="show-register">here</a> to register an account</p>
                <p id="login-message" class="message"><?= h($loginMessage) ?></p>
            </form>
        </div>

        <div id="register-panel" class="form-panel hidden">
            <h2>Register an Account</h2>
            <form id="register-form" action="login.php" method="post" novalidate>
                <input type="hidden" name="type" value="register">
                <div class="field-row">
                    <label for="register-user">Email</label>
                    <input type="email" id="register-user" name="user" value="<?= h($registerUser) ?>">
                </div>
                <div class="field-row">
                    <label for="register-password">Password</label>
                    <input type="password" id="register-password" name="password">
                </div>
                <div class="field-row">
                    <label for="register-confirm">Confirm</label>
                    <input type="password" id="register-confirm" name="confirm">
                </div>
                <div class="button-row">
                    <button type="submit">register</button>
                </div>
                <p class="switch-line">Click <a href="#" id="show-login">here</a> to login</p>
                <p id="register-message" class="message"><?= h($registerMessage) ?></p>
            </form>
        </div>
    </div>
    <script src="login.js"></script>
</body>
</html>
