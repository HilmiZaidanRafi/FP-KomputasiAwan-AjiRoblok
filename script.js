// Kunci untuk localStorage
const ORDERS_KEY = 'designku_orders';

// Status awal pesanan
const INITIAL_STATUS = "Orderan Sudah Masuk..Menunggu Diproses Oleh Desainer";

// =============================================
// ===== DATA HARGA DAN PEMBAYARAN =====
// =============================================
const PRICE_LIST = {
    "Desain Logo": 300000,
    "Desain UI/UX": 800000,
    "Desain Konten Sosmed": 500000,
    "Desain Banner/Spanduk": 150000,
    "Lainnya": 100000 // Harga default jika "Lainnya"
};

// No. WhatsApp Admin untuk Konfirmasi Pembayaran (gunakan format internasional 62)
const ADMIN_WA_NUMBER = '6287734237040'; 

// Daftar Rekening Bank
const BANK_ACCOUNTS = [
    { bank: "Bank BCA", number: "1234-567-890", name: "PT Design Kreatif" },
    { bank: "Bank Mandiri", number: "9876-543-210", name: "PT Design Kreatif" },
    { bank: "Bank BNI", number: "1122-334-455", name: "PT Design Kreatif" }
];

// Status yang memicu TAMPILAN PEMBAYARAN (sesuai permintaan user)
const PAYMENT_STATUS_TRIGGER = "Desain Sudah Selesai,Silahkan Lakukan Pembayaran Untuk Mendapatkan File Asli";


// =================================================
// Utility Functions (User)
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
 * Menampilkan atau menyembunyikan halaman berdasarkan ID (versi User).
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
    
    // Tutup menu mobile jika terbuka
    document.getElementById('mobile-menu').classList.add('hidden');
    document.getElementById('mobile-menu-icon-open').classList.remove('hidden');
    document.getElementById('mobile-menu-icon-close').classList.add('hidden');
    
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
}

/**
 * Menghasilkan ID Pesanan unik.
 */
