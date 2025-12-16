// Kunci untuk localStorage
const ORDERS_KEY = 'designku_orders';
const ADMIN_SESSION_KEY = 'designku_admin_session';

// Status awal pesanan
const INITIAL_STATUS = "Orderan Sudah Masuk..Menunggu Diproses Oleh Desainer";

// Variabel global untuk menyimpan data pesanan (semua)
let allOrders = [];

// =================================================
// Utility Functions (Admin)
// =================================================

/**
 * Utility function untuk meng-escape HTML.
 */
const escapeHTML = (str) => {
    if (!str) return '';
    return str.replace(/[&<>"']/g, (match) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[match]);
};

/**
 * Menampilkan atau menyembunyikan halaman berdasarkan ID (versi Admin).
 */
function showPage(pageId) {
    // Sembunyikan semua halaman
    document.querySelectorAll('.page-content').forEach(page => {
        page.style.display = 'none';
    });

    // Tampilkan halaman yang diminta
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.style.display = 'block';
    }
    
    // Gulir ke atas halaman
    window.scrollTo(0, 0);
}

/**
 * Menampilkan notifikasi global.
 */
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    const text = document.getElementById('notification-text');
    
    text.textContent = message;
    
    notification.classList.remove('bg-green-500', 'bg-red-500', 'text-white');

    if (type === 'success') {
        notification.classList.add('bg-green-500', 'text-white');
    } else {
        notification.classList.add('bg-red-500', 'text-white');
    }

    notification.classList.remove('translate-x-[150%]');
    
    setTimeout(() => {
        notification.classList.add('translate-x-[150%]');
    }, 3000);
}

/**
 * Mengambil semua pesanan dari localStorage.
 */
function getOrders() {
    return JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
}

/**
 * Menyimpan array pesanan ke localStorage.
 */
function saveOrders(orders) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    allOrders = orders; // Perbarui variabel global setelah penyimpanan
}

/**
 * Mengatur tampilan modal (buka/tutup).
 */
function toggleModal(modalId, show) {
    const modal = document.getElementById(modalId);
    if (show) {
        modal.classList.remove('hidden');
    } else {
        modal.classList.add('hidden');
    }
}

/**
 * Mendapatkan warna status untuk tabel admin.
 */
function getStatusColor(status) {
    if (status.includes("Selesai,Ulasan")) {
        return 'bg-green-100 text-green-800';
    }
    if (status.includes("Pembayaran Untuk Mendapatkan File")) {
        return 'bg-yellow-100 text-yellow-800';
    }
    if (status.includes("Diproses") || status.includes("Direview") || status.includes("Direvisi")) {
        return 'bg-blue-100 text-blue-800';
    }
    if (status.includes("Diambil Oleh Desainer")) {
        return 'bg-indigo-100 text-indigo-800';
    }
    return 'bg-gray-100 text-gray-800';
}

/**
 * Mengecek apakah admin sudah login.
 */
function isAdminLoggedIn() {
    return localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
}

// =================================================
// Fitur Baru: Filter, Sort, Search
// =================================================

/**
 * Mengisi opsi di dropdown filter status.
 */
function populateStatusFilter() {
    const statusFilter = document.getElementById('status-filter');
    const orders = getOrders();
    
    // Ambil semua status unik dari semua riwayat pesanan
    const allStatuses = new Set();
    orders.forEach(order => {
        order.statusHistory.forEach(history => {
            allStatuses.add(history.status);
        });
    });

    // Hapus opsi lama kecuali "Semua Status"
    statusFilter.innerHTML = '<option value="all">Semua Status</option>';
    
    // Tambahkan opsi status unik
    Array.from(allStatuses).sort().forEach(status => {
        const option = document.createElement('option');
        option.value = status;
        option.textContent = status;
        statusFilter.appendChild(option);
    });
}

/**
 * Menerapkan filter dan sorting pada data pesanan sebelum ditampilkan.
 */
