/**
 * SmartPark Settings Logic — Static Version
 */

function initSettings() {
    const config = StorageService.getSettings();
    
    document.getElementById('baseRate').value = config.BASE_RATE;
    document.getElementById('freeMin').value = config.FREE_MINUTES;
    document.getElementById('peakMult').value = config.PEAK_MULTIPLIER;
    document.getElementById('resFee').value = config.RESERVATION_FEE;
}

document.getElementById('btnSaveConfig').onclick = () => {
    const btn = document.getElementById('btnSaveConfig');
    btn.disabled = true;
    btn.innerText = 'Saving...';

    const config = {
        BASE_RATE: parseFloat(document.getElementById('baseRate').value),
        FREE_MINUTES: parseInt(document.getElementById('freeMin').value),
        PEAK_MULTIPLIER: parseFloat(document.getElementById('peakMult').value),
        RESERVATION_FEE: parseInt(document.getElementById('resFee').value)
    };

    try {
        StorageService.saveSettings(config);
        
        // Show success
        const originalText = btn.innerText;
        btn.innerText = '✅ Saved!';
        btn.style.background = '#4ade80';
        
        setTimeout(() => {
            btn.disabled = false;
            btn.innerText = 'Save Configurations';
            btn.style.background = '';
        }, 2000);

    } catch (e) {
        console.error(e);
        alert('Failed to save settings.');
        btn.disabled = false;
        btn.innerText = 'Save Configurations';
    }
};

initSettings();
