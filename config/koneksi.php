<?php
$host = "localhost";
$user = "root";
$pass = "";
$db   = "kasir_cihuy";

$conn = mysqli_connect($host, $user, $pass, $db);

if (!$conn) {
    header('Content-Type: application/json');
    die(json_encode([
        'status'  => 'error',
        'message' => 'Koneksi database gagal: ' . mysqli_connect_error()
    ]));
}
mysqli_set_charset($conn, "utf8mb4");
?>