function applyFiltersAndSort() {
    let filteredOrders = [...allOrders]; // Mulai dengan salinan semua pesanan
    
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const statusFilter = document.getElementById('status-filter').value;
    const sortBy = document.getElementById('sort-by').value;
    
    // 1. Filtering
    if (statusFilter !== 'all') {
        filteredOrders = filteredOrders.filter(order => {
            const latestStatus = order.statusHistory[order.statusHistory.length - 1].status;
            return latestStatus === statusFilter;
        });
    }

    if (searchTerm) {
        filteredOrders = filteredOrders.filter(order => {
            const idMatch = order.orderId.toLowerCase().includes(searchTerm);
            const nameMatch = order.name.toLowerCase().includes(searchTerm);
            return idMatch || nameMatch;
        });
    }

    // 2. Sorting
    filteredOrders.sort((a, b) => {
        // Ambil timestamp awal pesanan (asumsi elemen pertama di statusHistory)
        const dateA = new Date(a.statusHistory[0].timestamp).getTime();
        const dateB = new Date(b.statusHistory[0].timestamp).getTime();
        
        if (sortBy === 'latest') {
            // Terbaru: B - A
            return dateB - dateA; 
        } else {
            // Terlama: A - B
            return dateA - dateB; 
        }
    });

    // 3. Tampilkan hasil yang sudah difilter dan diurutkan
    renderOrdersToTable(filteredOrders);
}

/**
 * Export data pesanan yang SEDANG DITAMPILKAN ke CSV.
 */
function exportOrdersToCSV() {
    const orders = allOrders; // Mengambil semua pesanan untuk export lengkap
    
    if (orders.length === 0) {
        showNotification('Tidak ada data pesanan untuk di-export.', 'error');
        return;
    }
    
    // Header CSV
    const headers = [
        "ID Pesanan", "Nama Pelanggan", "No. WA Pelanggan", "Jasa", "Desainer", 
        "No. WA Desainer", "Deskripsi Kebutuhan", "Status Terakhir", "Tanggal Order", 
        "Ulasan Pelanggan"
    ];
    
    const csvRows = [];
    csvRows.push(headers.join(';')); // Header baris pertama
    
    // Data Rows
    orders.forEach(order => {
        const latestStatus = order.statusHistory[order.statusHistory.length - 1].status;
        const initialDate = new Date(order.statusHistory[0].timestamp).toLocaleString('id-ID');

        const row = [
            `"${order.orderId}"`,
            `"${order.name}"`,
            `"${order.phone}"`,
            `"${order.service}"`,
            `"${order.designerName || '-'}"`,
            `"${order.designerPhone || '-'}"`,
            `"${order.description.replace(/"/g, '""').replace(/\n/g, ' ')}"`, // Escape quotes dan ganti newline
            `"${latestStatus}"`,
            `"${initialDate}"`,
            `"${(order.review || '-').replace(/"/g, '""').replace(/\n/g, ' ')}"`
        ];
        csvRows.push(row.join(';'));
    });
    
    const csvString = csvRows.join('\n');
    
    // Membuat file dan men-trigger download
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', `data_pesanan_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Data berhasil di-export ke CSV!', 'success');
}

// =================================================
// Handler Logika Halaman (Admin)
// =================================================

/**
 * Handler untuk submit formulir login admin.
 */
function handleAdminLogin(event) {
    event.preventDefault();
    const username = document.getElementById('admin-username').value;
    const password = document.getElementById('admin-password').value;
    
    // Logika login sederhana (hardcoded)
    if (username === 'admin' && password === 'admin123') {
        localStorage.setItem(ADMIN_SESSION_KEY, 'true');
        showPage('page-admin');
        fetchOrdersAdmin(); // Muat data setelah login
        showNotification('Login berhasil. Selamat datang, Admin!', 'success');
    } else {
        showNotification('Username atau password salah.', 'error');
    }
}

/**
 * Handler untuk logout admin.
 */
function handleAdminLogout() {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    showPage('page-login-admin');
    showNotification('Anda telah logout.', 'success');
}

