let cart = [];
let stokCache = [];
let pelangganCache = [];
let activeKategori = 'Semua';
let activeKategoriStok = 'Semua';
let activeMetode = 'Tunai';
let activeRiwayatStatus = 'Semua';
let activeRiwayatKasir = 'Semua';
let activePelangganTier = 'Semua';
let activeLaporanMinggu = 'Semua';
let expandedMingguSet = new Set();
let mingguDetailCache = {};
let salesChartInstance = null;
let laporanIntervalId = null;
let lastLaporanSignature = '';
let editingDitahanId = null;

function formatRp(angka) {
    return 'Rp' + Number(angka || 0).toLocaleString('id-ID');
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buatInisial(nama) {
    const kata = String(nama || '').trim().split(/\s+/).filter(Boolean);
    if (kata.length === 0) return 'KS';
    return kata.map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

async function loadProfilKasir() {
    try {
        const res  = await fetch(`api/auth.php?action=me&_=${Date.now()}`, { cache: 'no-store' });
        const json = await res.json();

        if (json.status === 'success' && json.user) {
            const nama      = json.user.nama || 'Kasir';
            const role      = json.user.role || 'Kasir';
            const shift     = json.user.shift || 'Shift Pagi';
            const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

            const elInisial = document.getElementById('user-inisial');
            const elNama    = document.getElementById('user-nama');
            const elShift   = document.getElementById('user-shift');

            if (elInisial) elInisial.innerText = buatInisial(nama);
            if (elNama)    elNama.innerText    = nama;
            if (elShift)   elShift.innerText   = `${roleLabel} · ${shift}`;
        }
    } catch (err) {
        console.error('Gagal memuat profil kasir:', err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadProfilKasir();
    loadMenuKasir();
    loadDropdownPelanggan();
});

function isLaporanTabVisible() {
    const tabLaporan = document.getElementById('tab-laporan');
    return Boolean(tabLaporan && !tabLaporan.classList.contains('d-none'));
}

function resetLaporanCache() {
    lastLaporanSignature = '';
    mingguDetailCache = {};
}

function refreshLaporanRealtime() {
    loadLaporan();
}

function startRealtimeLaporan() {
    stopRealtimeLaporan();
    loadLaporan();
    laporanIntervalId = setInterval(() => {
        if (isLaporanTabVisible()) {
            loadLaporan();
        }
    }, 3000);
}

function stopRealtimeLaporan() {
    if (laporanIntervalId) {
        clearInterval(laporanIntervalId);
        laporanIntervalId = null;
    }
}

function switchTab(tabName, el) {
    document.querySelectorAll('.nav-item-kasirq').forEach(nav => nav.classList.remove('active'));
    if (el) el.classList.add('active');

    ['kasir', 'riwayat', 'stok', 'laporan', 'pelanggan'].forEach(t => {
        document.getElementById('tab-' + t).classList.add('d-none');
    });
    document.getElementById('tab-' + tabName).classList.remove('d-none');

    if (tabName !== 'laporan') {
        stopRealtimeLaporan();
    }

    if (tabName === 'kasir') loadMenuKasir();
    if (tabName === 'riwayat') loadRiwayat();
    if (tabName === 'stok') loadStok();
    if (tabName === 'laporan') startRealtimeLaporan();
    if (tabName === 'pelanggan') loadPelanggan();
}

// 1. KASIR & KERANJANG
function renderKategoriPills(listKat) {
    const pillsEl = document.getElementById('kategori-pills');
    const fixedOrder = ['Kopi', 'Non-Kopi', 'Makanan Berat', 'Dessert', 'Snack'];
    const dbNames = (listKat || []).map(k => k.nama_kategori);
    const merged = [...new Set([...fixedOrder, ...dbNames])];

    let html = `<button class="cat-pill ${activeKategori === 'Semua' ? 'active' : ''}" onclick="filterKategori('Semua', this)">Semua Menu</button>`;
    merged.forEach(kat => {
        html += `<button class="cat-pill ${activeKategori === kat ? 'active' : ''}" onclick="filterKategori('${escapeHtml(kat)}', this)">${escapeHtml(kat)}</button>`;
    });
    pillsEl.innerHTML = html;
}

function filterKategori(kat, btn) {
    activeKategori = kat;
    document.querySelectorAll('#kategori-pills .cat-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadMenuKasir();
}

async function loadMenuKasir() {
    const search = document.getElementById('search-menu').value;
    const res    = await fetch(`api/produk.php?kategori=${encodeURIComponent(activeKategori)}&search=${encodeURIComponent(search)}&_=${Date.now()}`, { cache: 'no-store' });
    const json   = await res.json();

    renderKategoriPills(json.kategori);

    const grid = document.getElementById('grid-produk');
    grid.innerHTML = '';

    json.data.forEach(item => {
        const stok    = parseInt(item.stok) || 0;
        const isHabis = stok <= 0;
        const harga   = parseFloat(item.harga_jual) || 0;
        const katNama = item.nama_kategori || 'Kopi';

        let icon = 'bi-cup-hot';
        if (katNama === 'Non-Kopi') icon = 'bi-cup-straw';
        else if (katNama === 'Makanan Berat') icon = 'bi-egg-fried';
        else if (katNama === 'Dessert') icon = 'bi-cake2';
        else if (katNama === 'Snack') icon = 'bi-box';

        let visualHtml = `<i class="bi ${icon}"></i>`;
        if (item.foto) {
            const safeFoto = encodeURIComponent(item.foto);
            visualHtml = `<img src="assets/img/produk/${safeFoto}" alt="${escapeHtml(item.nama_produk)}" class="product-img" onerror="this.replaceWith(Object.assign(document.createElement('i'), {className: 'bi ${icon}'}))">`;
        }

        grid.innerHTML += `
            <div class="col-6 col-md-4 col-xl-3">
                <div class="product-card ${isHabis ? 'opacity-50' : ''}" onclick="${isHabis ? '' : `tambahKeKeranjang(${item.id_produk})`}">
                    <div class="product-icon-box">${visualHtml}</div>
                    <div class="fw-semibold text-truncate">${escapeHtml(item.nama_produk)}</div>
                    <div class="d-flex justify-content-between align-items-center mt-1">
                        <span class="text-danger fw-bold small">${formatRp(harga)}</span>
                        <span class="badge ${isHabis ? 'bg-danger' : 'bg-light text-dark'}">Stok: ${stok}</span>
                    </div>
                </div>
            </div>
        `;
        const idx = stokCache.findIndex(p => parseInt(p.id_produk) === parseInt(item.id_produk));
        if (idx >= 0) stokCache[idx] = item;
        else stokCache.push(item);
    });
}

function tambahKeKeranjang(id_produk) {
    const prod = stokCache.find(p => parseInt(p.id_produk) === parseInt(id_produk));
    if (!prod) return;
    const maxStok = parseInt(prod.stok) || 0;
    const harga   = parseFloat(prod.harga_jual) || 0;

    const existing = cart.find(c => parseInt(c.id_produk) === parseInt(id_produk));
    if (existing) {
        if (existing.qty >= maxStok) {
            alert('Stok produk tidak mencukupi!');
            return;
        }
        existing.qty++;
    } else {
        cart.push({ id_produk: prod.id_produk, nama_produk: prod.nama_produk, harga, qty: 1, max_stok: maxStok, catatan: '' });
    }
    renderKeranjang();
}

function ubahQty(index, delta) {
    const item = cart[index];
    if (delta > 0 && item.qty >= item.max_stok) {
        alert('Batas maksimal stok tercapai!');
        return;
    }
    item.qty += delta;
    if (item.qty <= 0) cart.splice(index, 1);
    renderKeranjang();
}

function updateCatatanItem(index, val) {
    if (cart[index]) cart[index].catatan = val;
}

async function kosongkanKeranjang() {
    if (editingDitahanId) {
        const yakin = confirm('Batalkan pesanan ditahan ini dan pindahkan riwayatnya ke Dibatalkan?');
        if (!yakin) return;

        try {
            const res = await fetch('api/transaksi.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'delete_ditahan',
                    id_transaksi: editingDitahanId
                })
            });
            const data = await res.json();
            if (data.status !== 'success') {
                alert(data.message || 'Gagal memperbarui status pesanan ditahan.');
                return;
            }
            if (typeof loadRiwayat === 'function') {
                loadRiwayat();
            }
            if (typeof resetLaporanCache === 'function' && typeof refreshLaporanRealtime === 'function') {
                resetLaporanCache();
                refreshLaporanRealtime();
            }
        } catch (err) {
            console.error('Gagal memproses pesanan ditahan:', err);
            alert('Terjadi kesalahan saat memproses pesanan ditahan.');
            return;
        }
    }

    cart = [];
    editingDitahanId = null;
    const elMeja = document.getElementById('input-no-meja');
    if (elMeja) elMeja.value = '';
    renderKeranjang();
}

function hitungKalkulasi() {
    let subtotal = 0;
    cart.forEach(item => {
        subtotal += item.harga * item.qty;
    });

    const selectPel      = document.getElementById('select-pelanggan-kasir');
    const selectedOption = selectPel.options[selectPel.selectedIndex];
    const tier           = selectedOption ? selectedOption.getAttribute('data-tier') : 'Reguler';

    let persenDiskon = 0;
    if (tier === 'Gold') persenDiskon = 0.10;
    else if (tier === 'Silver') persenDiskon = 0.05;
    else persenDiskon = 0;

    const diskon        = Math.round(subtotal * persenDiskon);
    const setelahDiskon = subtotal - diskon;
    const pajak         = Math.round(setelahDiskon * 0.11);
    const total         = setelahDiskon + pajak;

    return { subtotal, diskon, persenDiskon: persenDiskon * 100, pajak, total };
}

function renderKeranjang() {
    const container = document.getElementById('cart-items-container');
    document.getElementById('cart-count-label').innerText = `${cart.reduce((a, b) => a + b.qty, 0)} item`;

    if (cart.length === 0) {
        container.innerHTML = `<p class="text-center text-muted small my-5">Belum ada menu dipilih</p>`;
    } else {
        container.innerHTML = '';
        cart.forEach((item, idx) => {
            container.innerHTML += `
                <div class="border-bottom py-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <div class="fw-semibold small">${escapeHtml(item.nama_produk)}</div>
                            <small class="text-muted">${formatRp(item.harga)}</small>
                        </div>
                        <div class="d-flex align-items-center gap-2">
                            <button class="btn btn-sm btn-light border px-2 py-0" onclick="ubahQty(${idx}, -1)">-</button>
                            <span class="small fw-bold">${item.qty}</span>
                            <button class="btn btn-sm btn-danger px-2 py-0" onclick="ubahQty(${idx}, 1)">+</button>
                            <span class="small fw-bold ms-2" style="min-width:72px;text-align:right;">${formatRp(item.harga * item.qty)}</span>
                        </div>
                    </div>
                    <input type="text" class="form-control form-control-sm mt-1 py-0" style="font-size:0.75rem;" placeholder="Catatan (misal: less sugar, pedas)..." value="${escapeHtml(item.catatan)}" onchange="updateCatatanItem(${idx}, this.value)">
                </div>
            `;
        });
    }

    const calc = hitungKalkulasi();
    document.getElementById('summary-subtotal').innerText = formatRp(calc.subtotal);
    document.getElementById('label-diskon').innerText    = `Diskon Member (${calc.persenDiskon}%)`;
    document.getElementById('summary-diskon').innerText   = `-${formatRp(calc.diskon)}`;
    document.getElementById('summary-ppn').innerText      = formatRp(calc.pajak);
    document.getElementById('summary-total').innerText    = formatRp(calc.total);
    document.getElementById('btn-bayar-utama').innerText  = `Bayar ${formatRp(calc.total)}`;
}

// 2. PEMBAYARAN (TUNAI, QRIS, KARTU)
function pilihMetode(metode, el) {
    activeMetode = metode;
    document.querySelectorAll('.pay-method-box').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
}

function bukaLayarPembayaran() {
    if (cart.length === 0) {
        alert('Pilih minimal 1 menu sebelum melakukan pembayaran!');
        return;
    }
    const calc = hitungKalkulasi();
    document.getElementById('view-katalog').classList.add('d-none');
    document.getElementById('view-sukses').classList.add('d-none');
    document.getElementById('view-pembayaran').classList.remove('d-none');

    ['Tunai', 'QRIS', 'Kartu'].forEach(m => document.getElementById('pay-screen-' + m).classList.add('d-none'));
    document.getElementById('pay-screen-' + activeMetode).classList.remove('d-none');

    if (activeMetode === 'Tunai') {
        document.getElementById('tunai-total-tagihan').innerText = formatRp(calc.total);
        document.getElementById('input-uang-diterima').value = calc.total;
        hitungKembalian();

        const cepatBox = document.getElementById('nominal-cepat-box');
        const opsi     = [calc.total, Math.ceil(calc.total / 50000) * 50000, Math.ceil(calc.total / 100000) * 100000];
        cepatBox.innerHTML = [...new Set(opsi)].map(nom =>
            `<button type="button" class="btn btn-outline-danger btn-sm" onclick="setNominalCepat(${nom})">${formatRp(nom)}</button>`
        ).join('');
    } else if (activeMetode === 'QRIS') {
        document.getElementById('qris-total-tagihan').innerText = formatRp(calc.total);
    } else if (activeMetode === 'Kartu') {
        document.getElementById('kartu-total-tagihan').innerText = formatRp(calc.total);
    }
}

function setNominalCepat(nom) {
    document.getElementById('input-uang-diterima').value = nom;
    hitungKembalian();
}

function hitungKembalian() {
    const calc     = hitungKalkulasi();
    const diterima = parseFloat(document.getElementById('input-uang-diterima').value) || 0;
    const kembali  = Math.max(0, diterima - calc.total);
    document.getElementById('tunai-kembalian').innerText = formatRp(kembali);
}

function kembaliKeKatalog() {
    document.getElementById('view-pembayaran').classList.add('d-none');
    document.getElementById('view-katalog').classList.remove('d-none');
}

async function prosesTransaksi(statusTrx) {
    if (cart.length === 0) return alert('Keranjang masih kosong!');
    const calc        = hitungKalkulasi();
    const tipePesanan = document.querySelector('input[name="tipe_pesanan"]:checked').value;
    const idPelanggan = document.getElementById('select-pelanggan-kasir').value;
    const nomorMeja   = document.getElementById('input-no-meja').value || '';

    let uangDiterima = calc.total;
    let kembalian    = 0;
    let jenisKartu   = '';
    let kartu4Digit  = '';

    if (statusTrx === 'Selesai' && activeMetode === 'Tunai') {
        uangDiterima = parseFloat(document.getElementById('input-uang-diterima').value) || 0;
        if (uangDiterima < calc.total) {
            alert('Uang tunai yang diterima kurang dari total tagihan!');
            return;
        }
        kembalian = uangDiterima - calc.total;
    } else if (statusTrx === 'Selesai' && activeMetode === 'Kartu') {
        const jkEl = document.querySelector('input[name="jenis_kartu"]:checked');
        jenisKartu  = jkEl ? jkEl.value : 'Debit';
        kartu4Digit = document.getElementById('kartu-nomor').value || '';
    }

    const payload = {
        action: 'checkout',
        id_transaksi_ditahan: editingDitahanId,
        id_pelanggan: idPelanggan,
        nomor_meja: nomorMeja,
        tipe_pesanan: tipePesanan,
        metode_pembayaran: activeMetode,
        jenis_kartu: jenisKartu,
        kartu_4_digit: kartu4Digit,
        subtotal: calc.subtotal,
        diskon: calc.diskon,
        pajak: calc.pajak,
        total_bayar: calc.total,
        uang_diterima: uangDiterima,
        kembalian: kembalian,
        status: statusTrx,
        items: cart
    };

    const res  = await fetch('api/transaksi.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.status === 'success') {
        editingDitahanId = null;
        if (statusTrx === 'Ditahan') {
            alert('Pesanan disimpan ke Riwayat (Status: Ditahan, Order ' + data.no_order + ')');
            transaksiBaru();
        } else {
            document.getElementById('view-pembayaran').classList.add('d-none');
            document.getElementById('view-sukses').classList.remove('d-none');
            document.getElementById('sukses-total').innerText     = formatRp(data.total_bayar);
            document.getElementById('sukses-no-order').innerText  = data.no_order;
            document.getElementById('sukses-metode').innerText    = data.metode;
            document.getElementById('sukses-waktu').innerText     = data.waktu;
            document.getElementById('sukses-kembalian').innerText = formatRp(data.kembalian);
            resetLaporanCache();
            refreshLaporanRealtime();
        }
    } else {
        alert(data.message);
    }
}

function transaksiBaru() {
    cart = [];
    editingDitahanId = null;
    const elMeja = document.getElementById('input-no-meja');
    if (elMeja) elMeja.value = '';
    renderKeranjang();
    document.getElementById('view-sukses').classList.add('d-none');
    document.getElementById('view-pembayaran').classList.add('d-none');
    document.getElementById('view-katalog').classList.remove('d-none');
    loadMenuKasir();
    loadDropdownPelanggan();
}

// 3. RIWAYAT TRANSAKSI
function filterRiwayat(status, btn) {
    activeRiwayatStatus = status;
    btn.parentElement.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadRiwayat();
}

function renderKasirPills(kasirList, rows = []) {
    const container = document.getElementById('filter-kasir-pills');
    if (!container) return;

    let list = Array.isArray(kasirList) ? kasirList : [];
    if (list.length === 0 && Array.isArray(rows) && rows.length > 0) {
        const map = new Map();
        rows.forEach(trx => {
            if (trx.id_pengguna && !map.has(String(trx.id_pengguna))) {
                map.set(String(trx.id_pengguna), {
                    id_pengguna: trx.id_pengguna,
                    nama_lengkap: trx.nama_kasir || 'Kasir'
                });
            }
        });
        list = Array.from(map.values());
    }

    const exists = list.some(k => String(k.id_pengguna) === String(activeRiwayatKasir));
    if (!exists) activeRiwayatKasir = 'Semua';

    let html = `<span class="small text-muted fw-semibold me-1">Kasir:</span>`;
    html += `<button type="button" class="cat-pill ${activeRiwayatKasir === 'Semua' ? 'active' : ''}" data-kasir="Semua" onclick="filterKasirRiwayat('Semua', this)">Semua Kasir</button>`;

    list.forEach(k => {
        const id = String(k.id_pengguna);
        const isActive = String(activeRiwayatKasir) === id;
        const label = k.jumlah_trx ? `${k.nama_lengkap} (${k.jumlah_trx})` : k.nama_lengkap;
        html += `<button type="button" class="cat-pill ${isActive ? 'active' : ''}" data-kasir="${escapeHtml(id)}" onclick="filterKasirRiwayat('${escapeHtml(id)}', this)">${escapeHtml(label)}</button>`;
    });

    container.innerHTML = html;
}

function filterKasirRiwayat(idKasir, btn) {
    activeRiwayatKasir = idKasir || 'Semua';

    const sel = document.getElementById('filter-kasir-riwayat');
    if (sel) sel.value = activeRiwayatKasir;

    document.querySelectorAll('#filter-kasir-pills .cat-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.kasir === String(activeRiwayatKasir));
    });
    if (btn) {
        document.querySelectorAll('#filter-kasir-pills .cat-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }

    loadRiwayat();
}

async function loadRiwayat() {
    const search = document.getElementById('search-riwayat').value;
    const res    = await fetch(
        `api/transaksi.php?status=${encodeURIComponent(activeRiwayatStatus)}&kasir=${encodeURIComponent(activeRiwayatKasir)}&search=${encodeURIComponent(search)}&_=${Date.now()}`,
        { cache: 'no-store' }
    );
    const json = await res.json();

    renderKasirPills(json.kasir_list, json.data);

    const kasirEl = document.getElementById('filter-kasir-riwayat');
    if (kasirEl && Array.isArray(json.kasir_list)) {
        let opts = `<option value="Semua">Semua Kasir</option>`;
        json.kasir_list.forEach(k => {
            opts += `<option value="${k.id_pengguna}">${escapeHtml(k.nama_lengkap)}</option>`;
        });
        kasirEl.innerHTML = opts;
        kasirEl.value = activeRiwayatKasir;
    }

    document.getElementById('riw-total-trx').innerText   = json.summary.total_trx;
    document.getElementById('riw-total-sales').innerText = formatRp(json.summary.total_penjualan);
    document.getElementById('riw-rata').innerText        = formatRp(json.summary.rata_rata);

    const tbody = document.getElementById('tbody-riwayat');
    tbody.innerHTML = '';
    json.data.forEach(trx => {
        const st = trx.status_transaksi;
        let badge = 'bg-success-subtle text-success';
        if (st === 'Ditahan') badge = 'bg-warning-subtle text-warning';
        if (st === 'Dibatalkan') badge = 'bg-danger-subtle text-danger';

        tbody.innerHTML += `
            <tr>
                <td class="fw-bold text-danger">${escapeHtml(trx.no_order)}</td>
                <td>${escapeHtml(trx.waktu_transaksi)}</td>
                <td>${escapeHtml(trx.nama_kasir || '-')}</td>
                <td>${escapeHtml(trx.nama_pelanggan)}</td>
                <td>${escapeHtml(trx.tipe_pesanan)}</td>
                <td>${escapeHtml(trx.metode_pembayaran)}</td>
                <td class="fw-bold">${formatRp(trx.total_bayar)}</td>
                <td><span class="badge ${badge}">${escapeHtml(st)}</span></td>
                <td>
                    <button class="btn btn-sm btn-light border py-0 me-1" onclick="lihatDetailTransaksi(${trx.id_transaksi})">Detail</button>
                    ${st === 'Ditahan' ? `<button class="btn btn-sm btn-outline-danger py-0 me-1" onclick="editPesananDitahan(${trx.id_transaksi})">Edit</button>` : ''}
                    ${st === 'Ditahan' ? `<button class="btn btn-sm btn-outline-danger py-0" onclick="batalkanTransaksi(${trx.id_transaksi})">Batalkan</button>` : ''}
                </td>
            </tr>
        `;
    });
}

async function editPesananDitahan(id) {
    try {
        if (stokCache.length === 0) {
            await loadMenuKasir();
        }

        const res  = await fetch(`api/transaksi.php?detail_id=${id}&_=${Date.now()}`, { cache: 'no-store' });
        const json = await res.json();
        if (json.status !== 'success' || !json.transaksi) {
            alert('Gagal memuat pesanan ditahan!');
            return;
        }

        const trx   = json.transaksi;
        const items = Array.isArray(json.items) ? json.items : [];

        editingDitahanId = trx.id_transaksi;

        cart = items.map(it => {
            const prod = stokCache.find(p => parseInt(p.id_produk) === parseInt(it.id_produk));
            const stokProduk = prod ? (parseInt(prod.stok) || 0) : 9999;
            return {
                id_produk: it.id_produk,
                nama_produk: it.nama_produk,
                harga: parseFloat(it.harga_satuan) || 0,
                qty: parseInt(it.qty) || 1,
                max_stok: Math.max(stokProduk, parseInt(it.qty) || 1),
                catatan: it.catatan || ''
            };
        });

        const elMeja = document.getElementById('input-no-meja');
        if (elMeja) {
            elMeja.value = trx.nomor_meja || '';
        }
        const radioTipe = document.querySelector(`input[name="tipe_pesanan"][value="${trx.tipe_pesanan}"]`);
        if (radioTipe) radioTipe.checked = true;

        const elPel = document.getElementById('select-pelanggan-kasir');
        if (elPel && trx.id_pelanggan) elPel.value = String(trx.id_pelanggan);

        const kasirNav = document.querySelector('.nav-item-kasirq');
        switchTab('kasir', kasirNav);
        document.getElementById('view-pembayaran').classList.add('d-none');
        document.getElementById('view-sukses').classList.add('d-none');
        document.getElementById('view-katalog').classList.remove('d-none');

        renderKeranjang();
    } catch (err) {
        console.error('Gagal mengedit pesanan ditahan:', err);
        alert('Terjadi kesalahan saat membuka pesanan ditahan.');
    }
}

async function lihatDetailTransaksi(id) {
    const res  = await fetch(`api/transaksi.php?detail_id=${id}`);
    const json = await res.json();
    if (json.status !== 'success') return;

    const t = json.transaksi;
    let rows = '';
    json.items.forEach(it => {
        rows += `<tr><td>${escapeHtml(it.nama_produk)} <small class="text-muted">${it.catatan ? '(' + escapeHtml(it.catatan) + ')' : ''}</small></td><td>${it.qty}x</td><td class="text-end">${formatRp(it.subtotal_item)}</td></tr>`;
    });

    const infoShift = t.shift_kasir ? ` <span class="text-muted">(${escapeHtml(t.shift_kasir)})</span>` : '';

    document.getElementById('detail-trx-judul').innerText = `Detail Order ${t.no_order}`;
    document.getElementById('detail-trx-body').innerHTML = `
        <div class="mb-2">Kasir: <strong>${escapeHtml(t.nama_kasir || '-')}</strong>${infoShift} · Pelanggan: <strong>${escapeHtml(t.nama_pelanggan)}</strong></div>
        <div class="mb-2">Tipe: <strong>${escapeHtml(t.tipe_pesanan)}</strong> (Meja ${escapeHtml(t.nomor_meja || '-')})</div>
        <div class="mb-3">Metode: <strong>${escapeHtml(t.metode_pembayaran)}</strong> · Status: <strong>${escapeHtml(t.status_transaksi)}</strong></div>
        <table class="table table-sm"><tbody>${rows}</tbody></table>
        <div class="border-top pt-2">
            <div class="d-flex justify-content-between"><span>Subtotal</span><span>${formatRp(t.subtotal)}</span></div>
            <div class="d-flex justify-content-between text-success"><span>Diskon</span><span>-${formatRp(t.diskon)}</span></div>
            <div class="d-flex justify-content-between"><span>PPN 11%</span><span>${formatRp(t.pajak_ppn)}</span></div>
            <div class="d-flex justify-content-between fw-bold fs-6 mt-1"><span>Total</span><span class="text-danger">${formatRp(t.total_bayar)}</span></div>
        </div>
    `;
    new bootstrap.Modal(document.getElementById('modalDetailTransaksi')).show();
}

async function batalkanTransaksi(id) {
    if (!confirm('Batalkan transaksi ini?')) return;
    await fetch('api/transaksi.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', id_transaksi: id })
    });
    loadRiwayat();
    resetLaporanCache();
    refreshLaporanRealtime();
}