function generateOrderId() {
    return 'DK-' + Date.now().toString().slice(-6) + Math.random().toString().slice(2, 5).toUpperCase();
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
 * Menghasilkan HTML untuk daftar rekening bank dengan tombol salin.
 */
function generateBankListHTML() {
    let html = '';
    BANK_ACCOUNTS.forEach((account) => {
        // Menggunakan data-number untuk tombol salin
        html += `
            <div class="p-4 bg-white border border-gray-200 rounded-lg shadow-sm flex items-center justify-between">
                <div>
                    <p class="text-sm font-semibold">${account.bank}</p>
                    <p class="text-xl font-mono text-gray-800 mt-0.5">${account.number}</p>
                    <p class="text-xs text-gray-500">A.N. ${account.name}</p>
                </div>
                <button 
                    class="copy-btn bg-gray-200 text-gray-700 text-sm font-medium py-1 px-3 rounded-md hover:bg-gray-300 transition duration-150" 
                    data-clipboard-text="${account.number.replace(/-/g, '')}">
                    Salin
                </button>
            </div>
        `;
    });
    return html;
}

/**
 * Mengaktifkan fungsionalitas tombol salin setelah konten dimuat.
 */
function activateCopyButtons() {
    document.querySelectorAll('.copy-btn').forEach(button => {
        // Kloning elemen untuk menghapus event listener lama
        const newButton = button.cloneNode(true);
        button.parentNode.replaceChild(newButton, button);
        
        newButton.addEventListener('click', (e) => {
            const textToCopy = e.currentTarget.getAttribute('data-clipboard-text');
            navigator.clipboard.writeText(textToCopy).then(() => {
                showNotification(`Rekening ${textToCopy} disalin!`, 'success');
                // Efek visual sementara
                e.currentTarget.textContent = 'Disalin!';
                setTimeout(() => {
                    e.currentTarget.textContent = 'Salin';
                }, 1500);
            }).catch(() => {
                showNotification('Gagal menyalin. Silakan salin manual.', 'error');
            });
        });
    });
}

/**
 * [MODIFIKASI] Memproses Konfirmasi WA dengan format pesan yang diminta.
 */
function handleWhatsAppConfirmation(order) {
    const customerName = order.name; 
    const totalPayment = order.price; 
    
    // Format harga ke Rupiah
    const formattedTotal = new Intl.NumberFormat('id-ID', { 
        style: 'currency', 
        currency: 'IDR', 
        minimumFractionDigits: 0 
    }).format(totalPayment); 
    
    // Teks WhatsApp yang diminta: "Hallo Admin,Saya (nama pelanggan) Sudah Melakukan Pembayaran Sebesar (Total harga),Mohon Dicek Ya"
    const waText = `Hallo Admin,Saya ${customerName} Sudah Melakukan Pembayaran Sebesar ${formattedTotal},Mohon Dicek Ya (ID Pesanan: ${order.orderId})`;
    
    // Encode dan buka link WhatsApp
    const encodedText = encodeURIComponent(waText);
    const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodedText}`;
    
    window.open(waLink, '_blank');
    showNotification('Membuka WhatsApp untuk mengirim konfirmasi.', 'success');
}


// =================================================
// Handler Logika Halaman (User)
// =================================================

/**
 * Handler untuk submit formulir pemesanan.
 */
function handleOrderSubmit(event) {
    event.preventDefault();
    
    const name = document.getElementById('order-name').value;
    const phone = document.getElementById('order-phone').value;
    const service = document.getElementById('order-service').value;
    const description = document.getElementById('order-description').value;
    const orderId = generateOrderId();
    
    // Ambil harga dari PRICE_LIST
    const price = PRICE_LIST[service] || PRICE_LIST["Lainnya"];
    
    const newOrder = {
        orderId: orderId,
        name: name,
        phone: phone,
        service: service,
        price: price, 
        description: description,
        review: null, 
        designerName: null, 
        designerPhone: null, 
        statusHistory: [
            {
                status: INITIAL_STATUS,
                timestamp: new Date().toISOString()
            }
        ]
    };
    
    try {
        let orders = getOrders();
        orders.push(newOrder);
        saveOrders(orders);
        
        document.getElementById('order-form').reset();
        
        document.getElementById('order-success-id').textContent = newOrder.orderId;
        toggleModal('order-success-modal', true);
        
        navigator.clipboard.writeText(newOrder.orderId).then(() => {
            showNotification('ID Pesanan disalin ke clipboard!', 'success');
        }).catch(err => {
            console.error('Gagal menyalin ID:', err);
            showNotification('Pesanan berhasil! Gagal menyalin ID.', 'error');
        });

    } catch (error) {
        console.error('Error saving order:', error);
        showNotification('Gagal menyimpan pesanan. Coba lagi.', 'error');
    }
}

/**
 * [DIMODIFIKASI] Handler untuk submit formulir pelacakan pesanan.
 */
function handleTrackOrder(event) {
    event.preventDefault();
    
    const orderIdToTrack = document.getElementById('track-order-id').value;
    const orders = getOrders();
    const order = orders.find(o => o.orderId === orderIdToTrack);

    const resultContainer = document.getElementById('track-result-container');
    const notFoundContainer = document.getElementById('track-not-found');
    const reviewFormContainer = document.getElementById('track-review-container');
    const existingReviewContainer = document.getElementById('track-existing-review');
    const existingReviewText = document.getElementById('existing-review-text');
    const reviewOrderIdInput = document.getElementById('review-order-id');
    const designerInfoContainer = document.getElementById('track-designer-info');
    const designerNameEl = document.getElementById('track-designer-name');
    const designerWaLinkEl = document.getElementById('track-designer-wa-link');

    // [BARU] Ambil elemen info pembayaran bank
    const paymentSection = document.getElementById('payment-bank-section');
    const paymentAmountDisplay = document.getElementById('payment-total-amount');
    const bankListContainer = document.getElementById('bank-list-container');
    const confirmButton = document.getElementById('confirm-payment-button');

    // Sembunyikan semua kontainer dinamis di awal
    reviewFormContainer.classList.add('hidden');
    existingReviewContainer.classList.add('hidden');
    designerInfoContainer.classList.add('hidden');
    paymentSection.classList.add('hidden'); // Sembunyikan info pembayaran bank

    if (order) {
        document.getElementById('track-result-id').textContent = order.orderId;
        document.getElementById('track-result-name').textContent = order.name;
        document.getElementById('track-result-service').textContent = order.service;
        
        const latestStatus = order.statusHistory[order.statusHistory.length - 1];
        const orderStatus = latestStatus.status; // Ambil status terakhir
        
        document.getElementById('track-latest-status').innerHTML = `
            <p class="font-semibold">${orderStatus}</p>
            <p class="text-sm mt-1">${new Date(latestStatus.timestamp).toLocaleString('id-ID')}</p>
        `;

        const historyContainer = document.getElementById('track-status-history');
        historyContainer.innerHTML = ''; 
        
        order.statusHistory.slice().reverse().forEach((historyItem, index) => {
            const isFirst = index === 0;
            historyContainer.innerHTML += `
                <li class="ml-4">
                    <div class="absolute w-3 h-3 ${isFirst ? 'bg-blue-600' : 'bg-gray-400'} rounded-full mt-1.5 -left-1.5 border border-white"></div>
                    <time class="mb-1 text-sm font-normal leading-none text-gray-500">${new Date(historyItem.timestamp).toLocaleString('id-ID')}</time>
                    <h3 class="text-lg font-semibold ${isFirst ? 'text-gray-900' : 'text-gray-700'}">${historyItem.status}</h3>
                </li>
            `;
        });

        resultContainer.classList.remove('hidden');
        notFoundContainer.classList.add('hidden');
        
        if (order.designerName && order.designerPhone) {
            designerInfoContainer.classList.remove('hidden');
            designerNameEl.textContent = order.designerName;
            const waTemplate = `Halo Kak ${order.designerName}, Saya ${order.name} dengan nomor order ${order.orderId} ingin konfirmasi terkait detail desain, bisa kita diskusi?`;
            const waUrl = `https://api.whatsapp.com/send?phone=${order.designerPhone}&text=${encodeURIComponent(waTemplate)}`;
            designerWaLinkEl.href = waUrl;
        }

        // LOGIKA PEMBAYARAN BANK: Cek apakah status sesuai trigger
        if (orderStatus === PAYMENT_STATUS_TRIGGER) {
            paymentSection.classList.remove('hidden'); // Tampilkan bagian pembayaran bank
            
            // Tampilkan total pembayaran
            paymentAmountDisplay.textContent = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(order.price);

            // Masukkan daftar bank
            bankListContainer.innerHTML = generateBankListHTML();
            
            // Aktifkan fungsionalitas tombol Salin
            activateCopyButtons();
            
            // Aktifkan tombol Konfirmasi Pembayaran WA
            confirmButton.onclick = () => {
                handleWhatsAppConfirmation(order); 
            };

        } else {
            paymentSection.classList.add('hidden'); // Sembunyikan jika status belum selesai
            confirmButton.onclick = null; 
        }

        // Cek apakah sudah selesai dan butuh review
        if (orderStatus === "Pembayaran dan Desain Sudah Selesai,Ulasan Kamu Sangat Berarti Bagi Kami") {
            if (order.review) {
                existingReviewText.textContent = `"${order.review}"`;
                existingReviewContainer.classList.remove('hidden');
                reviewFormContainer.classList.add('hidden');
            } else {
                reviewOrderIdInput.value = order.orderId;
                document.getElementById('review-text').value = '';
                reviewFormContainer.classList.remove('hidden');
                existingReviewContainer.classList.add('hidden');
            }
        }
        
        // Panggil ini agar icon Lucide yang baru (wallet, send) muncul jika konten dimuat dinamis
        if (typeof lucide !== 'undefined') {
            lucide.createIcons(); 
        }

    } else {
        resultContainer.classList.add('hidden');
        notFoundContainer.classList.remove('hidden');
    }
}

