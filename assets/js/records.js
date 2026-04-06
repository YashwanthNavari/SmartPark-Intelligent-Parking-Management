/**
 * SmartPark Records Logic — Static Version
 */

let allRecords = [];

function initRecords() {
    allRecords = StorageService.getHistory();
    renderRecords(allRecords);
}

function renderRecords(records) {
    const tbody = document.getElementById('recordsBody');
    if (!records || records.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: rgba(255,255,255,0.3); padding: 50px;">No records available.</td></tr>`;
        return;
    }

    // Sort by timestamp descending
    const sorted = [...records].reverse();

    tbody.innerHTML = sorted.map(r => `
        <tr>
            <td><span class="plate-badge">${r.plate || r.vehicleId}</span></td>
            <td>${r.slotId}</td>
            <td>${r.entry}</td>
            <td>${r.exit}</td>
            <td>${r.duration} min</td>
            <td style="color: #4ade80; font-weight: 700;">₹${r.total}</td>
            <td><span class="status-pill success">Paid</span></td>
        </tr>
    `).join('');
}

document.getElementById('recordSearch').oninput = (e) => {
    const q = e.target.value.toLowerCase();
    const filtered = allRecords.filter(r => 
        (r.plate || r.vehicleId || '').toLowerCase().includes(q) || 
        (r.slotId || '').toLowerCase().includes(q)
    );
    renderRecords(filtered);
};

initRecords();
window.addEventListener('storage', initRecords);