// 4. MANAJEMEN STOK & CRUD PRODUK
function renderKategoriStokPills(listKat) {
    const pillsEl = document.getElementById('stok-kategori-pills');
    if (!pillsEl) return;

    const fixedOrder = ['Kopi', 'Non-Kopi', 'Makanan Berat', 'Dessert', 'Snack'];
    const dbNames = (listKat || []).map(k => k.nama_kategori);
    const merged = [...new Set([...fixedOrder, ...dbNames])];

    let html = `<button class="cat-pill ${activeKategoriStok === 'Semua' ? 'active' : ''}" onclick="filterKategoriStok('Semua', this)">Semua Menu</button>`;
    merged.forEach(kat => {
        html += `<button class="cat-pill ${activeKategoriStok === kat ? 'active' : ''}" onclick="filterKategoriStok('${escapeHtml(kat)}', this)">${escapeHtml(kat)}</button>`;
    });
    pillsEl.innerHTML = html;
}

function filterKategoriStok(kat, btn) {
    activeKategoriStok = kat;
    document.querySelectorAll('#stok-kategori-pills .cat-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadStok();
}

async function loadStok() {
    const searchEl = document.getElementById('search-stok');
    const search   = searchEl ? searchEl.value : '';
    const res      = await fetch(`api/produk.php?kategori=${encodeURIComponent(activeKategoriStok)}&search=${encodeURIComponent(search)}&_=${Date.now()}`, { cache: 'no-store' });
    const json     = await res.json();
    stokCache      = json.data;

    renderKategoriStokPills(json.kategori);

    document.getElementById('stok-total-produk').innerText = json.summary.total_produk;
    document.getElementById('stok-menipis').innerText      = json.summary.stok_menipis;
    document.getElementById('stok-habis').innerText        = json.summary.stok_habis;
    document.getElementById('stok-nilai').innerText        = formatRp(json.summary.nilai_stok);

    const tbody = document.getElementById('tbody-stok');
    tbody.innerHTML = '';
    json.data.forEach(p => {
        const stok  = parseInt(p.stok) || 0;
        const batas = parseInt(p.batas_menipis) || 10;
        let statusBadge = '<span class="badge bg-success-subtle text-success">● Aman</span>';
        if (stok === 0) statusBadge = '<span class="badge bg-danger-subtle text-danger">● Habis</span>';
        else if (stok <= batas) statusBadge = '<span class="badge bg-warning-subtle text-warning">● Menipis</span>';

        tbody.innerHTML += `
            <tr>
                <td><div class="fw-bold">${escapeHtml(p.nama_produk)}</div><small class="text-muted">SKU ${escapeHtml(p.sku)}</small></td>
                <td>${escapeHtml(p.nama_kategori || '-')}</td>
                <td class="fw-semibold">${formatRp(p.harga_jual)}</td>
                <td><strong>${stok}</strong> / ${p.stok_maks}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn btn-sm btn-light border py-0 me-1" onclick="bukaModalUbahProduk(${p.id_produk})">Ubah</button>
                    <button class="btn btn-sm btn-light border text-danger py-0" onclick="hapusProduk(${p.id_produk})"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

document.getElementById('form-tambah-produk').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    formData.append('action', 'create');

    const res  = await fetch('api/produk.php', {
        method: 'POST',
        body: formData
    });
    const data = await res.json();
    if (data.status === 'success') {
        bootstrap.Modal.getInstance(document.getElementById('modalTambahProduk')).hide();
        e.target.reset();
        loadStok();
        loadMenuKasir();
    } else alert(data.message);
});

function bukaModalUbahProduk(id) {
    const p = stokCache.find(item => parseInt(item.id_produk) === parseInt(id));
    if (!p) return;
    document.getElementById('edit-prod-id').value       = p.id_produk;
    document.getElementById('edit-prod-sku').value      = p.sku;
    document.getElementById('edit-prod-nama').value     = p.nama_produk;
    document.getElementById('edit-prod-kategori').value = p.nama_kategori || 'Kopi';
    document.getElementById('edit-prod-modal').value    = p.harga_modal;
    document.getElementById('edit-prod-harga').value    = p.harga_jual;
    document.getElementById('edit-prod-stok').value     = p.stok;
    document.getElementById('edit-prod-maks').value     = p.stok_maks;
    document.getElementById('edit-prod-batas').value    = p.batas_menipis;

    const formUbah  = document.getElementById('form-ubah-produk');
    const fileInput = formUbah ? formUbah.querySelector('input[type="file"][name="foto"]') : null;
    if (fileInput) fileInput.value = '';
    const infoEl = document.getElementById('edit-prod-foto-info');
    if (infoEl) infoEl.innerText = p.foto ? `Foto saat ini: ${p.foto}` : 'Belum ada foto terpasang (memakai ikon kategori).';

    new bootstrap.Modal(document.getElementById('modalUbahProduk')).show();
}

document.getElementById('form-ubah-produk').addEventListener('submit', async (e) => {
    e.preventDefault();

    const formEl       = e.target;
    const submitBtn    = document.getElementById('btn-submit-ubah-produk') || formEl.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : 'Update Produk';

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Menyimpan...';
    }

    try {
        const formData = new FormData(formEl);
        formData.append('action', 'update');

        const res = await fetch('api/produk.php', {
            method: 'POST',
            body: formData
        });

        const rawText = await res.text();
        let data;
        try {
            data = JSON.parse(rawText);
        } catch (parseErr) {
            throw new Error(rawText || 'Respons server tidak valid');
        }

        if (!res.ok || data.status !== 'success') {
            alert(data.message || 'Gagal memperbarui produk');
            return;
        }

        const modalEl = document.getElementById('modalUbahProduk');
        const modalInstance = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modalInstance.hide();

        await loadStok();
        await loadMenuKasir();
    } catch (err) {
        console.error('Gagal mengupdate produk:', err);
        alert('Terjadi kesalahan saat mengupdate produk: ' + err.message);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }
});

async function tambahStokCepat(id) {
    const jml = prompt('Masukkan jumlah stok yang ditambahkan:', '10');
    if (!jml || isNaN(jml) || parseInt(jml) <= 0) return;
    await fetch('api/produk.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_stock', id_produk: id, jumlah: parseInt(jml) })
    });
    loadStok();
}

async function hapusProduk(id) {
    if (!confirm('Hapus produk ini?')) return;
    await fetch('api/produk.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id_produk: id })
    });
    loadStok();
}

// 5. PELANGGAN
async function loadDropdownPelanggan() {
    const res     = await fetch(`api/pelanggan.php?_=${Date.now()}`, { cache: 'no-store' });
    const json    = await res.json();
    const sel     = document.getElementById('select-pelanggan-kasir');
    const prevVal = sel.value || '1';

    sel.innerHTML = '';
    json.data.forEach(p => {
        const tier = p.level_member || 'Reguler';
        const disc = tier === 'Gold' ? '10%' : (tier === 'Silver' ? '5%' : '0%');
        sel.innerHTML += `<option value="${p.id_pelanggan}" data-tier="${tier}">${escapeHtml(p.nama_pelanggan)} (${tier} - Diskon ${disc})</option>`;
    });
    sel.value = prevVal;
    renderKeranjang();
}

function filterPelanggan(tier, btn) {
    activePelangganTier = tier;
    btn.parentElement.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadPelanggan();
}

async function loadPelanggan() {
    const search   = document.getElementById('search-pelanggan').value;
    const res      = await fetch(`api/pelanggan.php?tier=${encodeURIComponent(activePelangganTier)}&search=${encodeURIComponent(search)}&_=${Date.now()}`, { cache: 'no-store' });
    const json     = await res.json();
    pelangganCache = json.data;

    const tbody = document.getElementById('tbody-pelanggan');
    tbody.innerHTML = '';
    json.data.forEach(p => {
        const tier       = p.level_member || 'Reguler';
        const badgeClass = tier === 'Gold' ? 'badge-gold' : (tier === 'Silver' ? 'badge-silver' : 'badge-reguler');

        tbody.innerHTML += `
            <tr>
                <td class="fw-bold">${escapeHtml(p.nama_pelanggan)}</td>
                <td>${escapeHtml(p.no_hp)}</td>
                <td><span class="badge ${badgeClass}">${escapeHtml(tier)}</span></td>
                <td>${p.total_transaksi || 0}x</td>
                <td class="fw-bold">${formatRp(p.total_belanja || 0)}</td>
                <td>${escapeHtml(p.terakhir_transaksi || '-')}</td>
                <td>
                    <button class="btn btn-sm btn-light border py-0 me-1" onclick="bukaModalUbahPelanggan(${p.id_pelanggan})">Ubah</button>
                    ${parseInt(p.id_pelanggan) !== 1 ? `<button class="btn btn-sm btn-light border text-danger py-0" onclick="hapusPelanggan(${p.id_pelanggan})"><i class="bi bi-trash"></i></button>` : ''}
                </td>
            </tr>
        `;
    });
}

function pakaiPelangganDiKasir(id) {
    switchTab('kasir', document.querySelector('.nav-item-kasirq'));
    document.getElementById('select-pelanggan-kasir').value = id;
    renderKeranjang();
}

document.getElementById('form-tambah-pelanggan').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(e.target).entries());
    formData.action = 'create';

    const res  = await fetch('api/pelanggan.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (data.status === 'success') {
        bootstrap.Modal.getInstance(document.getElementById('modalTambahPelanggan')).hide();
        e.target.reset();
        loadPelanggan();
        loadDropdownPelanggan();
    } else alert(data.message);
});

function bukaModalUbahPelanggan(id) {
    const p = pelangganCache.find(item => parseInt(item.id_pelanggan) === parseInt(id));
    if (!p) return;
    document.getElementById('edit-pel-id').value    = p.id_pelanggan;
    document.getElementById('edit-pel-nama').value  = p.nama_pelanggan;
    document.getElementById('edit-pel-hp').value    = p.no_hp;
    document.getElementById('edit-pel-email').value = p.email || '';
    document.getElementById('edit-pel-tier').value  = p.level_member || 'Reguler';
    new bootstrap.Modal(document.getElementById('modalUbahPelanggan')).show();
}

document.getElementById('form-ubah-pelanggan').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(e.target).entries());
    formData.action = 'update';

    const res  = await fetch('api/pelanggan.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (data.status === 'success') {
        bootstrap.Modal.getInstance(document.getElementById('modalUbahPelanggan')).hide();
        loadPelanggan();
        loadDropdownPelanggan();
    } else alert(data.message);
});

async function hapusPelanggan(id) {
    if (!confirm('Hapus data pelanggan ini?')) return;
    await fetch('api/pelanggan.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id_pelanggan: id })
    });
    loadPelanggan();
    loadDropdownPelanggan();
}

// 6. LAPORAN PENJUALAN & DIAGRAM BATANG (TERSUSUN RAPI PER MINGGU)
function setMingguLaporan(minggu) {
    activeLaporanMinggu = minggu || 'Semua';
    resetLaporanCache();
    loadLaporan();
}

function renderKelompokMingguan(groups, selectedMinggu) {
    const sel      = document.getElementById('select-minggu-laporan');
    const resetBtn = document.getElementById('btn-reset-minggu');
    const badge    = document.getElementById('badge-scope-laporan');
    const judul    = document.getElementById('judul-diagram-laporan');
    const tbody    = document.getElementById('tbody-laporan-mingguan');
    const list     = Array.isArray(groups) ? groups : [];

    if (sel) {
        const sig = JSON.stringify(list.map(g => `${g.kode_minggu}:${g.jumlah_trx}:${g.total_omzet}`));
        if (sel.dataset.sig !== sig) {
            let optHtml = `<option value="Semua">Semua Minggu</option>`;
            list.forEach(g => {
                optHtml += `<option value="${g.kode_minggu}">${escapeHtml(g.judul)} (${escapeHtml(g.rentang)}) · ${g.jumlah_trx} trx</option>`;
            });
            sel.innerHTML = optHtml;
            sel.dataset.sig = sig;
        }
        const exists = list.some(g => g.kode_minggu === selectedMinggu);
        sel.value = exists ? selectedMinggu : 'Semua';
        activeLaporanMinggu = sel.value;
    }

    const isFiltered  = activeLaporanMinggu !== 'Semua';
    const activeGroup = list.find(g => g.kode_minggu === activeLaporanMinggu);

    if (resetBtn) resetBtn.classList.toggle('d-none', !isFiltered);
    if (badge) badge.innerText = activeGroup ? `${activeGroup.judul} (${activeGroup.rentang})` : 'Semua Minggu';
    if (judul) {
        judul.innerText = activeGroup
            ? `Diagram Batang Harian · ${activeGroup.judul}`
            : 'Diagram Batang Penjualan (Per Minggu)';
    }

    if (!tbody) return;
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Belum ada transaksi selesai untuk dikelompokkan per minggu.</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(g => {
        const isActive = activeLaporanMinggu === g.kode_minggu;
        return `
            <tr class="${isActive ? 'table-danger' : ''}">
                <td class="fw-bold text-dark">${escapeHtml(g.judul)}</td>
                <td class="text-muted">${escapeHtml(g.rentang)}</td>
                <td class="text-center"><span class="badge bg-light text-dark border">${g.jumlah_trx} Transaksi</span></td>
                <td class="text-end">${formatRp(g.rata_rata)}</td>
                <td class="text-end fw-bold text-danger">${formatRp(g.total_omzet)}</td>
                <td class="text-end">
                    <button type="button"
                            class="btn btn-sm ${isActive ? 'btn-danger' : 'btn-outline-danger'} py-0 px-2"
                            onclick="setMingguLaporan('${isActive ? 'Semua' : escapeHtml(g.kode_minggu)}')">
                        ${isActive ? 'Tampilkan Semua' : 'Fokus Diagram'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function loadLaporan() {
    try {
        const params = new URLSearchParams({
            minggu: activeLaporanMinggu,
            _: String(Date.now())
        });
        const res  = await fetch(`api/laporan.php?${params.toString()}`, { cache: 'no-store' });
        const json = await res.json();
        if (json.status !== 'success') return;

        renderKelompokMingguan(json.groups_weekly, activeLaporanMinggu);

        const summary    = json.summary || {};
        const chart      = json.chart || {};
        const topProduct = Array.isArray(json.top_products) ? json.top_products : [];

        document.getElementById('lap-total').innerText  = formatRp(summary.total_pendapatan || 0);
        document.getElementById('lap-jumlah').innerText = summary.jumlah_trx || 0;
        document.getElementById('lap-rata').innerText   = formatRp(summary.rata_rata || 0);

        const labels    = Array.isArray(chart.labels) && chart.labels.length ? chart.labels : ['Belum Ada Data'];
        const values    = Array.isArray(chart.values) && chart.values.length ? chart.values.map(v => Number(v) || 0) : [0];
        const signature = JSON.stringify({
            minggu: activeLaporanMinggu,
            total: summary.total_pendapatan || 0,
            jumlah: summary.jumlah_trx || 0,
            labels,
            values
        });

        const canvasEl = document.getElementById('chartPenjualan');
        if (canvasEl && typeof Chart !== 'undefined') {
            const ctx = canvasEl.getContext('2d');

            if (!salesChartInstance) {
                salesChartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels,
                        datasets: [{
                            label: 'Omzet Penjualan (Rp)',
                            data: values,
                            backgroundColor: '#dc2626',
                            borderRadius: 4,
                            maxBarThickness: 180
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        animation: false,
                        plugins: {
                            legend: { display: true, position: 'top' }
                        },
                        scales: {
                            x: { grid: { display: false } },
                            y: {
                                beginAtZero: true,
                                border: { display: false },
                                grid: { color: '#f1f5f9' },
                                ticks: {
                                    callback: function(val) {
                                        return Number(val).toLocaleString('id-ID');
                                    }
                                }
                            }
                        }
                    }
                });
                lastLaporanSignature = signature;
            } else if (signature !== lastLaporanSignature) {
                salesChartInstance.data.labels = labels;
                salesChartInstance.data.datasets[0].data = values;
                salesChartInstance.update('none');
                lastLaporanSignature = signature;
            }
        }

        const listTop = document.getElementById('list-top-produk');
        if (listTop) {
            listTop.innerHTML = '';
            if (topProduct.length === 0) {
                listTop.innerHTML = '<p class="text-muted small">Belum ada data penjualan.</p>';
            } else {
                topProduct.forEach((tp, idx) => {
                    listTop.innerHTML += `
                        <div class="d-flex justify-content-between align-items-center ${idx < topProduct.length - 1 ? 'border-bottom pb-3 mb-3' : 'pt-1'}">
                            <div class="d-flex align-items-start gap-2">
                                <span class="badge bg-danger rounded-2 px-2 py-1 mt-1">#${idx + 1}</span>
                                <div>
                                    <div class="fw-bold small text-dark">${escapeHtml(tp.nama_produk)}</div>
                                    <div class="text-muted" style="font-size:0.75rem;">${tp.terjual} terjual</div>
                                </div>
                            </div>
                            <span class="fw-bold small text-success">${formatRp(tp.pendapatan)}</span>
                        </div>
                    `;
                });
            }
        }
    } catch (err) {
        console.error('Gagal memuat laporan:', err);
    }
}

async function logoutKasir() {
    await fetch('api/auth.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' })
    });
    window.location.href = 'index.html';
}