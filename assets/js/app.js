/**
 * ══════════════════════════════════════════════
 * SmartPark — Core Application Logic
 * ══════════════════════════════════════════════
 */

const CONFIG = {
    TOTAL_SLOTS: 40,
    ROWS: 5,
    COLS_PER_SIDE: 2,
    BASE_RATE: 2, // ₹ per minute
    FREE_MINUTES: 10,
    PEAK_MULTIPLIER: 1.5,
    RESERVATION_FEE: 50,
    SLOT_WIDTH: 88,
    SLOT_HEIGHT: 100,
    LANE_WIDTH: 140,
    CAR_SPEED: 4, // pixels per frame (approx)
    LOCAL_STORAGE_KEY: 'smart_park_data_v2'
};

// STATE is already initialized by storage.js or internally
let STATE = {
    slots: [],
    activity: [],
    isAnimating: false,
    currentTime: new Date(),
    currentFloor: 0,
    revenue: 0,
    searchQuery: '',
    activeFilter: 'all'
};

// ── DOM ELEMENTS ──
const elements = {
    slotCols: {
        A: document.getElementById('colA'),
        B: document.getElementById('colB'),
        C: document.getElementById('colC'),
        D: document.getElementById('colD')
    },
    lotContainer: document.getElementById('lotContainer'),
    carLayer: document.getElementById('carLayer'),
    valTotal: document.getElementById('valTotal'),
    valAvailable: document.getElementById('valAvailable'),
    valOccupied: document.getElementById('valOccupied'),
    valRevenue: document.getElementById('valRevenue'),
    liveClock: document.getElementById('liveClock'),
    btnEnterVehicle: document.getElementById('btnEnterVehicle'),
    modalEnter: document.getElementById('modalEnter'),
    plateInput: document.getElementById('plateInput'),
    btnConfirmEnter: document.getElementById('btnConfirmEnter'),
    btnCancelEnter: document.getElementById('btnCancelEnter'),
    btnCancelEnter2: document.getElementById('btnCancelEnter2'),
    suggestedId: document.getElementById('suggestedId'),
    activityFeed: document.getElementById('activityFeed'),
    searchInput: document.getElementById('searchInput'),
    filterPills: document.querySelectorAll('.filter-pill'),
    floorTabs: document.querySelectorAll('.floor-tab'),
    modalSlot: document.getElementById('modalSlot'),
    slotInfoBody: document.getElementById('slotInfoBody'),
    slotInfoFooter: document.getElementById('slotInfoFooter'),
    modalReceipt: document.getElementById('modalReceipt'),
    receiptBody: document.getElementById('receiptBody'),
    btnCloseReceipt: document.getElementById('btnCloseReceipt'),
    toastContainer: document.getElementById('toastContainer')
};

// ── INITIALIZATION ──
function init() {
    const settings = StorageService.getSettings();
    Object.assign(CONFIG, settings);

    loadState();
    
    if (STATE.slots.length === 0) {
        STATE.slots = StorageService.generateInitialSlots();
        saveState();
    }

    renderSlots();
    updateStats();
    startClock();
    addEventListeners();
    renderActivity();
}

function generateSlots() {
    const colNames = ['A', 'B', 'C', 'D'];
    
    for (let f = 0; f < 2; f++) {
        for (let r = 0; r < CONFIG.ROWS; r++) {
            for (let c = 0; c < 4; c++) {
                const colName = colNames[c];
                const side = (c < 2) ? 'left' : 'right';
                STATE.slots.push({
                    id: `${f === 0 ? 'G' : 'F'}${colName}${r + 1}`,
                    floor: f,
                    row: r,
                    col: c,
                    colName: colName,
                    side: side,
                    status: 'available',
                    vehicleId: null,
                    entryTime: null,
                    isReserved: false,
                    distToEntry: r + (f * 10) // Floor 1 is "further"
                });
            }
        }
    }
    saveState();
}

