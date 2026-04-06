/**
 * SmartPark Dashboard Logic — Static Version
 */

function initDashboard() {
    const data = StorageService.getAnalytics();
    
    // Update stats
    document.getElementById('statRevenue').innerText = `₹${Math.floor(data.revenue)}`;
    document.getElementById('statOccupancy').innerText = `${data.occupancy}%`;
    document.getElementById('statEntries').innerText = data.totalEntries;
    document.getElementById('statDuration').innerText = `${data.avgDuration}m`;

    // Render Recent Exits
    const list = document.getElementById('recentExits');
    if (data.history && data.history.length > 0) {
        list.innerHTML = data.history.map(h => `
            <div class="recent-item">
                <span class="plate-badge">${h.plate || h.vehicleId}</span>
                <span style="color: #4ade80">₹${h.total}</span>
                <span style="color: rgba(255,255,255,0.4); font-size: 11px;">${new Date(h.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
            </div>
        `).join('');
    } else {
        list.innerHTML = `<div style="color: rgba(255,255,255,0.3); text-align: center; padding: 20px;">No records found</div>`;
    }

    // Render Chart
    renderChart(data.history);
}

function renderChart(history) {
    const chartBox = document.querySelector('.chart-box');
    chartBox.innerHTML = '';
    
    const hours = ['08', '10', '12', '14', '16', '18', '20', '22'];
    const mockData = [40, 85, 60, 45, 90, 100, 70, 30]; 
    
    mockData.forEach((val, i) => {
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.style.height = '0%';
        bar.innerHTML = `<span class="bar-label">${hours[i]}h</span>`;
        chartBox.appendChild(bar);
        
        setTimeout(() => {
            bar.style.height = `${val}%`;
        }, 100 * i);
    });
}

// Initial load
initDashboard();

// Refresh data when storage changes (optional but good for multi-tab)
window.addEventListener('storage', initDashboard);
