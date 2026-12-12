<?php
session_start();
header('Content-Type: application/json');
require_once '../config/koneksi.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $kategori = mysqli_real_escape_string($conn, $_GET['kategori'] ?? 'Semua');
    $search   = mysqli_real_escape_string($conn, $_GET['search'] ?? '');

    $qKat = mysqli_query($conn, "SELECT * FROM kategori ORDER BY id_kategori ASC");
    $kategoriList = [];
    while ($k = mysqli_fetch_assoc($qKat)) {
        $kategoriList[] = $k;
    }

    $sql = "SELECT p.*, COALESCE(k.nama_kategori, 'Umum') AS nama_kategori
            FROM produk p
            LEFT JOIN kategori k ON p.id_kategori = k.id_kategori
            WHERE 1=1";

    if ($kategori !== 'Semua' && $kategori !== 'Semua Menu' && $kategori !== 'Semua Produk') {
        $sql .= " AND k.nama_kategori = '$kategori'";
    }
    if (!empty($search)) {
        $sql .= " AND (p.nama_produk LIKE '%$search%' OR p.sku LIKE '%$search%')";
    }
    $sql .= " ORDER BY p.id_produk ASC";

    $res  = mysqli_query($conn, $sql);
    $data = [];
    while ($row = mysqli_fetch_assoc($res)) {
        $data[] = $row;
    }

    $qAll = mysqli_query($conn, "SELECT harga_jual, stok, batas_menipis FROM produk");
    $total_produk = 0;
    $stok_menipis = 0;
    $stok_habis   = 0;
    $nilai_stok   = 0;

    while ($r = mysqli_fetch_assoc($qAll)) {
        $total_produk++;
        $stok  = (int)$r['stok'];
        $batas = (int)($r['batas_menipis'] > 0 ? $r['batas_menipis'] : 10);
        $nilai_stok += ((float)$r['harga_jual'] * $stok);

        if ($stok === 0) {
            $stok_habis++;
        } elseif ($stok <= $batas) {
            $stok_menipis++;
        }
    }

    echo json_encode([
        'status'   => 'success',
        'data'     => $data,
        'kategori' => $kategoriList,
        'summary'  => [
            'total_produk' => $total_produk,
            'stok_menipis' => $stok_menipis,
            'stok_habis'   => $stok_habis,
            'nilai_stok'   => $nilai_stok
        ]
    ]);
} elseif ($method === 'POST') {
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (!empty($_POST)) {
        $input = $_POST;
    } elseif (stripos($contentType, 'application/json') !== false) {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
    } else {
        $rawBody = file_get_contents('php://input');
        $decoded = json_decode($rawBody, true);
        $input = is_array($decoded) ? $decoded : $_POST;
    }

    $action      = $input['action'] ?? 'create';
    $id_pengguna = (int)($_SESSION['user']['id_pengguna'] ?? 1);

    if ($action === 'create') {
        $sku           = mysqli_real_escape_string($conn, trim($input['sku'] ?? ''));
        $nama          = mysqli_real_escape_string($conn, trim($input['nama_produk'] ?? ''));
        $nama_kat      = mysqli_real_escape_string($conn, trim($input['kategori'] ?? 'Kopi'));
        $harga_modal   = (float)($input['harga_modal'] ?? 0);
        $harga_jual    = (float)($input['harga'] ?? 0);
        $stok          = (int)($input['stok'] ?? 0);
        $stok_maks     = (int)($input['stok_maks'] ?? 50);
        $batas_menipis = (int)($input['batas_menipis'] ?? 5);

        $cekKat = mysqli_query($conn, "SELECT id_kategori FROM kategori WHERE nama_kategori = '$nama_kat' LIMIT 1");
        if ($rowKat = mysqli_fetch_assoc($cekKat)) {
            $id_kategori = (int)$rowKat['id_kategori'];
        } else {
            mysqli_query($conn, "INSERT INTO kategori (nama_kategori) VALUES ('$nama_kat')");
            $id_kategori = (int)mysqli_insert_id($conn);
        }

        if ($harga_modal <= 0) {
            $harga_modal = round($harga_jual * 0.6, 2);
        }

        $q = "INSERT INTO produk (id_kategori, sku, nama_produk, harga_modal, harga_jual, stok, stok_maks, batas_menipis)
              VALUES ($id_kategori, '$sku', '$nama', $harga_modal, $harga_jual, $stok, $stok_maks, $batas_menipis)";

        if (mysqli_query($conn, $q)) {
            $id_produk = (int)mysqli_insert_id($conn);
            if ($stok > 0) {
                mysqli_query($conn, "INSERT INTO mutasi_stok (id_produk, id_pengguna, jenis, jumlah, stok_akhir, keterangan)
                                     VALUES ($id_produk, $id_pengguna, 'Masuk', $stok, $stok, 'Stok awal produk baru')");
            }
            echo json_encode(['status' => 'success', 'message' => 'Produk berhasil ditambahkan']);
        } else {
            echo json_encode(['status' => 'error', 'message' => mysqli_error($conn)]);
        }
    } elseif ($action === 'update') {
        $id_produk     = (int)($input['id_produk'] ?? 0);
        $sku           = mysqli_real_escape_string($conn, trim($input['sku'] ?? ''));
        $nama          = mysqli_real_escape_string($conn, trim($input['nama_produk'] ?? ''));
        $nama_kat      = mysqli_real_escape_string($conn, trim($input['kategori'] ?? 'Kopi'));
        $harga_modal   = (float)($input['harga_modal'] ?? 0);
        $harga_jual    = (float)($input['harga'] ?? 0);
        $stok          = (int)($input['stok'] ?? 0);
        $stok_maks     = (int)($input['stok_maks'] ?? 50);
        $batas_menipis = (int)($input['batas_menipis'] ?? 5);

        if ($id_produk <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'ID produk tidak valid']);
            exit;
        }

        $cekKat = mysqli_query($conn, "SELECT id_kategori FROM kategori WHERE nama_kategori = '$nama_kat' LIMIT 1");
        if ($rowKat = mysqli_fetch_assoc($cekKat)) {
            $id_kategori = (int)$rowKat['id_kategori'];
        } else {
            mysqli_query($conn, "INSERT INTO kategori (nama_kategori) VALUES ('$nama_kat')");
            $id_kategori = (int)mysqli_insert_id($conn);
        }

        $q = "UPDATE produk
              SET id_kategori = $id_kategori, sku = '$sku', nama_produk = '$nama',
                  harga_modal = $harga_modal, harga_jual = $harga_jual,
                  stok = $stok, stok_maks = $stok_maks, batas_menipis = $batas_menipis
              WHERE id_produk = $id_produk";

        if (mysqli_query($conn, $q)) {
            mysqli_query($conn, "INSERT INTO mutasi_stok (id_produk, id_pengguna, jenis, jumlah, stok_akhir, keterangan)
                                 VALUES ($id_produk, $id_pengguna, 'Penyesuaian', $stok, $stok, 'Update data produk oleh kasir')");
            echo json_encode(['status' => 'success', 'message' => 'Produk berhasil diperbarui']);
        } else {
            echo json_encode(['status' => 'error', 'message' => mysqli_error($conn)]);
        }
    } elseif ($action === 'add_stock') {
        $id_produk = (int)($input['id_produk'] ?? 0);
        $tambah    = (int)($input['jumlah'] ?? 0);

        if ($tambah <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'Jumlah stok harus lebih dari 0']);
            exit;
        }

        mysqli_query($conn, "UPDATE produk SET stok = stok + $tambah WHERE id_produk = $id_produk");
        $row        = mysqli_fetch_assoc(mysqli_query($conn, "SELECT stok FROM produk WHERE id_produk = $id_produk"));
        $stok_akhir = (int)($row['stok'] ?? 0);

        mysqli_query($conn, "INSERT INTO mutasi_stok (id_produk, id_pengguna, jenis, jumlah, stok_akhir, keterangan)
                             VALUES ($id_produk, $id_pengguna, 'Masuk', $tambah, $stok_akhir, 'Restock manual oleh kasir')");

        echo json_encode(['status' => 'success', 'message' => 'Stok berhasil ditambahkan']);
    } elseif ($action === 'delete') {
        $id_produk = (int)($input['id_produk'] ?? 0);
        mysqli_query($conn, "DELETE FROM mutasi_stok WHERE id_produk = $id_produk");
        mysqli_query($conn, "DELETE FROM produk WHERE id_produk = $id_produk");
        echo json_encode(['status' => 'success', 'message' => 'Produk dihapus']);
    }
}
?>