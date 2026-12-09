-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 07, 2026 at 05:41 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `kasir_cihuy`
--

-- --------------------------------------------------------

--
-- Table structure for table `detail_transaksi`
--

CREATE TABLE `detail_transaksi` (
  `id_detail` int(11) NOT NULL,
  `id_transaksi` int(11) NOT NULL,
  `id_produk` int(11) NOT NULL,
  `qty` int(11) NOT NULL,
  `harga_satuan` decimal(12,2) NOT NULL,
  `catatan` varchar(150) DEFAULT NULL,
  `subtotal_item` decimal(12,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `detail_transaksi`
--

INSERT INTO `detail_transaksi` (`id_detail`, `id_transaksi`, `id_produk`, `qty`, `harga_satuan`, `catatan`, `subtotal_item`) VALUES
(1, 1, 1, 1, 28000.00, '', 28000.00),
(2, 2, 1, 1, 28000.00, '', 28000.00),
(3, 3, 1, 1, 28000.00, '', 28000.00),
(4, 4, 1, 1, 28000.00, '', 28000.00),
(5, 5, 1, 1, 28000.00, '', 28000.00),
(6, 5, 5, 1, 15000.00, '', 15000.00),
(7, 5, 7, 2, 35000.00, '', 70000.00),
(8, 5, 12, 1, 18000.00, '', 18000.00),
(9, 6, 14, 1, 700000.00, '', 700000.00);

-- --------------------------------------------------------

--
-- Table structure for table `kategori`
--

CREATE TABLE `kategori` (
  `id_kategori` int(11) NOT NULL,
  `nama_kategori` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `kategori`
--

INSERT INTO `kategori` (`id_kategori`, `nama_kategori`) VALUES
(1, 'Kopi'),
(2, 'Non-Kopi'),
(3, 'Makanan Berat'),
(4, 'Dessert'),
(5, 'Snack');

-- --------------------------------------------------------

--
-- Table structure for table `mutasi_stok`
--

CREATE TABLE `mutasi_stok` (
  `id_mutasi` int(11) NOT NULL,
  `id_produk` int(11) NOT NULL,
  `id_pengguna` int(11) NOT NULL,
  `jenis` varchar(30) NOT NULL,
  `jumlah` int(11) NOT NULL,
  `stok_akhir` int(11) NOT NULL,
  `keterangan` varchar(200) DEFAULT NULL,
  `tanggal` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `mutasi_stok`
--

INSERT INTO `mutasi_stok` (`id_mutasi`, `id_produk`, `id_pengguna`, `jenis`, `jumlah`, `stok_akhir`, `keterangan`, `tanggal`) VALUES
(1, 1, 1, 'Masuk', 4, 10, 'Restock manual oleh kasir', '2026-12-05 23:03:21'),
(2, 7, 1, 'Masuk', 10, 30, 'Restock manual oleh kasir', '2026-12-07 21:53:19'),
(3, 7, 1, 'Penyesuaian', 30, 30, 'Update data produk oleh kasir', '2026-12-07 21:53:35'),
(4, 8, 1, 'Penyesuaian', 1, 1, 'Update data produk oleh kasir', '2026-12-07 21:53:38'),
(5, 8, 1, 'Masuk', 10, 11, 'Restock manual oleh kasir', '2026-12-07 21:53:42'),
(6, 1, 1, 'Keluar', 1, 9, 'Penjualan order #0005', '2026-12-07 21:54:31'),
(7, 5, 1, 'Keluar', 1, 24, 'Penjualan order #0005', '2026-12-07 21:54:31'),
(8, 7, 1, 'Keluar', 2, 28, 'Penjualan order #0005', '2026-12-07 21:54:31'),
(9, 12, 1, 'Keluar', 1, 29, 'Penjualan order #0005', '2026-12-07 21:54:31'),
(10, 14, 1, 'Masuk', 10, 10, 'Stok awal produk baru', '2026-12-07 22:21:31'),
(11, 14, 1, 'Keluar', 1, 9, 'Penjualan order #0006', '2026-12-07 22:22:49');

-- --------------------------------------------------------

--
-- Table structure for table `pelanggan`
--

CREATE TABLE `pelanggan` (
  `id_pelanggan` int(11) NOT NULL,
  `nama_pelanggan` varchar(100) NOT NULL,
  `no_hp` varchar(25) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `level_member` varchar(20) DEFAULT 'Reguler',
  `poin` int(11) DEFAULT 0,
  `total_transaksi` int(11) DEFAULT 0,
  `total_belanja` decimal(14,2) DEFAULT 0.00,
  `terakhir_transaksi` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `pelanggan`
--

INSERT INTO `pelanggan` (`id_pelanggan`, `nama_pelanggan`, `no_hp`, `email`, `level_member`, `poin`, `total_transaksi`, `total_belanja`, `terakhir_transaksi`) VALUES
(1, 'Pelanggan Umum', '-', '-', 'Reguler', 0, 0, 0.00, NULL),
(2, 'Arif Rahman', '087876427098', 'rarif7194@gmail.com', 'Gold', 699, 1, 699300.00, '2026-12-07 00:00:00'),
(3, 'Khalifah Pradana', '0987654321111', 'danacihuy@gmail.com', 'Gold', 0, 0, 0.00, NULL),
(4, 'Muhammad Ilham', '0989865763788', 'ilhamsky@gmail.com', 'Reguler', 138, 1, 138140.00, '2026-12-07 00:00:00');

-- --------------------------------------------------------

--
-- Table structure for table `pengguna`
--

CREATE TABLE `pengguna` (
  `id_pengguna` int(11) NOT NULL,
  `id_kasir` varchar(30) NOT NULL,
  `nama_lengkap` varchar(100) NOT NULL,
  `outlet` varchar(100) DEFAULT 'Outlet Sudirman',
  `shift` varchar(50) DEFAULT 'Shift Pagi',
  `role` varchar(20) DEFAULT 'kasir',
  `password` varchar(255) NOT NULL,
  `pin` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `pengguna`
--

INSERT INTO `pengguna` (`id_pengguna`, `id_kasir`, `nama_lengkap`, `outlet`, `shift`, `role`, `password`, `pin`) VALUES
(1, 'KSR-001', 'Budi Santoso', 'Outlet Sudirman', 'Shift Pagi', 'kasir', '123456', '123456');

-- --------------------------------------------------------

--
-- Table structure for table `produk`
--

CREATE TABLE `produk` (
  `id_produk` int(11) NOT NULL,
  `id_kategori` int(11) NOT NULL,
  `sku` varchar(30) NOT NULL,
  `nama_produk` varchar(120) NOT NULL,
  `harga_modal` decimal(12,2) DEFAULT 0.00,
  `harga_jual` decimal(12,2) NOT NULL,
  `stok` int(11) DEFAULT 0,
  `stok_maks` int(11) DEFAULT 50,
  `batas_menipis` int(11) DEFAULT 10
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `produk`
--

INSERT INTO `produk` (`id_produk`, `id_kategori`, `sku`, `nama_produk`, `harga_modal`, `harga_jual`, `stok`, `stok_maks`, `batas_menipis`) VALUES
(1, 1, 'KS-001', 'Kopi Susu Gula Aren', 16000.00, 28000.00, 9, 50, 5),
(2, 1, 'AM-002', 'Americano', 12000.00, 22000.00, 18, 40, 8),
(3, 1, 'CL-003', 'Caramel Latte', 18000.00, 32000.00, 15, 30, 6),
(4, 2, 'ML-004', 'Matcha Latte', 20000.00, 34000.00, 9, 30, 10),
(5, 2, 'ET-005', 'Es Teh Lemon', 7000.00, 15000.00, 24, 40, 8),
(6, 2, 'JA-006', 'Jus Alpukat', 14000.00, 25000.00, 7, 30, 10),
(7, 3, 'NG-007', 'Nasi Goreng Special', 20000.00, 35000.00, 28, 30, 6),
(8, 3, 'MA-008', 'Mie Ayam Bakso', 17000.00, 30000.00, 11, 25, 6),
(9, 3, 'AG-009', 'Ayam Geprek', 16000.00, 28000.00, 14, 25, 6),
(10, 4, 'CC-010', 'Cheesecake', 22000.00, 38000.00, 6, 20, 8),
(11, 4, 'BC-011', 'Brownies Cokelat', 14000.00, 24000.00, 12, 20, 5),
(12, 5, 'KG-012', 'Kentang Goreng', 10000.00, 18000.00, 29, 50, 10),
(14, 3, 'KP-015', 'Knalpot', 500000.00, 700000.00, 9, 50, 5);

-- --------------------------------------------------------

--
-- Table structure for table `transaksi`
--

CREATE TABLE `transaksi` (
  `id_transaksi` int(11) NOT NULL,
  `no_order` varchar(20) NOT NULL,
  `id_pengguna` int(11) NOT NULL,
  `id_pelanggan` int(11) NOT NULL,
  `nomor_meja` varchar(20) DEFAULT NULL,
  `tipe_pesanan` varchar(20) DEFAULT 'Dine In',
  `metode_pembayaran` varchar(20) DEFAULT 'Tunai',
  `subtotal` decimal(12,2) DEFAULT 0.00,
  `diskon` decimal(12,2) DEFAULT 0.00,
  `pajak_ppn` decimal(12,2) DEFAULT 0.00,
  `total_bayar` decimal(12,2) DEFAULT 0.00,
  `uang_diterima` decimal(12,2) DEFAULT NULL,
  `kembalian` decimal(12,2) DEFAULT NULL,
  `jenis_kartu` varchar(20) DEFAULT NULL,
  `kartu_4_digit` varchar(4) DEFAULT NULL,
  `status_pembayaran` varchar(20) DEFAULT 'Berhasil',
  `status_transaksi` varchar(20) DEFAULT 'Selesai',
  `waktu_transaksi` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `transaksi`
--

INSERT INTO `transaksi` (`id_transaksi`, `no_order`, `id_pengguna`, `id_pelanggan`, `nomor_meja`, `tipe_pesanan`, `metode_pembayaran`, `subtotal`, `diskon`, `pajak_ppn`, `total_bayar`, `uang_diterima`, `kembalian`, `jenis_kartu`, `kartu_4_digit`, `status_pembayaran`, `status_transaksi`, `waktu_transaksi`) VALUES
(1, '#0012', 1, 1, '05', 'Dine In', 'Tunai', 28000.00, 0.00, 3080.00, 31080.00, 31080.00, 0.00, '', '', 'Lunas', 'Selesai', '2026-12-05 17:21:57'),
(2, '#0013', 1, 1, '05', 'Dine In', 'Tunai', 28000.00, 0.00, 3080.00, 31080.00, 31080.00, 0.00, '', '', 'Lunas', 'Selesai', '2026-12-05 21:30:08'),
(3, '#0014', 1, 1, '05', 'Dine In', 'Tunai', 28000.00, 0.00, 3080.00, 31080.00, 31080.00, 0.00, '', '', 'Lunas', 'Selesai', '2026-12-05 21:30:20'),
(4, '#0015', 1, 1, '05', 'Dine In', 'Tunai', 28000.00, 0.00, 3080.00, 31080.00, 31080.00, 0.00, '', '', 'Lunas', 'Selesai', '2026-12-05 23:00:56'),
(5, '#0005', 1, 4, '05', 'Dine In', 'Tunai', 131000.00, 6550.00, 13690.00, 138140.00, 150000.00, 11860.00, '', '', 'Lunas', 'Selesai', '2026-12-07 21:54:31'),
(6, '#0006', 1, 2, '05', 'Dine In', 'Tunai', 700000.00, 70000.00, 69300.00, 699300.00, 699300.00, 0.00, '', '', 'Lunas', 'Selesai', '2026-12-07 22:22:49');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `detail_transaksi`
--
ALTER TABLE `detail_transaksi`
  ADD PRIMARY KEY (`id_detail`),
  ADD KEY `id_transaksi` (`id_transaksi`),
  ADD KEY `id_produk` (`id_produk`);

--
-- Indexes for table `kategori`
--
ALTER TABLE `kategori`
  ADD PRIMARY KEY (`id_kategori`);

--
-- Indexes for table `mutasi_stok`
--
ALTER TABLE `mutasi_stok`
  ADD PRIMARY KEY (`id_mutasi`),
  ADD KEY `id_produk` (`id_produk`),
  ADD KEY `id_pengguna` (`id_pengguna`);

--
-- Indexes for table `pelanggan`
--
ALTER TABLE `pelanggan`
  ADD PRIMARY KEY (`id_pelanggan`);

--
-- Indexes for table `pengguna`
--
ALTER TABLE `pengguna`
  ADD PRIMARY KEY (`id_pengguna`),
  ADD UNIQUE KEY `id_kasir` (`id_kasir`);

--
-- Indexes for table `produk`
--
ALTER TABLE `produk`
  ADD PRIMARY KEY (`id_produk`),
  ADD UNIQUE KEY `sku` (`sku`),
  ADD KEY `id_kategori` (`id_kategori`);

--
-- Indexes for table `transaksi`
--
ALTER TABLE `transaksi`
  ADD PRIMARY KEY (`id_transaksi`),
  ADD UNIQUE KEY `no_order` (`no_order`),
  ADD KEY `id_pengguna` (`id_pengguna`),
  ADD KEY `id_pelanggan` (`id_pelanggan`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `detail_transaksi`
--
ALTER TABLE `detail_transaksi`
  MODIFY `id_detail` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `kategori`
--
ALTER TABLE `kategori`
  MODIFY `id_kategori` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `mutasi_stok`
--
ALTER TABLE `mutasi_stok`
  MODIFY `id_mutasi` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `pelanggan`
--
ALTER TABLE `pelanggan`
  MODIFY `id_pelanggan` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `pengguna`
--
ALTER TABLE `pengguna`
  MODIFY `id_pengguna` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `produk`
--
ALTER TABLE `produk`
  MODIFY `id_produk` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `transaksi`
--
ALTER TABLE `transaksi`
  MODIFY `id_transaksi` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `detail_transaksi`
--
ALTER TABLE `detail_transaksi`
  ADD CONSTRAINT `detail_transaksi_ibfk_1` FOREIGN KEY (`id_transaksi`) REFERENCES `transaksi` (`id_transaksi`) ON DELETE CASCADE,
  ADD CONSTRAINT `detail_transaksi_ibfk_2` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`);

--
-- Constraints for table `mutasi_stok`
--
ALTER TABLE `mutasi_stok`
  ADD CONSTRAINT `mutasi_stok_ibfk_1` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`),
  ADD CONSTRAINT `mutasi_stok_ibfk_2` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna` (`id_pengguna`);

--
-- Constraints for table `produk`
--
ALTER TABLE `produk`
  ADD CONSTRAINT `produk_ibfk_1` FOREIGN KEY (`id_kategori`) REFERENCES `kategori` (`id_kategori`);

--
-- Constraints for table `transaksi`
--
ALTER TABLE `transaksi`
  ADD CONSTRAINT `transaksi_ibfk_1` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna` (`id_pengguna`),
  ADD CONSTRAINT `transaksi_ibfk_2` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan` (`id_pelanggan`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
