<?php
header('Content-Type: application/json');
require_once '../config/koneksi.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $tier   = mysqli_real_escape_string($conn, $_GET['tier'] ?? 'Semua');
    $search = mysqli_real_escape_string($conn, $_GET['search'] ?? '');

    $sql = "SELECT * FROM pelanggan WHERE 1=1";
    if ($tier !== 'Semua') {
        $sql .= " AND level_member = '$tier'";
    }
    if (!empty($search)) {
        $sql .= " AND (nama_pelanggan LIKE '%$search%' OR no_hp LIKE '%$search%')";
    }
    $sql .= " ORDER BY id_pelanggan ASC";

    $res  = mysqli_query($conn, $sql);
    $data = [];
    while ($row = mysqli_fetch_assoc($res)) {
        $data[] = $row;
    }

    $qSum = mysqli_fetch_assoc(mysqli_query($conn, "SELECT
        COUNT(*) AS total_pelanggan,
        SUM(CASE WHEN level_member IN ('Gold', 'Silver') THEN 1 ELSE 0 END) AS member_aktif
        FROM pelanggan WHERE id_pelanggan != 1"));

    echo json_encode([
        'status'  => 'success',
        'data'    => $data,
        'summary' => [
            'total_pelanggan' => (int)($qSum['total_pelanggan'] ?? 0),
            'member_aktif'    => (int)($qSum['member_aktif'] ?? 0)
        ]
    ]);
} elseif ($method === 'POST') {
    $input  = json_decode(file_get_contents('php://input'), true) ?? [];
    $action = $input['action'] ?? 'create';

    if ($action === 'create') {
        $nama  = mysqli_real_escape_string($conn, trim($input['nama_pelanggan'] ?? ''));
        $hp    = mysqli_real_escape_string($conn, trim($input['no_hp'] ?? ''));
        $email = mysqli_real_escape_string($conn, trim($input['email'] ?? '-'));
        $tier  = mysqli_real_escape_string($conn, trim($input['tier'] ?? 'Reguler'));

        $q = "INSERT INTO pelanggan (nama_pelanggan, no_hp, email, level_member, poin, total_transaksi, total_belanja)
              VALUES ('$nama', '$hp', '$email', '$tier', 0, 0, 0.00)";
        if (mysqli_query($conn, $q)) {
            echo json_encode(['status' => 'success', 'message' => 'Pelanggan berhasil ditambahkan']);
        } else {
            echo json_encode(['status' => 'error', 'message' => mysqli_error($conn)]);
        }
    } elseif ($action === 'update') {
        $id    = (int)($input['id_pelanggan'] ?? 0);
        $nama  = mysqli_real_escape_string($conn, trim($input['nama_pelanggan'] ?? ''));
        $hp    = mysqli_real_escape_string($conn, trim($input['no_hp'] ?? ''));
        $email = mysqli_real_escape_string($conn, trim($input['email'] ?? '-'));
        $tier  = mysqli_real_escape_string($conn, trim($input['tier'] ?? 'Reguler'));

        $q = "UPDATE pelanggan
              SET nama_pelanggan = '$nama', no_hp = '$hp', email = '$email', level_member = '$tier'
              WHERE id_pelanggan = $id";
        if (mysqli_query($conn, $q)) {
            echo json_encode(['status' => 'success', 'message' => 'Data pelanggan diperbarui']);
        } else {
            echo json_encode(['status' => 'error', 'message' => mysqli_error($conn)]);
        }
    } elseif ($action === 'delete') {
        $id = (int)($input['id_pelanggan'] ?? 0);
        if ($id === 1) {
            echo json_encode(['status' => 'error', 'message' => 'Pelanggan Umum bawaan tidak dapat dihapus']);
            exit;
        }
        mysqli_query($conn, "DELETE FROM pelanggan WHERE id_pelanggan = $id");
        echo json_encode(['status' => 'success', 'message' => 'Pelanggan dihapus']);
    }
}
?>