<?php
session_start();
header('Content-Type: application/json');
require_once '../config/koneksi.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (isset($_GET['detail_id'])) {
        $id_trx = (int)$_GET['detail_id'];
        $trx    = mysqli_fetch_assoc(mysqli_query($conn, "SELECT t.*,
                                                          COALESCE(p.nama_pelanggan, 'Pelanggan Umum') AS nama_pelanggan,
                                                          COALESCE(u.nama_lengkap, 'Kasir') AS nama_kasir,
                                                          COALESCE(u.shift, '') AS shift_kasir
                                                          FROM transaksi t
                                                          LEFT JOIN pelanggan p ON t.id_pelanggan = p.id_pelanggan
                                                          LEFT JOIN pengguna u ON t.id_pengguna = u.id_pengguna
                                                          WHERE t.id_transaksi = $id_trx"));
        $resDet = mysqli_query($conn, "SELECT d.*, pr.nama_produk
                                     FROM detail_transaksi d
                                     JOIN produk pr ON d.id_produk = pr.id_produk
                                     WHERE d.id_transaksi = $id_trx");
        $items = [];
        while ($d = mysqli_fetch_assoc($resDet)) {
            $items[] = $d;
        }
        echo json_encode(['status' => 'success', 'transaksi' => $trx, 'items' => $items]);
        exit;
    }

   $status = mysqli_real_escape_string($conn, $_GET['status'] ?? 'Semua');
    $kasir  = trim($_GET['kasir'] ?? 'Semua');
    $search = mysqli_real_escape_string($conn, $_GET['search'] ?? '');

    $where = " WHERE 1=1";
    if ($status !== 'Semua' && $status !== '') {
        $where .= " AND t.status_transaksi = '$status'";
    }
    if ($kasir !== 'Semua' && $kasir !== '') {
        $where .= " AND t.id_pengguna = " . (int)$kasir;
    }
    if ($search !== '') {
        $where .= " AND (t.no_order LIKE '%$search%' OR p.nama_pelanggan LIKE '%$search%' OR u.nama_lengkap LIKE '%$search%')";
    }

    $sql = "SELECT t.*,
                   COALESCE(p.nama_pelanggan, 'Pelanggan Umum') AS nama_pelanggan,
                   COALESCE(u.nama_lengkap, 'Kasir') AS nama_kasir
            FROM transaksi t
            LEFT JOIN pelanggan p ON t.id_pelanggan = p.id_pelanggan
            LEFT JOIN pengguna u ON t.id_pengguna = u.id_pengguna
            $where
            ORDER BY t.id_transaksi DESC";

    $res  = mysqli_query($conn, $sql);
    $data = [];
    if ($res) {
        while ($row = mysqli_fetch_assoc($res)) {
            $data[] = $row;
        }
    }

    $qKasir = mysqli_query($conn, "SELECT t.id_pengguna,
                                          COALESCE(u.nama_lengkap, 'Kasir') AS nama_lengkap,
                                          COUNT(*) AS jumlah_trx
                                   FROM transaksi t
                                   LEFT JOIN pengguna u ON t.id_pengguna = u.id_pengguna
                                   WHERE t.id_pengguna IS NOT NULL
                                   GROUP BY t.id_pengguna, u.nama_lengkap
                                   ORDER BY nama_lengkap ASC");
    $kasirList = [];
    if ($qKasir) {
        while ($k = mysqli_fetch_assoc($qKasir)) {
            $kasirList[] = [
                'id_pengguna'  => (int)$k['id_pengguna'],
                'nama_lengkap' => $k['nama_lengkap'],
                'jumlah_trx'   => (int)$k['jumlah_trx']
            ];
        }
    }

    $whereSum = " WHERE status_transaksi = 'Selesai'";
    if ($kasir !== 'Semua' && $kasir !== '') {
        $whereSum .= " AND id_pengguna = " . (int)$kasir;
    }

    $qSum = mysqli_query($conn, "SELECT COUNT(*) AS total_trx, COALESCE(SUM(total_bayar), 0) AS total_penjualan
                           FROM transaksi $whereSum");
    $sum  = $qSum ? mysqli_fetch_assoc($qSum) : ['total_trx' => 0, 'total_penjualan' => 0];
    $rata = (int)$sum['total_trx'] > 0 ? ((float)$sum['total_penjualan'] / (int)$sum['total_trx']) : 0;

    echo json_encode([
        'status'     => 'success',
        'data'       => $data,
        'kasir_list' => $kasirList,
        'summary'    => [
            'total_trx'       => (int)$sum['total_trx'],
            'total_penjualan' => (float)$sum['total_penjualan'],
            'rata_rata'       => round($rata)
        ]
    ]);
    
} elseif ($method === 'POST') {
    $input  = json_decode(file_get_contents('php://input'), true) ?? [];
    $action = $input['action'] ?? 'checkout';

    if ($action === 'checkout') {
        $id_pengguna    = (int)($_SESSION['user']['id_pengguna'] ?? 1);
        $id_trx_ditahan = !empty($input['id_transaksi_ditahan']) ? (int)$input['id_transaksi_ditahan'] : 0;
        $id_pelanggan   = !empty($input['id_pelanggan']) ? (int)$input['id_pelanggan'] : 1;
        $nomor_meja     = mysqli_real_escape_string($conn, trim($input['nomor_meja'] ?? '05'));
        $tipe           = mysqli_real_escape_string($conn, $input['tipe_pesanan'] ?? 'Dine In');
        $metode         = mysqli_real_escape_string($conn, $input['metode_pembayaran'] ?? 'Tunai');
        $jenis_kartu    = mysqli_real_escape_string($conn, $input['jenis_kartu'] ?? '');
        $kartu_4        = mysqli_real_escape_string($conn, preg_replace('/\D/', '', substr($input['kartu_4_digit'] ?? '', -4)));
        $subtotal       = (float)($input['subtotal'] ?? 0);
        $diskon         = (float)($input['diskon'] ?? 0);
        $pajak_ppn      = (float)($input['pajak'] ?? 0);
        $total_bayar    = (float)($input['total_bayar'] ?? 0);
        $uang_terima    = (float)($input['uang_diterima'] ?? 0);
        $kembalian      = (float)($input['kembalian'] ?? 0);
        $status_trx     = mysqli_real_escape_string($conn, $input['status'] ?? 'Selesai');
        $items          = $input['items'] ?? [];

        if (empty($items)) {
            echo json_encode(['status' => 'error', 'message' => 'Keranjang belanja kosong!']);
            exit;
        }

        foreach ($items as $item) {
            $id_p = (int)$item['id_produk'];
            $qty  = (int)$item['qty'];
            $cek  = mysqli_fetch_assoc(mysqli_query($conn, "SELECT nama_produk, stok FROM produk WHERE id_produk = $id_p"));
            if (!$cek || (int)$cek['stok'] < $qty) {
                $namaProduk = $cek['nama_produk'] ?? 'Produk';
                echo json_encode(['status' => 'error', 'message' => "Stok $namaProduk tidak mencukupi!"]);
                exit;
            }
        }

        $status_bayar = ($status_trx === 'Selesai') ? 'Lunas' : 'Belum Lunas';

        $ditahanRow = null;
        if ($id_trx_ditahan > 0) {
            $qCheckDitahan = mysqli_query(
                $conn,
                "SELECT id_transaksi, no_order FROM transaksi WHERE id_transaksi = $id_trx_ditahan AND status_transaksi = 'Ditahan' LIMIT 1"
            );
            $ditahanRow = mysqli_fetch_assoc($qCheckDitahan);
        }

        mysqli_begin_transaction($conn);
        try {
            if ($ditahanRow) {
                $id_transaksi = (int)$ditahanRow['id_transaksi'];
                $no_order     = $ditahanRow['no_order'];

                $qUpdateTrx = "UPDATE transaksi SET
                                id_pengguna = $id_pengguna,
                                id_pelanggan = $id_pelanggan,
                                nomor_meja = '$nomor_meja',
                                tipe_pesanan = '$tipe',
                                metode_pembayaran = '$metode',
                                subtotal = $subtotal,
                                diskon = $diskon,
                                pajak_ppn = $pajak_ppn,
                                total_bayar = $total_bayar,
                                uang_diterima = $uang_terima,
                                kembalian = $kembalian,
                                jenis_kartu = '$jenis_kartu',
                                kartu_4_digit = '$kartu_4',
                                status_pembayaran = '$status_bayar',
                                status_transaksi = '$status_trx',
                                waktu_transaksi = NOW()
                               WHERE id_transaksi = $id_transaksi";
                if (!mysqli_query($conn, $qUpdateTrx)) {
                    throw new Exception(mysqli_error($conn));
                }

                if (!mysqli_query($conn, "DELETE FROM detail_transaksi WHERE id_transaksi = $id_transaksi")) {
                    throw new Exception(mysqli_error($conn));
                }
            } else {
                $qLast = mysqli_fetch_assoc(mysqli_query(
                    $conn,
                    "SELECT COALESCE(MAX(CAST(SUBSTRING(no_order, 2) AS UNSIGNED)), 0) + 1 AS next_num FROM transaksi"
                ));
                $nextNum  = (int)($qLast['next_num'] ?? 1);
                $no_order = "#" . str_pad((string)$nextNum, 4, "0", STR_PAD_LEFT);

                while (mysqli_num_rows(mysqli_query($conn, "SELECT 1 FROM transaksi WHERE no_order = '" . mysqli_real_escape_string($conn, $no_order) . "' LIMIT 1")) > 0) {
                    $nextNum++;
                    $no_order = "#" . str_pad((string)$nextNum, 4, "0", STR_PAD_LEFT);
                }

                $qTrx = "INSERT INTO transaksi (
                            no_order, id_pengguna, id_pelanggan, nomor_meja, tipe_pesanan,
                            metode_pembayaran, subtotal, diskon, pajak_ppn, total_bayar,
                            uang_diterima, kembalian, jenis_kartu, kartu_4_digit,
                            status_pembayaran, status_transaksi, waktu_transaksi
                         ) VALUES (
                            '$no_order', $id_pengguna, $id_pelanggan, '$nomor_meja', '$tipe',
                            '$metode', $subtotal, $diskon, $pajak_ppn, $total_bayar,
                            $uang_terima, $kembalian, '$jenis_kartu', '$kartu_4',
                            '$status_bayar', '$status_trx', NOW()
                         )";

                if (!mysqli_query($conn, $qTrx)) {
                    throw new Exception(mysqli_error($conn));
                }
                $id_transaksi = (int)mysqli_insert_id($conn);
            }

            foreach ($items as $item) {
                $id_p     = (int)$item['id_produk'];
                $qty      = (int)$item['qty'];
                $harga    = (float)$item['harga'];
                $catatan  = mysqli_real_escape_string($conn, $item['catatan'] ?? '');
                $sub_item = $qty * $harga;

                mysqli_query($conn, "INSERT INTO detail_transaksi (id_transaksi, id_produk, qty, harga_satuan, catatan, subtotal_item)
                                     VALUES ($id_transaksi, $id_p, $qty, $harga, '$catatan', $sub_item)");

                if ($status_trx === 'Selesai') {
                    mysqli_query($conn, "UPDATE produk SET stok = stok - $qty WHERE id_produk = $id_p");
                    $stRow      = mysqli_fetch_assoc(mysqli_query($conn, "SELECT stok FROM produk WHERE id_produk = $id_p"));
                    $stok_akhir = (int)($stRow['stok'] ?? 0);

                    mysqli_query($conn, "INSERT INTO mutasi_stok (id_produk, id_pengguna, jenis, jumlah, stok_akhir, keterangan)
                                         VALUES ($id_p, $id_pengguna, 'Keluar', $qty, $stok_akhir, 'Penjualan order $no_order')");
                }
            }

            if ($status_trx === 'Selesai') {
                $poin_baru = (int)floor($total_bayar / 1000);
                mysqli_query($conn, "UPDATE pelanggan
                                     SET poin = poin + $poin_baru,
                                         total_transaksi = total_transaksi + 1,
                                         total_belanja = total_belanja + $total_bayar,
                                         terakhir_transaksi = CURDATE()
                                     WHERE id_pelanggan = $id_pelanggan");
            }

            mysqli_commit($conn);
            echo json_encode([
                'status'      => 'success',
                'no_order'    => $no_order,
                'waktu'       => date('d M Y · H:i'),
                'total_bayar' => $total_bayar,
                'kembalian'   => $kembalian,
                'metode'      => $metode
            ]);
        } catch (Exception $e) {
            mysqli_rollback($conn);
            echo json_encode(['status' => 'error', 'message' => 'Transaksi gagal: ' . $e->getMessage()]);
        }
    } elseif ($action === 'cancel') {
        $id = (int)($input['id_transaksi'] ?? 0);
        mysqli_query($conn, "UPDATE transaksi SET status_transaksi = 'Dibatalkan', status_pembayaran = 'Batal' WHERE id_transaksi = $id");
        echo json_encode(['status' => 'success', 'message' => 'Transaksi dibatalkan']);
    } elseif ($action === 'delete_ditahan' || $action === 'cancel_ditahan') {
        $id = (int)($input['id_transaksi'] ?? 0);
        if ($id <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'ID transaksi tidak valid']);
            exit;
        }

        $cek = mysqli_fetch_assoc(mysqli_query(
            $conn,
            "SELECT id_transaksi, no_order FROM transaksi WHERE id_transaksi = $id AND status_transaksi = 'Ditahan' LIMIT 1"
        ));
        if (!$cek) {
            echo json_encode(['status' => 'error', 'message' => 'Pesanan ditahan tidak ditemukan atau sudah diproses']);
            exit;
        }

        $q = "UPDATE transaksi
              SET status_transaksi = 'Dibatalkan', status_pembayaran = 'Batal'
              WHERE id_transaksi = $id AND status_transaksi = 'Ditahan'";
        if (mysqli_query($conn, $q)) {
            echo json_encode([
                'status'  => 'success',
                'message' => 'Pesanan ' . $cek['no_order'] . ' dipindahkan ke riwayat Dibatalkan'
            ]);
        } else {
            echo json_encode(['status' => 'error', 'message' => mysqli_error($conn)]);
        }
    }
}
?>