function renderSlots() {
    // Clear columns
    Object.values(elements.slotCols).forEach(col => col.innerHTML = '');

    const filteredSlots = STATE.slots.filter(slot => {
        const matchesFloor = slot.floor === STATE.currentFloor;
        const matchesSearch = !STATE.searchQuery || slot.id.toLowerCase().includes(STATE.searchQuery.toLowerCase()) || (slot.vehicleId && slot.vehicleId.toLowerCase().includes(STATE.searchQuery.toLowerCase()));
        const matchesFilter = STATE.activeFilter === 'all' || slot.status === STATE.activeFilter;
        return matchesFloor && matchesSearch && matchesFilter;
    });

    // Display all slots for the floor but dim/hide those not matching search/filter?
    // Actually, let's just render the current floor's slots and apply visual states.
    STATE.slots.filter(s => s.floor === STATE.currentFloor).forEach(slot => {
        const isMatch = filteredSlots.includes(slot);
        const slotEl = document.createElement('div');
        slotEl.className = `slot ${slot.status} ${isMatch ? '' : 'dimmed'}`;
        slotEl.id = `slot-${slot.id}`;
        
        const statusIcon = slot.isReserved ? ' [R]' : '';

        slotEl.innerHTML = `
            <div class="slot-id-tag">${slot.id}${statusIcon}</div>
            <div class="slot-info ${slot.vehicleId ? '' : 'hidden'}">
                <div class="slot-plate">${slot.vehicleId || ''}</div>
                <div class="slot-timer" id="timer-${slot.id}">00:00</div>
            </div>
        `;
        slotEl.onclick = () => handleSlotClick(slot);
        elements.slotCols[slot.colName].appendChild(slotEl);
    });

    document.documentElement.style.setProperty('--lot-height', `${CONFIG.ROWS * CONFIG.SLOT_HEIGHT}px`);
}

// ── CORE LOGIC ──

function getNearestAvailableSlot() {
    return STATE.slots
        .filter(s => s.status === 'available')
        .sort((a, b) => a.distToEntry - b.distToEntry)[0] || null;
}

function handleSlotClick(slot) {
    if (STATE.isAnimating) return;

    // If slot is reserved but no vehicleId yet, it's a "Reserved" state that can be filled.
    if (slot.status === 'occupied') {
        showSlotDetails(slot);
    } else if (slot.status === 'reserved') {
        showSlotDetails(slot);
    } else {
        // Available slot
        highlightSlot(slot.id);
        showSlotDetails(slot);
    }
}

function highlightSlot(slotId) {
    document.querySelectorAll('.slot').forEach(s => s.classList.remove('highlighted'));
    const el = document.getElementById(`slot-${slotId}`);
    if (el) el.classList.add('highlighted');
}

function openEntryModal(suggested = null) {
    const slot = suggested || getNearestAvailableSlot();
    if (!slot) {
        showToast('Parking lot is full!', 'error');
        return;
    }

    elements.suggestedId.innerText = slot.id;
    elements.plateInput.value = '';
    elements.modalEnter.classList.remove('hidden');
    elements.plateInput.focus();
}

function confirmEntry() {
    const plate = elements.plateInput.value.trim().toUpperCase();
    if (!plate || plate.length < 4) {
        showToast('Please enter a valid plate number', 'error');
        return;
    }

    const slotId = elements.suggestedId.innerText;
    const slot = STATE.slots.find(s => s.id === slotId);

    // If slot was reserved, check if plate matches (if we want to enforce it)
    // For this simulation, we'll allow any car to take a reserved slot if they know the plate,
    // but the system will mark it as filled.
    if (slot.status === 'reserved' && slot.vehicleId && slot.vehicleId !== plate) {
        showToast(`This slot is reserved for ${slot.vehicleId}`, 'error');
        return;
    }

    elements.modalEnter.classList.add('hidden');
    animateVehicleEntry(slot, plate);
}

// ── ANIMATION ENGINE ──

