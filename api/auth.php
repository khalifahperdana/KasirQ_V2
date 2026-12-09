<?php
session_start();
header('Content-Type: application/json');
require_once '../config/koneksi.php';

$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $input['action'] ?? ($_GET['action'] ?? '');

if ($action === 'login') {
    $id_kasir = mysqli_real_escape_string($conn, trim($input['kode_kasir'] ?? ''));
    $password = mysqli_real_escape_string($conn, trim($input['password'] ?? ''));

    $q = mysqli_query($conn, "SELECT * FROM pengguna WHERE id_kasir = '$id_kasir' AND password = '$password' LIMIT 1");
    if ($row = mysqli_fetch_assoc($q)) {
        $_SESSION['temp_user'] = $row;
        echo json_encode([
            'status' => 'success',
            'user'   => [
                'nama'   => $row['nama_lengkap'],
                'shift'  => $row['shift'],
                'outlet' => $row['outlet']
            ]
        ]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'ID Kasir atau Password salah!']);
    }
} elseif ($action === 'verify_pin') {
    $pin = trim($input['pin'] ?? '');
    if (isset($_SESSION['temp_user']) && (string)$_SESSION['temp_user']['pin'] === $pin) {
        $_SESSION['user'] = $_SESSION['temp_user'];
        unset($_SESSION['temp_user']);
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'PIN 6 digit tidak valid!']);
    }
} elseif ($action === 'me') {
    if (!empty($_SESSION['user'])) {
        $u = $_SESSION['user'];
        echo json_encode([
            'status' => 'success',
            'user'   => [
                'id_pengguna' => $u['id_pengguna'] ?? 1,
                'id_kasir'    => $u['id_kasir'] ?? 'KSR-001',
                'nama'        => $u['nama_lengkap'] ?? 'Kasir',
                'role'        => $u['role'] ?? 'kasir',
                'shift'       => $u['shift'] ?? 'Shift Pagi',
                'outlet'      => $u['outlet'] ?? 'Outlet Sudirman'
            ]
        ]);
    } else {
        echo json_encode(['status' => 'unauthorized', 'message' => 'Belum login']);
    }
} elseif ($action === 'logout') {
    session_unset();
    session_destroy();
    echo json_encode(['status' => 'success']);
}
?>