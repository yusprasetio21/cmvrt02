// ==========================================
// SUPABASE CONFIGURATION
// ==========================================

const SUPABASE_URL = 'https://kxyluvntosmosbyybwqe.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4eWx1dm50b3Ntb3NieXlid3FlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU5MjI5NDUsImV4cCI6MjA5MTQ5ODk0NX0.CMJ2g5zLRoGuMGc4z7Tj3Ti5oqYM3uE8BOpP73P5xF4';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const TABLE_WARGA = 'rt02_warga';
const TABLE_RUMAH = 'rt02_nomor_rumah';

let wargaData = [];
let rumahData = [];
let childCount = 0;

// ==========================================
// DATABASE OPERATIONS
// ==========================================

async function loadDataFromSupabase() {
    try {
        const { data, error } = await supabaseClient
            .from(TABLE_WARGA)
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        wargaData = data || [];
        return wargaData;
    } catch (error) {
        console.error('Error loading warga data:', error);
        return [];
    }
}

async function loadRumahData() {
    try {
        const { data, error } = await supabaseClient
            .from(TABLE_RUMAH)
            .select('*')
            .order('blok', { ascending: true })
            .order('nomor', { ascending: true });
        if (error) throw error;
        rumahData = data || [];
        return rumahData;
    } catch (error) {
        console.error('Error loading rumah data:', error);
        return [];
    }
}

async function addHouseNumberToDB(blok, nomor) {
    try {
        const { data, error } = await supabaseClient
            .from(TABLE_RUMAH)
            .insert([{ blok, nomor, created_at: new Date().toISOString() }])
            .select();
        if (error) throw error;
        return data;
    } catch (error) {
        console.error('Error adding house number:', error);
        throw error;
    }
}

async function deleteHouseNumberFromDB(id) {
    try {
        const { error } = await supabaseClient
            .from(TABLE_RUMAH)
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error deleting house number:', error);
        throw error;
    }
}

async function insertDataToSupabase(formData) {
    try {
        const { data, error } = await supabaseClient
            .from(TABLE_WARGA)
            .insert([formData])
            .select();
        if (error) throw error;
        return data;
    } catch (error) {
        console.error('Error inserting data:', error);
        throw error;
    }
}

async function deleteDataFromSupabase(id) {
    try {
        const { error } = await supabaseClient
            .from(TABLE_WARGA)
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error deleting data:', error);
        throw error;
    }
}

async function checkHouseNumberExists(nomorRumah) {
    try {
        const { data, error } = await supabaseClient
            .from(TABLE_WARGA)
            .select('id')
            .eq('nomor_rumah', nomorRumah);
        if (error) throw error;
        return data && data.length > 0;
    } catch (error) {
        console.error('Error checking house number:', error);
        return false;
    }
}

// ==========================================
// POPULATE DROPDOWN NOMOR RUMAH
// ==========================================

function populateHouseNumbers() {
    const select = document.getElementById('nomorRumah');
    if (!select) return;
    
    select.innerHTML = '<option value="">Pilih Nomor Rumah</option>';
    
    // Group by blok
    const grouped = {};
    rumahData.forEach(rumah => {
        if (!grouped[rumah.blok]) grouped[rumah.blok] = [];
        grouped[rumah.blok].push(rumah);
    });
    
    for (const [blok, numbers] of Object.entries(grouped)) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = `Blok ${blok}`;
        numbers.forEach(rumah => {
            const option = document.createElement('option');
            option.value = rumah.nomor;
            option.textContent = rumah.nomor;
            optgroup.appendChild(option);
        });
        select.appendChild(optgroup);
    }
}

// ==========================================
// ADMIN - HOUSE NUMBER MANAGEMENT
// ==========================================

function showHouseNumberModal() {
    document.getElementById('houseNumberModal').classList.add('active');
    loadBlokNumbers();
}

function closeHouseNumberModal(e) {
    if (!e || e.target === e.currentTarget) {
        document.getElementById('houseNumberModal').classList.remove('active');
    }
}