function animateVehicleEntry(slot, plate) {
    STATE.isAnimating = true;
    const car = createCarElement();
    elements.carLayer.appendChild(car);

    const startX = elements.lotContainer.offsetWidth / 2 - 19; // Lane center
    const startY = -60; // Above entry gate

    // Path calculation
    const laneX = startX;
    const destY = slot.row * CONFIG.SLOT_HEIGHT + (CONFIG.SLOT_HEIGHT / 2) - 29;
    
    let destX;
    if (slot.colName === 'A') destX = 0 + 25;
    else if (slot.colName === 'B') destX = CONFIG.SLOT_WIDTH + 25;
    else if (slot.colName === 'C') destX = elements.lotContainer.offsetWidth - (CONFIG.SLOT_WIDTH * 2) + 25;
    else destX = elements.lotContainer.offsetWidth - CONFIG.SLOT_WIDTH + 25;

    const timeline = [
        { x: laneX, y: startY, rot: 180 }, // Start
        { x: laneX, y: destY, rot: 180 },  // Move down lane
        { x: laneX, y: destY, rot: slot.side === 'left' ? 270 : 90 }, // Rotate
        { x: destX, y: destY, rot: slot.side === 'left' ? 270 : 90 }  // Move into slot
    ];

    runPathAnimation(car, timeline, () => {
        car.remove();
        slot.status = 'occupied';
        slot.vehicleId = plate;
        slot.entryTime = new Date().toISOString();
        
        addActivity('entry', `Vehicle ${plate} parked in ${slot.id}`);
        saveState();
        renderSlots();
        updateStats();
        STATE.isAnimating = false;
        showToast(`Vehicle ${plate} successfully parked!`, 'success');
    });
}

function animateVehicleExit(slot) {
    STATE.isAnimating = true;
    const car = createCarElement();
    elements.carLayer.appendChild(car);

    // Reversed coordinates from Entry
    const laneX = elements.lotContainer.offsetWidth / 2 - 19;
    const startY = slot.row * CONFIG.SLOT_HEIGHT + (CONFIG.SLOT_HEIGHT / 2) - 29;
    
    let startX;
    if (slot.colName === 'A') startX = 0 + 25;
    else if (slot.colName === 'B') startX = CONFIG.SLOT_WIDTH + 25;
    else if (slot.colName === 'C') startX = elements.lotContainer.offsetWidth - (CONFIG.SLOT_WIDTH * 2) + 25;
    else startX = elements.lotContainer.offsetWidth - CONFIG.SLOT_WIDTH + 25;

    const exitY = elements.lotContainer.offsetHeight + 100;

    const timeline = [
        { x: startX, y: startY, rot: slot.side === 'left' ? 90 : 270 }, // In slot
        { x: laneX, y: startY, rot: slot.side === 'left' ? 90 : 270 },  // Back to lane
        { x: laneX, y: startY, rot: 180 }, // Rotate to face exit
        { x: laneX, y: exitY, rot: 180 }   // Move to exit
    ];

    // Hide the static car representation in slot while animating
    document.getElementById(`slot-${slot.id}`).classList.replace('occupied', 'available');
    document.getElementById(`slot-${slot.id}`).querySelector('.slot-info').classList.add('hidden');

    runPathAnimation(car, timeline, () => {
        car.remove();
        const finalSlot = STATE.slots.find(s => s.id === slot.id);
        const receipt = calculateBill(finalSlot);
        
        StorageService.addHistoryRecord(receipt);

        finalSlot.status = 'available';
        finalSlot.vehicleId = null;
        finalSlot.entryTime = null;

        addActivity('exit', `Vehicle ${receipt.plate} exited from ${slot.id}`);
        saveState();
        renderSlots();
        updateStats();
        STATE.isAnimating = false;
        showReceipt(receipt);
    });
}

