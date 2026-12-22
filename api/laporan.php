<?php
header('Content-Type: application/json');
require_once '../config/koneksi.php';

$minggu = trim($_GET['minggu'] ?? 'Semua');

// Ambil seluruh transaksi Selesai berurutan dari awal agar penomoran dimulai dari Minggu 1
$qWeekly = mysqli_query($conn, "SELECT
        DATE_FORMAT(waktu_transaksi, '%x-W%v') AS kode_minggu,
        DATE_FORMAT(DATE_SUB(DATE(waktu_transaksi), INTERVAL WEEKDAY(waktu_transaksi) DAY), '%d %b') AS awal_minggu,
        DATE_FORMAT(DATE_ADD(DATE(waktu_transaksi), INTERVAL (6 - WEEKDAY(waktu_transaksi)) DAY), '%d %b %Y') AS akhir_minggu,
        COUNT(*) AS jumlah_trx,
        COALESCE(SUM(total_bayar), 0) AS total_omzet
    FROM transaksi
    WHERE status_transaksi = 'Selesai'
    GROUP BY kode_minggu, awal_minggu, akhir_minggu
    ORDER BY kode_minggu ASC");

$groupsAsc = [];
$nomorMinggu = 1;
while ($w = mysqli_fetch_assoc($qWeekly)) {
    $jumlahTrx  = (int)$w['jumlah_trx'];
    $totalOmzet = (float)$w['total_omzet'];
    $labelKe    = "Minggu " . $nomorMinggu;
    $rentang    = $w['awal_minggu'] . " – " . $w['akhir_minggu'];

    $groupsAsc[] = [
        'kode_minggu' => $w['kode_minggu'],
        'nomor'       => $nomorMinggu,
        'judul'       => $labelKe,
        'label_chart' => $labelKe . " (" . $w['awal_minggu'] . ")",
        'rentang'     => $rentang,
        'jumlah_trx'  => $jumlahTrx,
        'total_omzet' => $totalOmzet,
        'rata_rata'   => $jumlahTrx > 0 ? round($totalOmzet / $jumlahTrx) : 0
    ];
    $nomorMinggu++;
}

// Urutan tampilan daftar rekap: terbaru di atas, tetap memakai nomor Minggu 1, 2, ...
$groupsDesc = array_reverse($groupsAsc);

$kodeMap = [];
foreach ($groupsAsc as $g) {
    $kodeMap[$g['kode_minggu']] = $g;
}

$mingguValid = ($minggu !== '' && $minggu !== 'Semua' && isset($kodeMap[$minggu])) ? $minggu : 'Semua';
$whereMinggu = '';
if ($mingguValid !== 'Semua') {
    $mingguSafe  = mysqli_real_escape_string($conn, $mingguValid);
    $whereMinggu = " AND DATE_FORMAT(waktu_transaksi, '%x-W%v') = '$mingguSafe'";
}

// Ringkasan sesuai filter minggu (atau semua)
$qSum = mysqli_query($conn, "SELECT COUNT(*) AS jumlah_trx, COALESCE(SUM(total_bayar), 0) AS total_pendapatan
                       FROM transaksi
                       WHERE status_transaksi = 'Selesai' $whereMinggu");
$sum  = mysqli_fetch_assoc($qSum);
$rata = (int)$sum['jumlah_trx'] > 0 ? ((float)$sum['total_pendapatan'] / (int)$sum['jumlah_trx']) : 0;

// Diagram batang: jika fokus 1 minggu tampilkan harian di minggu tsb, jika Semua tampilkan Minggu 1, Minggu 2, ...
$chartLabels = [];
$chartValues = [];
if ($mingguValid !== 'Semua') {
    $mingguSafe = mysqli_real_escape_string($conn, $mingguValid);
    $qDaily = mysqli_query($conn, "SELECT
            DATE_FORMAT(waktu_transaksi, '%a, %d %b') AS label_hari,
            COALESCE(SUM(total_bayar), 0) AS omzet
        FROM transaksi
        WHERE status_transaksi = 'Selesai'
          AND DATE_FORMAT(waktu_transaksi, '%x-W%v') = '$mingguSafe'
        GROUP BY DATE(waktu_transaksi), label_hari
        ORDER BY DATE(waktu_transaksi) ASC");
    while ($d = mysqli_fetch_assoc($qDaily)) {
        $chartLabels[] = $d['label_hari'];
        $chartValues[] = (float)$d['omzet'];
    }
} else {
    foreach (array_slice($groupsAsc, -12) as $g) {
        $chartLabels[] = $g['label_chart'];
        $chartValues[] = (float)$g['total_omzet'];
    }
}

// Produk terlaris sesuai filter minggu (atau semua)
$whereTop = ($mingguValid !== 'Semua')
    ? " AND DATE_FORMAT(t.waktu_transaksi, '%x-W%v') = '" . mysqli_real_escape_string($conn, $mingguValid) . "'"
    : '';

$qTop = mysqli_query($conn, "SELECT p.nama_produk,
                             COALESCE(SUM(d.qty), 0) AS terjual,
                             COALESCE(SUM(d.subtotal_item), 0) AS pendapatan
                             FROM detail_transaksi d
                             JOIN transaksi t ON d.id_transaksi = t.id_transaksi
                             JOIN produk p ON d.id_produk = p.id_produk
                             WHERE t.status_transaksi = 'Selesai' $whereTop
                             GROUP BY d.id_produk, p.nama_produk
                             ORDER BY terjual DESC, pendapatan DESC
                             LIMIT 5");
$topProducts = [];
while ($tp = mysqli_fetch_assoc($qTop)) {
    $topProducts[] = $tp;
}

echo json_encode([
    'status'        => 'success',
    'minggu'        => $mingguValid,
    'summary'       => [
        'total_pendapatan' => (float)$sum['total_pendapatan'],
        'jumlah_trx'       => (int)$sum['jumlah_trx'],
        'rata_rata'        => round($rata)
    ],
    'groups_weekly' => $groupsDesc,
    'chart'         => ['labels' => $chartLabels, 'values' => $chartValues],
    'top_products'  => $topProducts
]);