/**
 * Handler untuk submit formulir ulasan.
 */
function handleReviewSubmit(event) {
    event.preventDefault();
    const orderId = document.getElementById('review-order-id').value;
    const reviewText = document.getElementById('review-text').value;

    if (!reviewText.trim()) {
        showNotification('Ulasan tidak boleh kosong.', 'error');
        return;
    }

    try {
        let orders = getOrders();
        const orderIndex = orders.findIndex(o => o.orderId === orderId);

        if (orderIndex !== -1) {
            orders[orderIndex].review = reviewText;
            saveOrders(orders);
            showNotification('Terima kasih atas ulasan Anda!', 'success');
            
            // Update UI pelacakan
            document.getElementById('track-review-container').classList.add('hidden');
            document.getElementById('existing-review-text').textContent = `"${reviewText}"`;
            document.getElementById('track-existing-review').classList.remove('hidden');
        } else {
            showNotification('Gagal menemukan pesanan untuk disimpan.', 'error');
        }
    } catch (error) {
        console.error('Error submitting review:', error);
        showNotification('Terjadi kesalahan saat mengirim ulasan.', 'error');
    }
}


// =================================================
// Event Listeners (User)
// =================================================

document.addEventListener('DOMContentLoaded', () => {
    // Form Submit: Order
    document.getElementById('order-form').addEventListener('submit', handleOrderSubmit);

    // Form Submit: Track
    document.getElementById('track-order-form').addEventListener('submit', handleTrackOrder);
    
    // Form Submit: Review
    document.getElementById('review-form').addEventListener('submit', handleReviewSubmit);

    // Modal: Order Success
    document.getElementById('order-success-close').addEventListener('click', () => {
        toggleModal('order-success-modal', false);
        const orderId = document.getElementById('order-success-id').textContent;
        document.getElementById('track-order-id').value = orderId;
        showPage('page-track');
        handleTrackOrder({ preventDefault: () => {} }); // Langsung trigger pencarian
    });
});