function runPathAnimation(el, points, onComplete) {
    let currentPointIndex = 0;
    let posX = points[0].x;
    let posY = points[0].y;
    let rot = points[0].rot;

    function step() {
        const target = points[currentPointIndex + 1];
        if (!target) {
            onComplete();
            return;
        }

        const dx = target.x - posX;
        const dy = target.y - posY;
        const dr = target.rot - rot;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONFIG.CAR_SPEED && Math.abs(dr) < 5) {
            posX = target.x;
            posY = target.y;
            rot = target.rot;
            currentPointIndex++;
        } else {
            if (dist > 0) {
                posX += (dx / dist) * CONFIG.CAR_SPEED;
                posY += (dy / dist) * CONFIG.CAR_SPEED;
            }
            if (Math.abs(dr) > 0) {
                rot += Math.sign(dr) * 5;
            }
        }

        el.style.transform = `translate(${posX}px, ${posY}px) rotate(${rot}deg)`;
        requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
}

// ── BILLING ──

function calculateBill(slot) {
    const entry = new Date(slot.entryTime);
    const exit = new Date();
    const diffMs = exit - entry;
    const diffMin = Math.max(1, Math.ceil(diffMs / 60000));
    
    let rate = CONFIG.BASE_RATE;
    const hour = exit.getHours();
    const isPeak = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
    
    if (isPeak) rate *= CONFIG.PEAK_MULTIPLIER;

    const billableMin = Math.max(0, diffMin - CONFIG.FREE_MINUTES);
    let total = billableMin * rate;

    if (slot.isReserved) {
        total += CONFIG.RESERVATION_FEE;
    }

    return {
        plate: slot.vehicleId,
        slotId: slot.id,
        entry: entry.toLocaleTimeString(),
        exit: exit.toLocaleTimeString(),
        duration: diffMin,
        rate: rate,
        isPeak: isPeak,
        isReserved: slot.isReserved,
        reservationFee: slot.isReserved ? CONFIG.RESERVATION_FEE : 0,
        total: total
    };
}

function showReceipt(data) {
    elements.receiptBody.innerHTML = `
        <div class="receipt-row"><span>Vehicle</span><span class="r-val">${data.plate}</span></div>
        <div class="receipt-row"><span>Slot</span><span class="r-val">${data.slotId}</span></div>
        <div class="receipt-row"><span>Entry</span><span class="r-val">${data.entry}</span></div>
        <div class="receipt-row"><span>Exit</span><span class="r-val">${data.exit}</span></div>
        <div class="receipt-row"><span>Duration</span><span class="r-val">${data.duration} min</span></div>
        <div class="receipt-row"><span>Peak Hour</span><span class="r-val">${data.isPeak ? 'Yes (1.5x)' : 'No'}</span></div>
        ${data.isReserved ? `<div class="receipt-row"><span>Reservation Fee</span><span class="r-val">₹${data.reservationFee}</span></div>` : ''}
        <div class="receipt-row total"><span>Total Amount</span><span class="r-val">₹${data.total}</span></div>
    `;
    elements.modalReceipt.classList.remove('hidden');

    // Add to revenue
    STATE.revenue += data.total;
    updateStats();
    saveState();
}

// ── UI HELPERS ──