async function loadBlokNumbers() {
    const blok = document.getElementById('blokSelect').value;
    const filtered = rumahData.filter(r => r.blok === blok);
    const container = document.getElementById('numbersList');
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="text-center py-8 text-gray-500">Belum ada nomor rumah di blok ini</div>';
        return;
    }
    
    container.innerHTML = filtered.map(rumah => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <span class="font-medium">${rumah.nomor}</span>
            <button onclick="deleteHouseNumber(${rumah.id})" class="text-red-500 hover:text-red-700 p-1">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
            </button>
        </div>
    `).join('');
}

async function addHouseNumber() {
    const blok = document.getElementById('blokSelect').value;
    const newNumber = document.getElementById('newNumberInput').value.trim();
    
    if (!newNumber) {
        showToast('Masukkan nomor rumah', 'error');
        return;
    }
    
    // Check if already exists
    const exists = rumahData.some(r => r.blok === blok && r.nomor === newNumber);
    if (exists) {
        showToast('Nomor rumah sudah ada!', 'error');
        return;
    }
    
    try {
        await addHouseNumberToDB(blok, newNumber);
        await loadRumahData();
        populateHouseNumbers();
        loadBlokNumbers();
        document.getElementById('newNumberInput').value = '';
        showToast('Nomor rumah berhasil ditambahkan', 'success');
    } catch (error) {
        showToast('Gagal menambahkan nomor rumah', 'error');
    }
}

async function deleteHouseNumber(id) {
    if (!confirm('Hapus nomor rumah ini? Data warga yang terkait tidak akan terhapus.')) return;
    
    try {
        await deleteHouseNumberFromDB(id);
        await loadRumahData();
        populateHouseNumbers();
        loadBlokNumbers();
        showToast('Nomor rumah berhasil dihapus', 'success');
    } catch (error) {
        showToast('Gagal menghapus nomor rumah', 'error');
    }
}

// ==========================================
// FORM FUNCTIONS
// ==========================================

function toggleStatusFields() {
    const statusSewa = document.getElementById('statusSewa').checked;
    const sewaFields = document.getElementById('sewaFields');
    if (statusSewa) {
        sewaFields.classList.remove('hidden');
    } else {
        sewaFields.classList.add('hidden');
    }
}

function addChild() {
    childCount++;
    const container = document.getElementById('childrenContainer');
    const emptyMsg = container.querySelector('p');
    if (emptyMsg) emptyMsg.remove();
    
    const childDiv = document.createElement('div');
    childDiv.className = 'child-item flex gap-2 items-start';
    childDiv.id = `child-${childCount}`;
    childDiv.innerHTML = `
        <input type="text" class="form-input flex-1" placeholder="Nama anak ke-${childCount}" name="anak[]">
        <button type="button" onclick="removeChild(${childCount})" class="p-2 text-red-500 hover:bg-red-50 rounded-lg">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
        </button>
    `;
    container.appendChild(childDiv);
}

function removeChild(id) {
    const childEl = document.getElementById(`child-${id}`);
    if (childEl) {
        childEl.remove();
        const container = document.getElementById('childrenContainer');
        if (container.querySelectorAll('.child-item').length === 0) {
            container.innerHTML = '<p class="text-sm italic text-gray-400">Belum ada data anak. Klik "Tambah Anak" untuk menambahkan.</p>';
        }
    }
}

async function handleSubmit(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading-spinner"></div> Memproses...';
    
    try {
        const nomorRumah = document.getElementById('nomorRumah').value;
        const exists = await checkHouseNumberExists(nomorRumah);
        if (exists) {
            showToast('Nomor rumah sudah terdaftar!', 'error');
            return;
        }
        
        const childrenInputs = document.querySelectorAll('input[name="anak[]"]');
        const anak = [];
        childrenInputs.forEach(input => {
            if (input.value.trim()) anak.push(input.value.trim());
        });
        
        const isSewa = document.getElementById('statusSewa').checked;
        const formData = {
            nomor_rumah: nomorRumah,
            nama_lengkap: document.getElementById('namaLengkap').value,
            no_wa: document.getElementById('noWa').value,
            status: document.querySelector('input[name="statusKepemilikan"]:checked').value,
            nama_pasangan: document.getElementById('namaPasangan').value || null,
            anak: anak,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        if (isSewa) {
            formData.nama_pemilik = document.getElementById('namaPemilik').value || null;
            formData.wa_pemilik = document.getElementById('waPemilik').value || null;
        }
        
        await insertDataToSupabase(formData);
        await loadDataFromSupabase();
        
        e.target.reset();
        document.getElementById('sewaFields').classList.add('hidden');
        document.getElementById('childrenContainer').innerHTML = '<p class="text-sm italic text-gray-400">Belum ada data anak. Klik "Tambah Anak" untuk menambahkan.</p>';
        childCount = 0;
        
        if (!document.getElementById('pageForm').classList.contains('hidden')) {
            updateStats();
            renderBothViews();
        }
        
        showToast('Data berhasil dikirim!', 'success');
    } catch (error) {
        showToast('Gagal mengirim data: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// ==========================================
// RENDER FUNCTIONS (Table + Card)
// ==========================================

function renderBothViews() {
    renderTableView();
    renderCardView();
}

function renderTableView(data = null) {
    const tbody = document.getElementById('tableBody');
    const emptyState = document.getElementById('emptyState');
    const tableData = data || wargaData;
    
    if (!tbody) return;
    
    if (tableData.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    
    if (emptyState) emptyState.classList.add('hidden');
    
    tbody.innerHTML = tableData.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td><strong>${escapeHtml(item.nomor_rumah)}</strong></td>
            <td>${escapeHtml(item.nama_lengkap)}</td>
            <td><a href="https://wa.me/${escapeHtml(item.no_wa)}" target="_blank" class="text-teal-600 hover:underline">${escapeHtml(item.no_wa)}</a></td>
            <td><span class="badge ${item.status === 'pemilik' ? 'badge-pemilik' : 'badge-sewa'}">${item.status === 'pemilik' ? 'Pemilik' : 'Sewa'}</span></td>
            <td>${escapeHtml(item.nama_pasangan) || '-'}</td>
            <td>${item.anak && item.anak.length > 0 ? escapeHtml(item.anak.join(', ')) : '-'}</td>
            <td>
                <div class="flex gap-2">
                    <button onclick="viewDetail(${item.id})" class="btn-secondary !py-1 !px-3 !text-xs">Detail</button>
                    <button onclick="deleteData(${item.id})" class="btn-danger !py-1 !px-3">Hapus</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderCardView(data = null) {
    const container = document.getElementById('cardContainer');
    const emptyState = document.getElementById('emptyState');
    const tableData = data || wargaData;
    
    if (!container) return;
    
    if (tableData.length === 0) {
        container.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    
    if (emptyState) emptyState.classList.add('hidden');
    
    container.innerHTML = tableData.map((item, index) => `
        <div class="warga-card p-4">
            <div class="flex items-start justify-between mb-3">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <span class="badge ${item.status === 'pemilik' ? 'badge-pemilik' : 'badge-sewa'}">${item.status === 'pemilik' ? 'Pemilik' : 'Sewa'}</span>
                        <span class="text-xs text-gray-500">#${index + 1}</span>
                    </div>
                    <h3 class="font-bold text-lg">${escapeHtml(item.nama_lengkap)}</h3>
                    <p class="text-sm text-gray-500">${escapeHtml(item.nomor_rumah)}</p>
                </div>
                <div class="flex gap-2">
                    <button onclick="viewDetail(${item.id})" class="text-teal-600 hover:text-teal-800 p-1">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                        </svg>
                    </button>
                    <button onclick="deleteData(${item.id})" class="text-red-500 hover:text-red-700 p-1">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-sm">
                <div>
                    <p class="text-xs text-gray-500">No WhatsApp</p>
                    <a href="https://wa.me/${escapeHtml(item.no_wa)}" target="_blank" class="text-teal-600">${escapeHtml(item.no_wa)}</a>
                </div>
                <div>
                    <p class="text-xs text-gray-500">Pasangan</p>
                    <p>${escapeHtml(item.nama_pasangan) || '-'}</p>
                </div>
                ${item.anak && item.anak.length > 0 ? `
                <div class="col-span-2">
                    <p class="text-xs text-gray-500">Anak</p>
                    <p class="text-sm">${escapeHtml(item.anak.join(', '))}</p>
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function filterTable() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filtered = wargaData.filter(item => 
        (item.nama_lengkap && item.nama_lengkap.toLowerCase().includes(searchTerm)) ||
        (item.nomor_rumah && item.nomor_rumah.toLowerCase().includes(searchTerm))
    );
    renderTableView(filtered);
    renderCardView(filtered);
}

// ==========================================
// ADMIN FUNCTIONS
// ==========================================

function showLoginModal() {
    document.getElementById('loginModal').classList.add('active');
}

function closeLoginModal(e) {
    if (!e || e.target === e.currentTarget) {
        document.getElementById('loginModal').classList.remove('active');
        document.getElementById('loginError').classList.add('hidden');
    }
}

function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    if (username === 'admin' && password === 'adminrt02') {
        closeLoginModal();
        showAdminPage();
        showToast('Login berhasil!', 'success');
    } else {
        document.getElementById('loginError').classList.remove('hidden');
        document.getElementById('loginPassword').value = '';
    }
}

async function showAdminPage() {
    document.getElementById('pageForm').classList.add('hidden');
    document.getElementById('pageAdmin').classList.remove('hidden');
    await loadDataFromSupabase();
    await loadRumahData();
    updateStats();
    renderBothViews();
}

function logout() {
    document.getElementById('pageAdmin').classList.add('hidden');
    document.getElementById('pageForm').classList.remove('hidden');
    showToast('Berhasil logout', 'success');
}

function updateStats() {
    document.getElementById('totalWarga').textContent = wargaData.length;
    document.getElementById('totalPemilik').textContent = wargaData.filter(w => w.status === 'pemilik').length;
    document.getElementById('totalPenyewa').textContent = wargaData.filter(w => w.status === 'sewa').length;
    document.getElementById('totalRumahTerisi').textContent = new Set(wargaData.map(w => w.nomor_rumah)).size;
}

function viewDetail(id) {
    const item = wargaData.find(w => w.id === id);
    if (!item) return;
    
    const content = document.getElementById('detailContent');
    content.innerHTML = `
        <div class="space-y-3">
            <div class="flex justify-between p-3 bg-gray-50 rounded-xl">
                <span class="text-gray-500">Nomor Rumah</span>
                <span class="font-semibold">${escapeHtml(item.nomor_rumah)}</span>
            </div>
            <div class="flex justify-between p-3 bg-gray-50 rounded-xl">
                <span class="text-gray-500">Status</span>
                <span class="badge ${item.status === 'pemilik' ? 'badge-pemilik' : 'badge-sewa'}">${item.status === 'pemilik' ? 'Pemilik' : 'Sewa'}</span>
            </div>
            <div class="flex justify-between p-3 bg-gray-50 rounded-xl">
                <span class="text-gray-500">Nama Lengkap</span>
                <span class="font-semibold">${escapeHtml(item.nama_lengkap)}</span>
            </div>
            <div class="flex justify-between p-3 bg-gray-50 rounded-xl">
                <span class="text-gray-500">No WhatsApp</span>
                <a href="https://wa.me/${escapeHtml(item.no_wa)}" target="_blank" class="text-teal-600">${escapeHtml(item.no_wa)}</a>
            </div>
            ${item.nama_pasangan ? `
            <div class="flex justify-between p-3 bg-gray-50 rounded-xl">
                <span class="text-gray-500">Pasangan</span>
                <span>${escapeHtml(item.nama_pasangan)}</span>
            </div>
            ` : ''}
            ${item.status === 'sewa' && item.nama_pemilik ? `
            <div class="p-3 bg-amber-50 rounded-xl">
                <p class="text-sm font-semibold text-amber-800 mb-2">Data Pemilik Rumah</p>
                <p class="text-sm">${escapeHtml(item.nama_pemilik)}</p>
                ${item.wa_pemilik ? `<p class="text-sm mt-1"><a href="https://wa.me/${escapeHtml(item.wa_pemilik)}" target="_blank" class="text-teal-600">${escapeHtml(item.wa_pemilik)}</a></p>` : ''}
            </div>
            ` : ''}
            ${item.anak && item.anak.length > 0 ? `
            <div class="p-3 bg-blue-50 rounded-xl">
                <p class="text-sm font-semibold text-blue-800 mb-2">Data Anak (${item.anak.length})</p>
                <ul class="list-disc list-inside space-y-1">
                    ${item.anak.map(a => `<li>${escapeHtml(a)}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
            <div class="p-3 bg-gray-100 rounded-xl">
                <p class="text-xs text-gray-500">Tanggal Input</p>
                <p class="text-sm">${new Date(item.created_at).toLocaleString('id-ID')}</p>
            </div>
        </div>
    `;
    document.getElementById('detailModal').classList.add('active');
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('active');
}

async function deleteData(id) {
    if (confirm('Apakah Anda yakin ingin menghapus data ini?')) {
        try {
            await deleteDataFromSupabase(id);
            await loadDataFromSupabase();
            updateStats();
            renderBothViews();
            showToast('Data berhasil dihapus', 'success');
        } catch (error) {
            showToast('Gagal menghapus data', 'error');
        }
    }
}

function exportData() {
    if (wargaData.length === 0) {
        showToast('Tidak ada data untuk di-export', 'error');
        return;
    }

    showToast('Sedang membuat PDF...', 'success');

    // Create a temporary element to hold the report HTML
    const element = document.createElement('div');
    element.style.padding = '20px';
    element.style.background = '#ffffff';
    
    // Sort wargaData by house number (nomor_rumah) to keep it organized
    const sortedData = [...wargaData].sort((a, b) => {
        return String(a.nomor_rumah).localeCompare(String(b.nomor_rumah), undefined, {numeric: true, sensitivity: 'base'});
    });

    const cardsHtml = sortedData.map((item, index) => {
        return `
            <div style="page-break-inside: avoid; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; margin-bottom: 20px; font-family: 'Plus Jakarta Sans', sans-serif; background-color: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <!-- Header Card -->
                <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0d9488; padding-bottom: 10px; margin-bottom: 12px;">
                    <div>
                        <span style="font-size: 11px; font-weight: 700; color: #ffffff; background-color: #0d9488; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-right: 6px;">
                            NO RUMAH: ${escapeHtml(item.nomor_rumah)}
                        </span>
                        <span style="font-size: 11px; font-weight: 700; color: ${item.status === 'pemilik' ? '#047857' : '#b45309'}; background-color: ${item.status === 'pemilik' ? '#d1fae5' : '#fef3c7'}; padding: 3px 8px; border-radius: 4px; text-transform: uppercase;">
                            ${item.status === 'pemilik' ? 'PEMILIK' : 'SEWA'}
                        </span>
                    </div>
                    <div style="text-align: right;">
                        <span style="font-size: 12px; font-weight: 600; color: #0f766e;">WA: ${escapeHtml(item.no_wa)}</span>
                        ${item.status === 'sewa' && item.nama_pemilik ? `
                            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">
                                Pemilik: ${escapeHtml(item.nama_pemilik)} ${item.wa_pemilik ? `(${escapeHtml(item.wa_pemilik)})` : ''}
                            </div>
                        ` : ''}
                    </div>
                </div>
                
                <!-- Table of Family Members -->
                <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
                    <thead>
                        <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                            <th style="padding: 6px 8px; text-align: left; font-weight: 600; color: #475569; width: 8%;">No</th>
                            <th style="padding: 6px 8px; text-align: left; font-weight: 600; color: #475569; width: 50%;">Nama Lengkap</th>
                            <th style="padding: 6px 8px; text-align: left; font-weight: 600; color: #475569; width: 42%;">Hubungan Keluarga</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr style="border-bottom: 1px solid #f1f5f9;">
                            <td style="padding: 6px 8px; color: #1e293b;">1</td>
                            <td style="padding: 6px 8px; font-weight: 600; color: #1e293b;">${escapeHtml(item.nama_lengkap)}</td>
                            <td style="padding: 6px 8px; color: #475569;">Kepala Keluarga</td>
                        </tr>
                        ${item.nama_pasangan ? `
                        <tr style="border-bottom: 1px solid #f1f5f9;">
                            <td style="padding: 6px 8px; color: #1e293b;">2</td>
                            <td style="padding: 6px 8px; color: #1e293b;">${escapeHtml(item.nama_pasangan)}</td>
                            <td style="padding: 6px 8px; color: #475569;">Istri / Suami</td>
                        </tr>
                        ` : ''}
                        ${item.anak && item.anak.length > 0 ? item.anak.map((namaAnak, idx) => `
                        <tr style="border-bottom: 1px solid #f1f5f9;">
                            <td style="padding: 6px 8px; color: #1e293b;">${idx + (item.nama_pasangan ? 3 : 2)}</td>
                            <td style="padding: 6px 8px; color: #1e293b;">${escapeHtml(namaAnak)}</td>
                            <td style="padding: 6px 8px; color: #475569;">Anak Ke-${idx + 1}</td>
                        </tr>
                        `).join('') : ''}
                    </tbody>
                </table>
            </div>
        `;
    }).join('');

    element.innerHTML = `
        <div style="text-align: center; margin-bottom: 24px; border-bottom: 3px double #0d9488; padding-bottom: 16px; font-family: 'Plus Jakarta Sans', sans-serif;">
            <h2 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;">DATA WARGA RT 002 / RW 015</h2>
            <p style="font-size: 12px; color: #475569; margin: 4px 0 0 0; font-weight: 500;">Perumahan Ciapus Mountain View RT 02</p>
            <p style="font-size: 10px; color: #94a3b8; margin: 4px 0 0 0;">Dicetak pada: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB</p>
        </div>
        <div>
            ${cardsHtml}
        </div>
    `;

    const opt = {
        margin:       10,
        filename:     `data_warga_rt02_${new Date().toISOString().split('T')[0]}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save().then(() => {
        showToast('PDF berhasil di-download', 'success');
    }).catch(err => {
        console.error('Error generating PDF:', err);
        showToast('Gagal membuat PDF', 'error');
    });
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', async function() {
    await loadRumahData();
    populateHouseNumbers();
    await loadDataFromSupabase();
    updateStats();
    renderBothViews();
});