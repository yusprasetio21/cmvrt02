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
let domisiliData = [];
let announcementsData = [];
let childCount = 0;
let editChildCount = 0;
let currentPage = 1;
const itemsPerPage = 10;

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

async function loadDomisiliData() {
    try {
        const { data, error } = await supabaseClient
            .from('letters')
            .select('*')
            .eq('jenis_surat', 'domisili');
        if (error) throw error;
        domisiliData = data || [];
        return domisiliData;
    } catch (error) {
        console.error('Error loading domisili data:', error);
        return [];
    }
}

async function loadAnnouncements() {
    try {
        const { data, error } = await supabaseClient
            .from('announcements')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        announcementsData = data || [];
        return announcementsData;
    } catch (error) {
        console.error('Error loading announcements:', error);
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
// RENDER FUNCTIONS (Table + Card with Pagination)
// ==========================================

let currentFilteredData = null;

function renderBothViews() {
    const dataToUse = currentFilteredData !== null ? currentFilteredData : wargaData;
    
    // Pagination calculation
    const totalItems = dataToUse.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
    
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    
    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = Math.min(startIdx + itemsPerPage, totalItems);
    const paginatedData = dataToUse.slice(startIdx, endIdx);
    
    // Update pagination controls
    const info = document.getElementById('paginationInfo');
    if (info) {
        info.textContent = totalItems > 0 
            ? `Menampilkan ${startIdx + 1} - ${endIdx} dari ${totalItems} data`
            : `Menampilkan 0 - 0 dari 0 data`;
    }
    
    // Dynamic Numeric Pagination Buttons
    const pageButtonsContainer = document.getElementById('paginationButtons');
    if (pageButtonsContainer) {
        pageButtonsContainer.innerHTML = '';
        if (totalPages > 1) {
            for (let i = 1; i <= totalPages; i++) {
                const btn = document.createElement('button');
                btn.className = `px-3 py-1.5 rounded-lg text-xs font-bold border transition-all duration-300 ${i === currentPage ? 'bg-teal-600 text-white border-teal-650 shadow-sm' : 'bg-white text-gray-700 border-gray-200 hover:border-teal-500 hover:text-teal-600'}`;
                btn.textContent = i;
                btn.onclick = () => {
                    currentPage = i;
                    renderBothViews();
                };
                pageButtonsContainer.appendChild(btn);
            }
        }
    }

    renderTableView(paginatedData, startIdx);
    renderCardView(paginatedData, startIdx);
}

function renderTableView(tableData, startIdx = 0) {
    const tbody = document.getElementById('tableBody');
    const emptyState = document.getElementById('emptyState');
    if (!tbody) return;
    
    if (tableData.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    if (emptyState) emptyState.classList.add('hidden');
    
    tbody.innerHTML = tableData.map((item, index) => {
        return `
            <tr>
                <td>${startIdx + index + 1}</td>
                <td><strong>${escapeHtml(item.nomor_rumah)}</strong></td>
                <td>${escapeHtml(item.nama_lengkap)}</td>
                <td><a href="https://wa.me/${escapeHtml(item.no_wa)}" target="_blank" class="text-teal-600 hover:underline">${escapeHtml(item.no_wa)}</a></td>
                <td><span class="badge ${item.status === 'pemilik' ? 'badge-pemilik' : 'badge-sewa'}">${item.status === 'pemilik' ? 'Pemilik' : 'Sewa'}</span></td>
                <td>${escapeHtml(item.nama_pasangan) || '-'}</td>
                <td>
                    <div class="flex gap-1 flex-wrap">
                        <button onclick="viewDetail(${item.id})" class="btn-secondary !py-1 !px-2 !text-xs whitespace-nowrap">Detail</button>
                        <button onclick="showEditModal(${item.id})" class="btn-warning !py-1 !px-2 !text-xs whitespace-nowrap">Edit</button>
                        <button onclick="showDomisiliModal(${item.id})" class="btn-primary !py-1 !px-2 !text-xs !bg-teal-600 !shadow-none hover:!bg-teal-700 whitespace-nowrap">Domisili</button>
                        <button onclick="deleteData(${item.id})" class="btn-danger !py-1 !px-2 !text-xs whitespace-nowrap">Hapus</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderCardView(tableData, startIdx = 0) {
    const container = document.getElementById('cardContainer');
    const emptyState = document.getElementById('emptyState');
    if (!container) return;
    
    if (tableData.length === 0) {
        container.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    if (emptyState) emptyState.classList.add('hidden');
    
    container.innerHTML = tableData.map((item, index) => {
        const domisili = domisiliData.find(d => d.data_surat && d.data_surat.warga_id === item.id);
        const sudahKumpul = domisili && domisili.data_surat && domisili.data_surat.sudah_mengajukan;
        const keterangan = domisili && domisili.data_surat && domisili.data_surat.keterangan ? domisili.data_surat.keterangan : '';

        return `
            <div class="warga-card p-4 bg-white shadow-sm border border-gray-100 rounded-xl mb-3">
                <div class="flex items-start justify-between mb-3">
                    <div>
                        <div class="flex items-center gap-2 mb-1 flex-wrap">
                            <span class="badge ${item.status === 'pemilik' ? 'badge-pemilik' : 'badge-sewa'}">${item.status === 'pemilik' ? 'Pemilik' : 'Sewa'}</span>
                            <span class="text-xs text-gray-500">#${startIdx + index + 1}</span>
                            ${sudahKumpul ? `<span class="badge badge-pemilik">✓ Domisili</span>` : `<span class="badge badge-sewa">✗ Domisili</span>`}
                        </div>
                        <h3 class="font-bold text-base text-gray-800">${escapeHtml(item.nama_lengkap)}</h3>
                        <p class="text-xs text-gray-500">${escapeHtml(item.nomor_rumah)}</p>
                    </div>
                    <div class="flex gap-1">
                        <button onclick="viewDetail(${item.id})" class="text-teal-600 hover:text-teal-800 p-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                            </svg>
                        </button>
                        <button onclick="showEditModal(${item.id})" class="text-amber-500 hover:text-amber-700 p-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                            </svg>
                        </button>
                        <button onclick="showDomisiliModal(${item.id})" class="text-teal-500 hover:text-teal-700 p-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                            </svg>
                        </button>
                        <button onclick="deleteData(${item.id})" class="text-red-500 hover:text-red-700 p-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-3 text-xs">
                    <div>
                        <p class="text-gray-400">No WhatsApp</p>
                        <a href="https://wa.me/${escapeHtml(item.no_wa)}" target="_blank" class="text-teal-600 font-semibold">${escapeHtml(item.no_wa)}</a>
                    </div>
                    <div>
                        <p class="text-gray-400">Pasangan</p>
                        <p>${escapeHtml(item.nama_pasangan) || '-'}</p>
                    </div>
                    ${item.anak && item.anak.length > 0 ? `
                    <div class="col-span-2">
                        <p class="text-gray-400">Anak</p>
                        <p class="text-gray-700">${escapeHtml(item.anak.join(', '))}</p>
                    </div>
                    ` : ''}
                    ${keterangan ? `
                    <div class="col-span-2 bg-gray-50 p-2 rounded-lg border border-gray-100">
                        <p class="text-gray-400 text-[10px]">Ket Domisili</p>
                        <p class="text-gray-600 italic text-[11px]">${escapeHtml(keterangan)}</p>
                    </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function filterTable() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filtered = wargaData.filter(item => 
        (item.nama_lengkap && item.nama_lengkap.toLowerCase().includes(searchTerm)) ||
        (item.nomor_rumah && item.nomor_rumah.toLowerCase().includes(searchTerm))
    );
    currentFilteredData = filtered;
    currentPage = 1;
    renderBothViews();
}

function changePage(dir) {
    currentPage += dir;
    renderBothViews();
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
    await loadDomisiliData();
    await loadAnnouncements();
    updateStats();
    renderBothViews();
    switchAdminTab('pengumuman'); // Default tab in admin is Pengumuman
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
            renderDomisiliTable();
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
// TABS & NAVIGASI PORTAL
// ==========================================

// ==========================================
// TABS & NAVIGASI PORTAL
// ==========================================

function switchPublicTab(tab) {
    const navs = ['beranda', 'form', 'ipl'];
    navs.forEach(n => {
        const desktopBtn = document.getElementById(`navBtn${n.charAt(0).toUpperCase() + n.slice(1)}`);
        const mobileBtn = document.getElementById(`mobileNavBtn${n.charAt(0).toUpperCase() + n.slice(1)}`);
        const section = document.getElementById(`public${n.charAt(0).toUpperCase() + n.slice(1)}`);
        
        if (n === tab) {
            if (desktopBtn) {
                desktopBtn.className = "px-5 py-2 rounded-full font-bold text-sm transition-all duration-300 bg-teal-600 text-white shadow-sm";
            }
            if (mobileBtn) {
                mobileBtn.className = "px-4 py-1.5 rounded-full font-bold text-xs bg-teal-600 text-white shadow-sm transition-all";
            }
            if (section) section.classList.remove('hidden');
        } else {
            if (desktopBtn) {
                desktopBtn.className = "px-5 py-2 rounded-full font-semibold text-sm transition-all duration-300 text-gray-600 hover:text-gray-900 hover:bg-gray-200/50";
            }
            if (mobileBtn) {
                mobileBtn.className = "px-4 py-1.5 rounded-full font-semibold text-xs text-gray-600 hover:text-gray-900 transition-all";
            }
            if (section) section.classList.add('hidden');
        }
    });
}

function switchAdminTab(tab) {
    const tabs = ['pengumuman', 'warga', 'setelan', 'domisili'];
    tabs.forEach(t => {
        const btn = document.getElementById(`adminTabBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
        const sec = document.getElementById(`adminSection${t.charAt(0).toUpperCase() + t.slice(1)}`);
        if (t === tab) {
            btn.className = "py-4 px-3 border-b-2 border-teal-500 text-teal-600 font-bold text-sm transition-all flex items-center gap-2";
            sec.classList.remove('hidden');
        } else {
            btn.className = "py-4 px-3 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-semibold text-sm transition-all flex items-center gap-2";
            sec.classList.add('hidden');
        }
    });
    
    if (tab === 'domisili') {
        renderDomisiliTable();
    } else if (tab === 'pengumuman') {
        renderAnnouncementsAdmin();
    } else if (tab === 'warga') {
        renderBothViews();
    }
}

// ==========================================
// PENGUMUMAN & KEGIATAN PORTAL LOGIC
// ==========================================

function previewImage(event, previewId) {
    const input = event.target;
    const preview = document.getElementById(previewId);
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.src = e.target.result;
            preview.classList.remove('hidden');
        }
        reader.readAsDataURL(input.files[0]);
    } else {
        preview.src = "";
        preview.classList.add('hidden');
    }
}

async function saveAnnouncement(event) {
    event.preventDefault();
    const title = document.getElementById('annTitle').value;
    const type = document.getElementById('annType').value;
    const content = document.getElementById('annContent').value;
    const fileInput = document.getElementById('annImage');
    const saveBtn = document.getElementById('saveAnnBtn');
    
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = 'Menyimpan...';

    let gambarUrl = null;
    
    if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        gambarUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    try {
        const { error } = await supabaseClient
            .from('announcements')
            .insert([{
                judul: title,
                tipe: type,
                isi: content,
                gambar_url: gambarUrl,
                created_at: new Date().toISOString()
            }]);
        if (error) throw error;
        
        showToast('Pengumuman berhasil dipublikasikan!', 'success');
        document.getElementById('announcementForm').reset();
        document.getElementById('annPreview').classList.add('hidden');
        await loadAnnouncements();
        renderAnnouncementsAdmin();
        renderAnnouncementsPublic();
    } catch (e) {
        showToast('Gagal mempublikasikan pengumuman: ' + e.message, 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

async function deleteAnnouncement(id) {
    if (!confirm('Hapus pengumuman ini?')) return;
    try {
        const { error } = await supabaseClient
            .from('announcements')
            .delete()
            .eq('id', id);
        if (error) throw error;
        showToast('Pengumuman berhasil dihapus', 'success');
        await loadAnnouncements();
        renderAnnouncementsAdmin();
        renderAnnouncementsPublic();
    } catch (e) {
        showToast('Gagal menghapus pengumuman', 'error');
    }
}

let currentSlide = 0;
let slideInterval = null;

function renderAnnouncementsPublic() {
    const container = document.getElementById('announcementsCarousel');
    const dotsContainer = document.getElementById('carouselDots');
    if (!container) return;
    
    if (announcementsData.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <p class="font-medium">Belum ada pengumuman atau kegiatan RT terbaru</p>
            </div>
        `;
        if (dotsContainer) dotsContainer.innerHTML = '';
        return;
    }
    
    container.innerHTML = announcementsData.map((ann, idx) => {
        let typeClass = 'bg-teal-50 text-teal-800';
        if (ann.tipe === 'Himbauan') typeClass = 'bg-amber-50 text-amber-800';
        if (ann.tipe === 'Pengumuman') typeClass = 'bg-red-50 text-red-800';
        
        return `
            <div class="carousel-slide ${idx === 0 ? 'active' : ''} w-full flex flex-col md:flex-row gap-6 md:gap-8 items-center" data-index="${idx}">
                ${ann.gambar_url ? `
                    <div class="w-full md:w-1/2 rounded-2xl overflow-hidden shadow-md bg-gray-50 flex items-center justify-center p-2 border border-gray-100">
                        <img src="${ann.gambar_url}" alt="${escapeHtml(ann.judul)}" class="w-full h-auto max-h-[450px] md:max-h-[550px] object-contain rounded-xl">
                    </div>
                ` : `
                    <div class="w-full md:w-1/2 aspect-[4/3] rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border border-gray-100 flex items-center justify-center text-teal-600/50 shadow-inner">
                        <svg class="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 4a2 2 0 012 2v8a2 2 0 01-2 2h-3"/>
                        </svg>
                    </div>
                `}
                <div class="w-full md:w-1/2 text-left flex flex-col justify-center">
                    <div class="flex items-center gap-2 mb-3">
                        <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${typeClass}">${ann.tipe || 'Kegiatan'}</span>
                        <span class="text-xs text-gray-400 font-medium">${new Date(ann.created_at).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})}</span>
                    </div>
                    <h3 class="font-extrabold text-gray-900 text-xl md:text-2xl mb-4 leading-snug">${escapeHtml(ann.judul)}</h3>
                    <p class="text-gray-600 text-sm md:text-base leading-relaxed whitespace-pre-line">${escapeHtml(ann.isi)}</p>
                </div>
            </div>
        `;
    }).join('');
    
    if (dotsContainer) {
        dotsContainer.innerHTML = announcementsData.map((_, idx) => `
            <button onclick="goToSlide(${idx})" class="w-2.5 h-2.5 rounded-full bg-gray-200 transition-all duration-300 ${idx === 0 ? 'bg-teal-600 !w-6' : ''}" data-dot="${idx}"></button>
        `).join('');
    }

    currentSlide = 0;
    startAutoSlide();
}

function startAutoSlide() {
    if (slideInterval) clearInterval(slideInterval);
    if (announcementsData.length <= 1) return;
    
    slideInterval = setInterval(() => {
        nextSlide();
    }, 5000);
}

function goToSlide(idx) {
    if (announcementsData.length <= 1) return;
    
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('#carouselDots button');
    
    slides.forEach(s => s.classList.remove('active'));
    dots.forEach(d => {
        d.classList.remove('bg-teal-600', '!w-6');
        d.classList.add('bg-gray-200');
    });
    
    currentSlide = (idx + announcementsData.length) % announcementsData.length;
    
    if (slides[currentSlide]) slides[currentSlide].classList.add('active');
    if (dots[currentSlide]) {
        dots[currentSlide].classList.remove('bg-gray-200');
        dots[currentSlide].classList.add('bg-teal-600', '!w-6');
    }
    
    startAutoSlide();
}

function nextSlide() {
    goToSlide(currentSlide + 1);
}

window.nextSlide = nextSlide;
window.prevSlide = function prevSlide() {
    goToSlide(currentSlide - 1);
};
window.goToSlide = goToSlide;


function renderAnnouncementsAdmin() {
    const container = document.getElementById('adminAnnouncementsList');
    if (!container) return;
    
    if (announcementsData.length === 0) {
        container.innerHTML = '<div class="text-center py-12 text-gray-500">Belum ada pengumuman aktif</div>';
        return;
    }
    
    container.innerHTML = announcementsData.map(ann => `
        <div class="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
            ${ann.gambar_url ? `<img src="${ann.gambar_url}" class="w-16 h-16 object-cover rounded-lg border">` : '<div class="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center text-xs text-gray-400">No Image</div>'}
            <div class="flex-1 min-w-0">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-teal-50 text-teal-800">${ann.tipe || 'Kegiatan'}</span>
                <h4 class="font-bold text-sm text-gray-800 truncate mt-1">${escapeHtml(ann.judul)}</h4>
                <p class="text-xs text-gray-500 mt-1 line-clamp-2">${escapeHtml(ann.isi)}</p>
                <p class="text-[10px] text-gray-400 mt-2">${new Date(ann.created_at).toLocaleString('id-ID')}</p>
            </div>
            <button onclick="deleteAnnouncement('${ann.id}')" class="text-red-500 hover:text-red-700 p-2 font-bold">
                ✕
            </button>
        </div>
    `).join('');
}

// ==========================================
// IPL SEMATAN SETELAN LOGIC
// ==========================================

function loadIPLConfig() {
    const url = localStorage.getItem('ipl_embed_url');
    const iframe = document.getElementById('iplIframe');
    const emptyState = document.getElementById('iplEmptyState');
    const input = document.getElementById('iplEmbedUrlInput');
    
    if (input) input.value = url || '';
    
    if (url) {
        if (iframe) {
            iframe.src = url;
            iframe.classList.remove('hidden');
        }
        if (emptyState) emptyState.classList.add('hidden');
    } else {
        if (iframe) iframe.classList.add('hidden');
        if (emptyState) emptyState.classList.remove('hidden');
    }
}

function saveIPLConfig(event) {
    event.preventDefault();
    const url = document.getElementById('iplEmbedUrlInput').value.trim();
    if (url) {
        localStorage.setItem('ipl_embed_url', url);
    } else {
        localStorage.removeItem('ipl_embed_url');
    }
    showToast('Konfigurasi IPL berhasil disimpan!', 'success');
    loadIPLConfig();
}

// ==========================================
// EDIT DATA WARGA LOGIC
// ==========================================

function showEditModal(id) {
    const item = wargaData.find(w => w.id === id);
    if (!item) return;
    
    document.getElementById('editWargaId').value = item.id;
    document.getElementById('editNamaLengkap').value = item.nama_lengkap;
    document.getElementById('editNoWa').value = item.no_wa;
    document.getElementById('editNamaPasangan').value = item.nama_pasangan || '';
    
    if (item.status === 'pemilik') {
        document.getElementById('editStatusPemilik').checked = true;
    } else {
        document.getElementById('editStatusSewa').checked = true;
    }
    
    document.getElementById('editNamaPemilik').value = item.nama_pemilik || '';
    document.getElementById('editWaPemilik').value = item.wa_pemilik || '';
    toggleEditStatusFields();
    
    const select = document.getElementById('editNomorRumah');
    select.innerHTML = '<option value="">Pilih Nomor Rumah</option>';
    const grouped = {};
    rumahData.forEach(r => {
        if (!grouped[r.blok]) grouped[r.blok] = [];
        grouped[r.blok].push(r);
    });
    
    for (const [blok, numbers] of Object.entries(grouped)) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = `Blok ${blok}`;
        numbers.forEach(r => {
            const option = document.createElement('option');
            option.value = r.nomor;
            option.textContent = r.nomor;
            if (r.nomor === item.nomor_rumah) option.selected = true;
            optgroup.appendChild(option);
        });
        select.appendChild(optgroup);
    }
    
    const container = document.getElementById('editChildrenContainer');
    container.innerHTML = '';
    editChildCount = 0;
    
    if (item.anak && item.anak.length > 0) {
        item.anak.forEach(namaAnak => {
            editChildCount++;
            const div = document.createElement('div');
            div.className = 'flex gap-2 items-start edit-child-item mb-2';
            div.id = `edit-child-${editChildCount}`;
            div.innerHTML = `
                <input type="text" class="form-input flex-1 !py-1.5 !text-sm" value="${escapeHtml(namaAnak)}" name="editAnak[]">
                <button type="button" onclick="removeEditChild(${editChildCount})" class="p-1.5 text-red-500 hover:bg-red-50 rounded-lg">
                    ✕
                </button>
            `;
            container.appendChild(div);
        });
    } else {
        container.innerHTML = '<p class="text-xs italic text-gray-400">Belum ada data anak.</p>';
    }
    
    document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function addEditChild() {
    editChildCount++;
    const container = document.getElementById('editChildrenContainer');
    const empty = container.querySelector('p');
    if (empty) empty.remove();
    
    const div = document.createElement('div');
    div.className = 'flex gap-2 items-start edit-child-item mb-2';
    div.id = `edit-child-${editChildCount}`;
    div.innerHTML = `
        <input type="text" class="form-input flex-1 !py-1.5 !text-sm" placeholder="Nama anak ke-${editChildCount}" name="editAnak[]">
        <button type="button" onclick="removeEditChild(${editChildCount})" class="p-1.5 text-red-500 hover:bg-red-50 rounded-lg">
            ✕
        </button>
    `;
    container.appendChild(div);
}

function removeEditChild(id) {
    const el = document.getElementById(`edit-child-${id}`);
    if (el) {
        el.remove();
        const container = document.getElementById('editChildrenContainer');
        if (container.querySelectorAll('.edit-child-item').length === 0) {
            container.innerHTML = '<p class="text-xs italic text-gray-400">Belum ada data anak.</p>';
        }
    }
}

function toggleEditStatusFields() {
    const isSewa = document.getElementById('editStatusSewa').checked;
    const fields = document.getElementById('editSewaFields');
    if (isSewa) {
        fields.classList.remove('hidden');
    } else {
        fields.classList.add('hidden');
    }
}

async function handleEditSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('editWargaId').value;
    const submitBtn = document.getElementById('editSubmitBtn');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Menyimpan...';

    try {
        const anakInputs = document.querySelectorAll('input[name="editAnak[]"]');
        const anak = [];
        anakInputs.forEach(input => {
            if (input.value.trim()) anak.push(input.value.trim());
        });
        
        const isSewa = document.getElementById('editStatusSewa').checked;
        const payload = {
            nomor_rumah: document.getElementById('editNomorRumah').value,
            nama_lengkap: document.getElementById('editNamaLengkap').value,
            no_wa: document.getElementById('editNoWa').value,
            status: isSewa ? 'sewa' : 'pemilik',
            nama_pasangan: document.getElementById('editNamaPasangan').value || null,
            anak: anak,
            updated_at: new Date().toISOString()
        };
        
        if (isSewa) {
            payload.nama_pemilik = document.getElementById('editNamaPemilik').value || null;
            payload.wa_pemilik = document.getElementById('editWaPemilik').value || null;
        } else {
            payload.nama_pemilik = null;
            payload.wa_pemilik = null;
        }
        
        const { error } = await supabaseClient
            .from(TABLE_WARGA)
            .update(payload)
            .eq('id', id);
            
        if (error) throw error;
        
        showToast('Data warga berhasil diperbarui!', 'success');
        closeEditModal();
        await loadDataFromSupabase();
        renderBothViews();
        renderDomisiliTable();
    } catch (e) {
        showToast('Gagal memperbarui data: ' + e.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// ==========================================
// BERKAS DOMISILI LOGIC
// ==========================================

function showDomisiliModal(id) {
    const item = wargaData.find(w => w.id === id);
    if (!item) return;
    
    document.getElementById('domisiliWargaId').value = item.id;
    
    const domisili = domisiliData.find(d => d.data_surat && d.data_surat.warga_id === item.id);
    const sudahKumpul = domisili && domisili.data_surat && domisili.data_surat.sudah_mengajukan;
    const keterangan = domisili && domisili.data_surat && domisili.data_surat.keterangan ? domisili.data_surat.keterangan : '';
    const ktpImg = domisili && domisili.data_surat && domisili.data_surat.ktp_img ? domisili.data_surat.ktp_img : '';
    const kkImg = domisili && domisili.data_surat && domisili.data_surat.kk_img ? domisili.data_surat.kk_img : '';
    
    document.getElementById('domisiliSudahKumpul').checked = !!sudahKumpul;
    document.getElementById('domisiliKeterangan').value = keterangan;
    
    const ktpPreview = document.getElementById('domisiliKtpPreview');
    const kkPreview = document.getElementById('domisiliKkPreview');
    
    document.getElementById('domisiliKtpFile').value = '';
    document.getElementById('domisiliKkFile').value = '';
    
    if (ktpImg) {
        ktpPreview.src = ktpImg;
        ktpPreview.classList.remove('hidden');
    } else {
        ktpPreview.src = '';
        ktpPreview.classList.add('hidden');
    }
    
    if (kkImg) {
        kkPreview.src = kkImg;
        kkPreview.classList.remove('hidden');
    } else {
        kkPreview.src = '';
        kkPreview.classList.add('hidden');
    }
    
    document.getElementById('domisiliModal').classList.add('active');
}

function closeDomisiliModal() {
    document.getElementById('domisiliModal').classList.remove('active');
}

async function saveDomisiliData(event) {
    event.preventDefault();
    const wargaId = parseInt(document.getElementById('domisiliWargaId').value);
    const sudahMengajukan = document.getElementById('domisiliSudahKumpul').checked;
    const keterangan = document.getElementById('domisiliKeterangan').value.trim();
    
    const ktpFileInput = document.getElementById('domisiliKtpFile');
    const kkFileInput = document.getElementById('domisiliKkFile');
    const saveBtn = document.getElementById('saveDomisiliBtn');
    
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = 'Menyimpan...';

    const existing = domisiliData.find(d => d.data_surat && d.data_surat.warga_id === wargaId);
    
    let ktpBase64 = null;
    let kkBase64 = null;
    
    if (ktpFileInput.files && ktpFileInput.files[0]) {
        ktpBase64 = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(ktpFileInput.files[0]);
        });
    }
    
    if (kkFileInput.files && kkFileInput.files[0]) {
        kkBase64 = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(kkFileInput.files[0]);
        });
    }

    const payload = {
        jenis_surat: 'domisili',
        status: sudahMengajukan ? 'selesai' : 'pending',
        data_surat: {
            warga_id: wargaId,
            sudah_mengajukan: sudahMengajukan,
            keterangan: keterangan,
            ktp_img: ktpBase64 || (existing ? existing.data_surat.ktp_img : null),
            kk_img: kkBase64 || (existing ? existing.data_surat.kk_img : null)
        }
    };

    try {
        if (existing) {
            const { error } = await supabaseClient
                .from('letters')
                .update(payload)
                .eq('id', existing.id);
            if (error) throw error;
        } else {
            const { error } = await supabaseClient
                .from('letters')
                .insert([payload]);
            if (error) throw error;
        }
        
        showToast('Data domisili berhasil disimpan!', 'success');
        closeDomisiliModal();
        await loadDomisiliData();
        renderBothViews();
        renderDomisiliTable();
    } catch (e) {
        showToast('Gagal menyimpan data domisili: ' + e.message, 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

let currentDomisiliFilterData = null;

function renderDomisiliTable() {
    const tbody = document.getElementById('domisiliTableBody');
    const emptyState = document.getElementById('domisiliEmptyState');
    if (!tbody) return;
    
    const dataToUse = currentDomisiliFilterData !== null ? currentDomisiliFilterData : wargaData;
    
    if (dataToUse.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    if (emptyState) emptyState.classList.add('hidden');
    
    tbody.innerHTML = dataToUse.map((item, index) => {
        const domisili = domisiliData.find(d => d.data_surat && d.data_surat.warga_id === item.id);
        const sudahKumpul = domisili && domisili.data_surat && domisili.data_surat.sudah_mengajukan;
        const keterangan = domisili && domisili.data_surat && domisili.data_surat.keterangan ? domisili.data_surat.keterangan : '-';

        return `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${escapeHtml(item.nomor_rumah)}</strong></td>
                <td>${escapeHtml(item.nama_lengkap)}</td>
                <td>
                    ${sudahKumpul ? `<span class="badge badge-pemilik">✓ Sudah Kumpul</span>` : `<span class="badge badge-sewa">✗ Belum Kumpul</span>`}
                </td>
                <td class="text-xs max-w-xs truncate" title="${escapeHtml(keterangan)}">${escapeHtml(keterangan)}</td>
                <td>
                    <button onclick="showDomisiliModal(${item.id})" class="btn-primary !py-1 !px-2.5 !text-xs !bg-teal-600 !shadow-none hover:!bg-teal-700">
                        Kelola Berkas
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterDomisiliTable() {
    const query = document.getElementById('domisiliSearchInput').value.toLowerCase();
    const filtered = wargaData.filter(item => 
        (item.nama_lengkap && item.nama_lengkap.toLowerCase().includes(query)) ||
        (item.nomor_rumah && item.nomor_rumah.toLowerCase().includes(query))
    );
    currentDomisiliFilterData = filtered;
    renderDomisiliTable();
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
    loadIPLConfig();
    await loadRumahData();
    populateHouseNumbers();
    await loadDataFromSupabase();
    await loadDomisiliData();
    await loadAnnouncements();
    renderAnnouncementsPublic();
    updateStats();
    renderBothViews();
});