function showSlotDetails(slot) {
    elements.slotInfoBody.innerHTML = `
        <div class="slot-detail-grid">
            <div class="slot-detail-card">
                <div class="sdc-label">SLOT ID</div>
                <div class="sdc-value">${slot.id}</div>
            </div>
            <div class="slot-detail-card">
                <div class="sdc-label">STATUS</div>
                <div class="sdc-value ${slot.status === 'available' ? 'green' : slot.status === 'reserved' ? 'yellow' : 'red'}">${slot.status.toUpperCase()}</div>
            </div>
            ${slot.vehicleId ? `
                <div class="slot-detail-card">
                    <div class="sdc-label">VEHICLE PLATE</div>
                    <div class="sdc-value plate">${slot.vehicleId}</div>
                </div>
                <div class="slot-detail-card">
                    <div class="sdc-label">PARKED SINCE</div>
                    <div class="sdc-value">${new Date(slot.entryTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                </div>
            ` : slot.status === 'reserved' ? `
                <div class="slot-detail-card">
                    <div class="sdc-label">RESERVED FOR</div>
                    <div class="sdc-value plate">${slot.reservedFor || 'Unassigned'}</div>
                </div>
            ` : `
                <div class="slot-detail-card" style="grid-column: span 2">
                    <div class="sdc-label">INFO</div>
                    <div class="sdc-value">This slot is ready for parking or reservation.</div>
                </div>
            `}
        </div>
    `;

    let footerHtml = '';
    if (slot.status === 'occupied') {
        footerHtml = `
            <button class="btn-action danger" id="btnRelease">Release Vehicle</button>
            <button class="btn-secondary" id="btnCloseDetails">Close</button>
        `;
    } else if (slot.status === 'reserved') {
        footerHtml = `
            <button class="btn-action" id="btnArrive">Mark Arrival</button>
            <button class="btn-secondary danger" id="btnCancelRes">Cancel Reservation</button>
        `;
    } else {
        footerHtml = `
            <button class="btn-action" id="btnEnterInstance">Enter Vehicle</button>
            <button class="btn-action warning" id="btnReserve">Reserve Slot</button>
        `;
    }
    
    elements.slotInfoFooter.innerHTML = footerHtml;
    elements.modalSlot.classList.remove('hidden');

    // Event handlers
    const releaseBtn = document.getElementById('btnRelease');
    if (releaseBtn) releaseBtn.onclick = () => { elements.modalSlot.classList.add('hidden'); animateVehicleExit(slot); };

    const arriveBtn = document.getElementById('btnArrive');
    if (arriveBtn) arriveBtn.onclick = () => { elements.modalSlot.classList.add('hidden'); openEntryModal(slot); };

    const cancelBtn = document.getElementById('btnCancelRes');
    if (cancelBtn) cancelBtn.onclick = () => { 
        slot.status = 'available'; slot.isReserved = false; slot.reservedFor = null;
        saveState(); renderSlots(); updateStats(); elements.modalSlot.classList.add('hidden');
        showToast('Reservation cancelled', 'info');
    };

    const enterBtn = document.getElementById('btnEnterInstance');
    if (enterBtn) enterBtn.onclick = () => { elements.modalSlot.classList.add('hidden'); openEntryModal(slot); };

    const reserveBtn = document.getElementById('btnReserve');
    if (reserveBtn) reserveBtn.onclick = () => {
        const plate = prompt("Enter Plate Number for Reservation:");
        if (plate && plate.length >= 4) {
            slot.status = 'reserved';
            slot.isReserved = true;
            slot.reservedFor = plate.toUpperCase();
            slot.vehicleId = plate.toUpperCase(); // Pre-fill for arrival
            saveState(); renderSlots(); updateStats(); 
            elements.modalSlot.classList.add('hidden');
            showToast(`Slot ${slot.id} reserved for ${plate.toUpperCase()}`, 'success');
        }
    };

    const closeBtn = document.getElementById('btnCloseDetails');
    if (closeBtn) closeBtn.onclick = () => { elements.modalSlot.classList.add('hidden'); };
}

function updateStats() {
    const total = STATE.slots.length;
    const occupied = STATE.slots.filter(s => s.status === 'occupied').length;
    const reserved = STATE.slots.filter(s => s.status === 'reserved').length;
    const available = total - occupied - reserved;

    elements.valTotal.innerText = total;
    elements.valAvailable.innerText = available;
    elements.valOccupied.innerText = occupied;
    elements.valRevenue.innerText = `₹${Math.floor(STATE.revenue)}`;
}

function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✅' : 'ℹ️'}</span> ${msg}`;
    elements.toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function addActivity(type, text) {
    STATE.activity.unshift({
        type, text, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
    });
    if (STATE.activity.length > 10) STATE.activity.pop();
    renderActivity();
}

function renderActivity() {
    if (STATE.activity.length === 0) return;
    elements.activityFeed.innerHTML = STATE.activity.map(a => `
        <div class="activity-item">
            <div class="activity-icon">${a.type === 'entry' ? '📥' : '📤'}</div>
            <div>
                <div class="activity-text">${a.text}</div>
                <div class="activity-time">${a.time}</div>
            </div>
        </div>
    `).join('');
}

function startClock() {
    setInterval(() => {
        const now = new Date();
        elements.liveClock.innerText = now.toLocaleTimeString([], { hour12: false });
        
        // Update live timers in slots
        STATE.slots.forEach(slot => {
            if (slot.status === 'occupied') {
                const timerEl = document.getElementById(`timer-${slot.id}`);
                if (timerEl) {
                    const diff = Math.floor((now - new Date(slot.entryTime)) / 1000);
                    const m = Math.floor(diff / 60);
                    const s = diff % 60;
                    timerEl.innerText = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                }
            }
        });
    }, 1000);
}

function createCarElement() {
    const car = document.createElement('div');
    car.className = 'car-el';
    // Random car color
    const colors = ['#f87171', '#60a5fa', '#4ade80', '#fbbf24', '#a78bfa', '#f472b6', '#2dd4bf'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    car.innerHTML = `
        <svg viewBox="0 0 40 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="5" width="36" height="50" rx="8" fill="${color}" stroke="#1a1a1a" stroke-width="2"/>
            <rect x="6" y="12" width="28" height="15" rx="2" fill="rgba(0,0,0,0.4)"/>
            <rect x="6" y="38" width="28" height="8" rx="1" fill="rgba(0,0,0,0.3)"/>
            <rect x="4" y="8" width="6" height="4" rx="1" fill="#fff" opacity="0.8"/>
            <rect x="30" y="8" width="6" height="4" rx="1" fill="#fff" opacity="0.8"/>
        </svg>
    `;
    return car;
}

async function runDemo() {
    if (STATE.isAnimating) return;
    
    showToast("Starting Demo Simulation...", "info");
    
    // 1. Pick a random plate and enter
    const demoPlate = "DEMO-" + Math.floor(1000 + Math.random() * 9000);
    const slot = getNearestAvailableSlot();
    
    if (!slot) {
        showToast("No slots available for demo!", "error");
        return;
    }

    animateVehicleEntry(slot, demoPlate);
    
    // 2. Wait for animation to finish + pause
    // Assuming animation takes ~3-4 seconds
    await new Promise(r => setTimeout(r, 5000));
    
    if (slot.status === 'occupied') {
        showToast("Demo: Releasing vehicle...", "info");
        animateVehicleExit(slot);
    }
}

function addEventListeners() {
    elements.btnEnterVehicle.onclick = () => openEntryModal();
    elements.btnConfirmEnter.onclick = confirmEntry;
    document.getElementById('btnRunDemo').onclick = runDemo;
    elements.btnCancelEnter.onclick = () => elements.modalEnter.classList.add('hidden');
    elements.btnCancelEnter2.onclick = () => elements.modalEnter.classList.add('hidden');
    elements.btnCloseSlot.onclick = () => elements.modalSlot.classList.add('hidden');
    elements.btnCloseReceipt.onclick = () => elements.modalReceipt.classList.add('hidden');
    
    // Search
    elements.searchInput.oninput = (e) => {
        STATE.searchQuery = e.target.value;
        renderSlots();
    };

    // Filters
    elements.filterPills.forEach(pill => {
        pill.onclick = () => {
            elements.filterPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            STATE.activeFilter = pill.dataset.filter;
            renderSlots();
        };
    });

    // Floor Switch
    elements.floorTabs.forEach(tab => {
        tab.onclick = () => {
            elements.floorTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            STATE.currentFloor = parseInt(tab.dataset.floor);
            renderSlots();
        };
    });

    // Close on overlay click
    window.onclick = (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.classList.add('hidden');
        }
    };
}

// ── STORAGE ──

function saveState() {
    StorageService.saveState({
        slots: STATE.slots,
        activity: STATE.activity,
        revenue: STATE.revenue
    });
}

function loadState() {
    const saved = StorageService.getState();
    STATE.slots = saved.slots;
    STATE.activity = saved.activity;
    STATE.revenue = saved.revenue;
}

// Run App
init();