/**
 * Memuat data pesanan utama, menyimpan ke global, dan me-render.
 */
function fetchOrdersAdmin() {
    if (!isAdminLoggedIn()) {
        showPage('page-login-admin');
        return;
    }

    allOrders = getOrders(); // Muat semua pesanan ke variabel global
    populateStatusFilter(); // Isi filter status
    applyFiltersAndSort();  // Terapkan filter dan sort default/saat ini
}

/**
 * Merender (menampilkan) pesanan ke tabel (Digunakan oleh fetchOrdersAdmin dan applyFiltersAndSort).
 */
function renderOrdersToTable(ordersToDisplay) {
    const tableBody = document.getElementById('orders-table-body');

    if (ordersToDisplay.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="py-6 px-4 text-center text-gray-500">
                    Tidak ada pesanan yang sesuai dengan filter/pencarian.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = ordersToDisplay.map(order => {
        const latestStatus = order.statusHistory[order.statusHistory.length - 1];
        
        let reviewCellContent = '-';
        if (order.review) {
            reviewCellContent = `
                <button class="admin-action-review text-xs bg-gray-500 text-white py-1 px-2 rounded hover:bg-gray-600" data-id="${order.orderId}">
                    Lihat Ulasan
                </button>
            `;
        }

        const designerName = order.designerName || '-';

        let actionButtons = '';
        if (latestStatus.status === INITIAL_STATUS) {
            actionButtons = `
                <button class="admin-action-take text-xs bg-green-500 text-white py-1 px-2 rounded hover:bg-green-600" data-id="${order.orderId}">Ambil</button>
            `;
        } else if (!latestStatus.status.includes("Selesai,Ulasan")) {
             actionButtons = `
                <button class="admin-action-status text-xs bg-blue-500 text-white py-1 px-2 rounded hover:bg-blue-600" data-id="${order.orderId}">Update Status</button>
            `;
        }
        
        actionButtons += `
            <button class="admin-action-delete text-xs bg-red-500 text-white py-1 px-2 rounded hover:bg-red-600 ml-1" data-id="${order.orderId}">Hapus</button>
        `;
        
        const waMessage = `Halo ${escapeHTML(order.name)}, update untuk pesanan ID ${escapeHTML(order.orderId)}: \n\n*${escapeHTML(latestStatus.status)}*. \n\nTerima kasih!`;
        const waLink = `https://api.whatsapp.com/send?phone=${order.phone}&text=${encodeURIComponent(waMessage)}`;

        return `
            <tr class="hover:bg-gray-50">
                <td class="py-3 px-4 text-sm text-gray-700 font-mono">${escapeHTML(order.orderId)}</td>
                <td class="py-3 px-4 text-sm text-gray-700">${escapeHTML(order.name)}</td>
                <td class="py-3 px-4 text-sm text-gray-700">
                    <a href="${waLink}" target="_blank" class="text-green-600 hover:text-green-800 hover:underline" title="Kirim Notifikasi WA">
                        ${escapeHTML(order.phone)} <i data-lucide="send" class="h-3 w-3 inline-block"></i>
                    </a>
                </td>
                <td class="py-3 px-4 text-sm text-gray-700">${escapeHTML(order.service)}</td>
                <td class="py-3 px-4 text-sm text-gray-700">${escapeHTML(designerName)}</td>
                <td class="py-3 px-4 text-sm text-gray-700">
                    <span class="px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(latestStatus.status)}">
                        ${escapeHTML(latestStatus.status)}
                    </span>
                </td>
                <td class="py-3 px-4 text-sm text-gray-700">
                    ${reviewCellContent}
                </td>
                <td class="py-3 px-4 text-sm text-gray-700">
                    <button class="admin-action-detail text-xs bg-gray-500 text-white py-1 px-2 rounded hover:bg-gray-600" data-id="${order.orderId}">Lihat</button>
                </td>
                <td class="py-3 px-4 text-sm text-gray-700 space-x-1">
                    ${actionButtons}
                </td>
            </tr>
        `;
    }).join('');
    
    lucide.createIcons();
}

/**
 * Handler untuk klik tombol aksi di tabel admin.
 */
function handleAdminActions(event) {
    const target = event.target.closest('button'); 
    if (!target) return;
    
    const orderId = target.dataset.id;
    if (!orderId) return; 
    
    // Gunakan allOrders yang sudah dimuat
    const orders = allOrders; 
    const order = orders.find(o => o.orderId === orderId);
    if (!order) return;
    
    if (target.classList.contains('admin-action-take')) {
        document.getElementById('admin-take-order-id').value = orderId;
        document.getElementById('admin-take-order-id-display').textContent = orderId;
        document.getElementById('admin-take-order-name').textContent = order.name;
        document.getElementById('admin-designer-name').value = '';
        document.getElementById('admin-designer-phone').value = '';
        toggleModal('admin-take-order-modal', true);
    }
    
    if (target.classList.contains('admin-action-status')) {
        document.getElementById('admin-status-order-id').value = orderId;
        document.getElementById('admin-status-order-id-display').textContent = orderId;
        document.getElementById('admin-status-order-name').textContent = order.name;
        document.getElementById('admin-new-status').value = ''; 
        toggleModal('admin-status-modal', true);
    }
    
    if (target.classList.contains('admin-action-delete')) {
        document.getElementById('admin-delete-order-id').value = orderId;
        toggleModal('admin-delete-confirm-modal', true);
    }
    
    if (target.classList.contains('admin-action-detail')) {
        document.getElementById('admin-detail-id').textContent = order.orderId;
        document.getElementById('admin-detail-name').textContent = order.name;
        document.getElementById('admin-detail-phone').textContent = order.phone;
        document.getElementById('admin-detail-service').textContent = order.service;
        document.getElementById('admin-detail-description').textContent = order.description;
        toggleModal('admin-detail-modal', true);
    }
    
    if (target.classList.contains('admin-action-review')) {
        document.getElementById('admin-review-order-id').textContent = order.orderId;
        document.getElementById('admin-review-name').textContent = order.name;
        document.getElementById('admin-review-text').textContent = order.review; 
        toggleModal('admin-review-modal', true);
    }
}

/**
 * Handler untuk konfirmasi ambil pesanan.
 */
function handleTakeOrder(event) {
    event.preventDefault();
    const orderId = document.getElementById('admin-take-order-id').value;
    const designerName = document.getElementById('admin-designer-name').value;
    const designerPhone = document.getElementById('admin-designer-phone').value;
    
    if (!designerName.trim() || !designerPhone.trim()) {
        showNotification('Nama Desainer dan Nomor WA tidak boleh kosong.', 'error');
        return;
    }
    
    try {
        let orders = getOrders();
        const orderIndex = orders.findIndex(o => o.orderId === orderId);
        
        if (orderIndex !== -1) {
            const newStatus = "Pesanan Sudah Diambil Oleh Desainer,Anda Akan Segera Dihubungi";
            orders[orderIndex].statusHistory.push({
                status: newStatus,
                timestamp: new Date().toISOString()
            });
            
            orders[orderIndex].designerName = designerName;
            orders[orderIndex].designerPhone = designerPhone;
            
            saveOrders(orders);
            showNotification('Pesanan berhasil diambil!', 'success');
            fetchOrdersAdmin(); // Muat ulang dengan fitur baru
        } else {
            showNotification('Pesanan tidak ditemukan.', 'error');
        }
    } catch (error) {
        console.error('Error taking order:', error);
        showNotification('Gagal mengambil pesanan.', 'error');
    }
    
    toggleModal('admin-take-order-modal', false);
}

/**
 * Handler untuk konfirmasi update status.
 */
function handleStatusUpdate(event) {
    event.preventDefault();
    const orderId = document.getElementById('admin-status-order-id').value;
    const newStatus = document.getElementById('admin-new-status').value;
    
    if (!newStatus) {
        showNotification('Silakan pilih status baru.', 'error');
        return;
    }
    
    try {
        let orders = getOrders();
        const orderIndex = orders.findIndex(o => o.orderId === orderId);
        
        if (orderIndex !== -1) {
            orders[orderIndex].statusHistory.push({
                status: newStatus,
                timestamp: new Date().toISOString()
            });
            saveOrders(orders);
            showNotification('Status pesanan berhasil diperbarui!', 'success');
            fetchOrdersAdmin(); // Muat ulang dengan fitur baru
        } else {
            showNotification('Pesanan tidak ditemukan.', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showNotification('Gagal memperbarui status.', 'error');
    }
    
    toggleModal('admin-status-modal', false);
}

/**
 * Handler untuk konfirmasi hapus pesanan.
 */
function handleDeleteConfirm() {
    const orderId = document.getElementById('admin-delete-order-id').value;
    
    try {
        let orders = getOrders();
        const updatedOrders = orders.filter(o => o.orderId !== orderId);
        saveOrders(updatedOrders);
        
        showNotification('Pesanan berhasil dihapus!', 'success');
        fetchOrdersAdmin(); // Muat ulang dengan fitur baru
    } catch (error) {
        console.error('Error deleting order:', error);
        showNotification('Gagal menghapus pesanan.', 'error');
    }
    
    toggleModal('admin-delete-confirm-modal', false);
}


// =================================================
// Event Listeners (Admin)
// =================================================

document.addEventListener('DOMContentLoaded', () => {
    // Inisialisasi Lucide Icons
    lucide.createIcons();
    
    // Tampilkan halaman yang sesuai (login atau dashboard)
    if (isAdminLoggedIn()) {
        showPage('page-admin');
        fetchOrdersAdmin(); // Muat data jika sudah login
    } else {
        showPage('page-login-admin');
    }

    // Form Submit: Login Admin
    document.getElementById('login-admin-form').addEventListener('submit', handleAdminLogin);
    
    // Tombol Logout Admin
    document.getElementById('admin-logout-button').addEventListener('click', handleAdminLogout);
    
    // Tombol Refresh Admin
    document.getElementById('admin-refresh-button').addEventListener('click', fetchOrdersAdmin);
    
    // Tombol Export CSV
    document.getElementById('export-orders-button').addEventListener('click', exportOrdersToCSV);
    
    // Dashboard Actions (menggunakan event delegation)
    document.getElementById('orders-table-body').addEventListener('click', handleAdminActions);
    
    // Event listener untuk Filter, Sort, dan Search (memanggil fungsi yang sama)
    document.getElementById('search-input').addEventListener('input', applyFiltersAndSort);
    document.getElementById('status-filter').addEventListener('change', applyFiltersAndSort);
    document.getElementById('sort-by').addEventListener('change', applyFiltersAndSort);
    
    // Modal: Admin Status
    document.getElementById('admin-status-form').addEventListener('submit', handleStatusUpdate);
    document.getElementById('admin-status-cancel').addEventListener('click', () => toggleModal('admin-status-modal', false));
    
    // Modal: Admin Take Order
    document.getElementById('admin-take-order-form').addEventListener('submit', handleTakeOrder);
    document.getElementById('admin-take-order-cancel').addEventListener('click', () => toggleModal('admin-take-order-modal', false));
    
    // Modal: Admin Delete
    document.getElementById('admin-delete-confirm').addEventListener('click', handleDeleteConfirm);
    document.getElementById('admin-delete-cancel').addEventListener('click', () => toggleModal('admin-delete-confirm-modal', false));
    
    // Modal: Admin Detail
    document.getElementById('admin-detail-close').addEventListener('click', () => toggleModal('admin-detail-modal', false));
    
    // Modal: Admin Review
    document.getElementById('admin-review-close').addEventListener('click', () => toggleModal('admin-review-modal', false));
});