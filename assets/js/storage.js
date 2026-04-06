/**
 * SmartPark Shared Storage Service
 * A centralized service to manage state across all static pages via LocalStorage.
 */

const STORAGE_KEYS = {
    STATE: 'smart_park_state_v3',
    HISTORY: 'smart_park_history_v3',
    SETTINGS: 'smart_park_settings_v3'
};

const DEFAULT_SETTINGS = {
    TOTAL_SLOTS: 40,
    BASE_RATE: 2,
    FREE_MINUTES: 10,
    PEAK_MULTIPLIER: 1.5,
    RESERVATION_FEE: 50
};

const StorageService = {
    // --- State (Slots & Activity) ---
    getState() {
        const data = localStorage.getItem(STORAGE_KEYS.STATE);
        if (data) return JSON.parse(data);
        
        // Initialize if empty
        const initialState = { slots: this.generateInitialSlots(), activity: [], revenue: 0 };
        this.saveState(initialState);
        return initialState;
    },

    saveState(state) {
        localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
    },

    generateInitialSlots() {
        const slots = [];
        const colNames = ['A', 'B', 'C', 'D'];
        const rows = 5;
        for (let f = 0; f < 2; f++) {
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < 4; c++) {
                    const colName = colNames[c];
                    slots.push({
                        id: `${f === 0 ? 'G' : 'F'}${colName}${r + 1}`,
                        floor: f,
                        row: r,
                        col: c,
                        colName: colName,
                        side: (c < 2) ? 'left' : 'right',
                        status: 'available',
                        vehicleId: null,
                        entryTime: null,
                        isReserved: false,
                        distToEntry: r + (f * 10)
                    });
                }
            }
        }
        return slots;
    },

    // --- History (Past Sessions) ---
    getHistory() {
        const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
        return data ? JSON.parse(data) : [];
    },

    saveHistory(history) {
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    },

    addHistoryRecord(record) {
        const history = this.getHistory();
        history.push({
            ...record,
            timestamp: new Date().toISOString()
        });
        this.saveHistory(history);
    },

    // --- Settings (Configurations) ---
    getSettings() {
        const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
        return data ? JSON.parse(data) : DEFAULT_SETTINGS;
    },

    saveSettings(settings) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    },

    // --- Analytics ---
    getAnalytics() {
        const state = this.getState();
        const history = this.getHistory();
        
        const currentOccupied = state.slots.filter(s => s.status === 'occupied').length;
        const totalEntries = history.length + currentOccupied;
        const avgDuration = history.length > 0 ? (history.reduce((acc, curr) => acc + curr.duration, 0) / history.length).toFixed(1) : 0;

        return {
            revenue: state.revenue,
            occupancy: ((currentOccupied / state.slots.length) * 100).toFixed(1),
            totalActivities: state.activity.length,
            totalEntries: totalEntries,
            avgDuration: avgDuration,
            history: history.slice(-10).reverse()
        };
    }
};
