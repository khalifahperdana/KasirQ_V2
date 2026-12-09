<?php
header('Content-Type: application/json');
require_once '../config/koneksi.php';

$qSum = mysqli_query($conn, "SELECT COUNT(*) AS jumlah_trx, COALESCE(SUM(total_bayar), 0) AS total_pendapatan
                       FROM transaksi WHERE status_transaksi = 'Selesai'");
$sum  = mysqli_fetch_assoc($qSum);
$rata = (int)$sum['jumlah_trx'] > 0 ? ((float)$sum['total_pendapatan'] / (int)$sum['jumlah_trx']) : 0;

$qChart = mysqli_query($conn, "SELECT DATE_FORMAT(waktu_transaksi, '%d %b') AS tanggal,
                               COALESCE(SUM(total_bayar), 0) AS omzet
                               FROM transaksi
                               WHERE status_transaksi = 'Selesai'
                               GROUP BY DATE(waktu_transaksi), DATE_FORMAT(waktu_transaksi, '%d %b')
                               ORDER BY DATE(waktu_transaksi) ASC
                               LIMIT 14");
$chartLabels = [];
$chartValues = [];
while ($c = mysqli_fetch_assoc($qChart)) {
    $chartLabels[] = $c['tanggal'];
    $chartValues[] = (float)$c['omzet'];
}

$qTop = mysqli_query($conn, "SELECT p.nama_produk,
                             COALESCE(SUM(d.qty), 0) AS terjual,
                             COALESCE(SUM(d.subtotal_item), 0) AS pendapatan
                             FROM detail_transaksi d
                             JOIN transaksi t ON d.id_transaksi = t.id_transaksi
                             JOIN produk p ON d.id_produk = p.id_produk
                             WHERE t.status_transaksi = 'Selesai'
                             GROUP BY d.id_produk, p.nama_produk
                             ORDER BY terjual DESC, pendapatan DESC
                             LIMIT 5");
$topProducts = [];
while ($tp = mysqli_fetch_assoc($qTop)) {
    $topProducts[] = $tp;
}

echo json_encode([
    'status'  => 'success',
    'summary' => [
        'total_pendapatan' => (float)$sum['total_pendapatan'],
        'jumlah_trx'       => (int)$sum['jumlah_trx'],
        'rata_rata'        => round($rata)
    ],
    'chart'        => ['labels' => $chartLabels, 'values' => $chartValues],
    'top_products' => $topProducts
]);
?>