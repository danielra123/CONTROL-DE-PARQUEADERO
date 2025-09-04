
        class ParkingSystem {
            constructor() {
                this.vehicles = [];
                this.dailyHistory = [];
                this.monthlyHistory = [];
                this.maxSpaces = 50;
                this.rates = {
                    carro: 3500,
                    moto: 2100
                };
                this.currentExitVehicle = null;
                this.init();
            }

      init() {
    this.loadDailyData();
    this.loadMonthlyData();
    this.loadActiveVehicles(); // Agregar esta línea
    this.bindEvents();
    this.updatePlaceholder();
    this.updateStats();
    this.renderVehicles();
    this.renderHistory();
}

            bindEvents() {
                const form = document.getElementById('vehicleForm');
                const typeSelect = document.getElementById('vehicleType');
                const plateInput = document.getElementById('plateNumber');

                form.addEventListener('submit', (e) => this.handleSubmit(e));
                typeSelect.addEventListener('change', () => this.updatePlaceholder());
                plateInput.addEventListener('input', (e) => this.formatPlate(e));
            }

            loadDailyData() {
                const today = new Date().toDateString();
                const storedHistory = JSON.parse(localStorage.getItem(`parking_history_${today}`) || '[]');
                this.dailyHistory = storedHistory;
            }

            saveDailyData() {
                const today = new Date().toDateString();
                localStorage.setItem(`parking_history_${today}`, JSON.stringify(this.dailyHistory));
            }
            loadMonthlyData() { const currentMonth = new Date().getMonth();
             const currentYear = new Date().getFullYear();
             const monthKey = `${currentYear}-${currentMonth}`;
             const storedMonthlyHistory = JSON.parse(localStorage.getItem(`parking_monthly_${monthKey}`) || '[]');
             this.monthlyHistory = storedMonthlyHistory; }
             saveMonthlyData() { const currentMonth = new Date().getMonth();
             const currentYear = new Date().getFullYear();
             const monthKey = `${currentYear}-${currentMonth}`;
             localStorage.setItem(`parking_monthly_${monthKey}`, JSON.stringify(this.monthlyHistory)); }
             saveActiveVehicles() {
              localStorage.setItem('parking_active_vehicles', JSON.stringify(this.vehicles));
}

loadActiveVehicles() {
    const stored = localStorage.getItem('parking_active_vehicles');
    if (stored) {
        this.vehicles = JSON.parse(stored).map(v => ({
            ...v,
            entryTime: new Date(v.entryTime)
        }));
    }
}

            updatePlaceholder() {
                const type = document.getElementById('vehicleType').value;
                const plateInput = document.getElementById('plateNumber');
                const helper = document.getElementById('plateHelper');
                
                if (type === 'carro') {
                    plateInput.placeholder = 'ABC123';
                    helper.textContent = 'Formato: 3 letras + 3 números (ej: ABC123)';
                } else if (type === 'moto') {
                    plateInput.placeholder = 'ABC12A';
                    helper.textContent = 'Formato: 3 letras + 2 números + 1 letra (ej: ABC12A)';
                } else {
                    plateInput.placeholder = 'Ingrese la placa';
                    helper.textContent = '';
                }
            }

            formatPlate(e) {
                let value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                e.target.value = value;
            }

            validatePlate(plate, type) {
                if (type === 'carro') {
                    return /^[A-Z]{3}[0-9]{3}$/.test(plate);
                } else if (type === 'moto') {
                    return /^[A-Z]{3}[0-9]{2}[A-Z]$/.test(plate);
                }
                return false;
            }

            calculateCost(entryTime, exitTime, vehicleType) {
                const diffMs = exitTime - entryTime;
                const diffHours = Math.ceil(diffMs / (1000 * 60 * 60)); // Hora o fracción
                const hours = Math.max(1, diffHours); // Mínimo 1 hora
                return {
                    hours: hours,
                    hourlyRate: this.rates[vehicleType],
                    total: hours * this.rates[vehicleType]
                };
            }

            showMessage(message, isError = false) {
                const container = document.getElementById('messageContainer');
                const div = document.createElement('div');
                div.className = isError ? 'error' : 'success';
                div.textContent = message;
                
                container.innerHTML = '';
                container.appendChild(div);
                
                setTimeout(() => {
                    div.remove();
                }, 5000);
            }

            handleSubmit(e) {
                e.preventDefault();
                
                const type = document.getElementById('vehicleType').value;
                const plate = document.getElementById('plateNumber').value.trim().toUpperCase();

                if (!type || !plate) {
                    this.showMessage('Por favor complete todos los campos', true);
                    return;
                }

                if (!this.validatePlate(plate, type)) {
                    const format = type === 'carro' ? 'ABC123' : 'ABC12A';
                    this.showMessage(`Formato de placa incorrecto. Use: ${format}`, true);
                    return;
                }

                const exists = this.vehicles.find(v => v.plate === plate);
                if (exists) {
                    this.showMessage('Este vehículo ya está registrado en el parqueadero', true);
                    return;
                }

                if (this.vehicles.length >= this.maxSpaces) {
                    this.showMessage('No hay espacios disponibles en el parqueadero', true);
                    return;
                }

                const vehicle = {
                    id: Date.now(),
                    type: type,
                    plate: plate,
                    entryTime: new Date()
                };

                this.vehicles.push(vehicle);
                this.saveActiveVehicles();
                this.showMessage(`${type === 'carro' ? 'Carro' : 'Moto'} ${plate} registrado correctamente`);
                
                document.getElementById('vehicleForm').reset();
                this.updatePlaceholder();
                this.updateStats();
                this.renderVehicles();
            }

            showExitModal(id) {
                const vehicle = this.vehicles.find(v => v.id === id);
                if (!vehicle) return;

                this.currentExitVehicle = vehicle;
                const exitTime = new Date();
                const cost = this.calculateCost(vehicle.entryTime, exitTime, vehicle.type);

                document.getElementById('exitDetails').innerHTML = `
                    <p><strong>Placa:</strong> ${vehicle.plate}</p>
                    <p><strong>Tipo:</strong> ${vehicle.type === 'carro' ? 'Carro' : 'Moto'}</p>
                    <p><strong>Entrada:</strong> ${vehicle.entryTime.toLocaleString('es-CO')}</p>
                    <p><strong>Salida:</strong> ${exitTime.toLocaleString('es-CO')}</p>
                `;

                document.getElementById('costBreakdown').innerHTML = `
                    <div class="cost-item">
                        <span>Tiempo:</span>
                        <span>${cost.hours} hora${cost.hours > 1 ? 's' : ''}</span>
                    </div>
                    <div class="cost-item">
                        <span>Tarifa por hora:</span>
                        <span>$${cost.hourlyRate.toLocaleString('es-CO')}</span>
                    </div>
                    <div class="cost-item total-cost">
                        <span>Total a pagar:</span>
                        <span>$${cost.total.toLocaleString('es-CO')}</span>
                    </div>
                `;

                document.getElementById('exitModal').style.display = 'flex';
            }

            closeExitModal() {
                document.getElementById('exitModal').style.display = 'none';
                this.currentExitVehicle = null;
            }

            confirmExit() {
                if (!this.currentExitVehicle) return;

                const exitTime = new Date();
                const cost = this.calculateCost(this.currentExitVehicle.entryTime, exitTime, this.currentExitVehicle.type);

                // Agregar al historial
                const historyRecord = {
                    ...this.currentExitVehicle,
                    exitTime: exitTime,
                    cost: cost.total,
                    hours: cost.hours
                };

                this.dailyHistory.push(historyRecord);
                this.saveDailyData();
                this.monthlyHistory.push(historyRecord);
                this.saveMonthlyData();

                // Remover de vehículos activos
                this.vehicles = this.vehicles.filter(v => v.id !== this.currentExitVehicle.id);
                this.saveActiveVehicles();

                this.showMessage(`${this.currentExitVehicle.type === 'carro' ? 'Carro' : 'Moto'} ${this.currentExitVehicle.plate} - Salida registrada. Total: $${cost.total.toLocaleString('es-CO')}`);
                
                this.closeExitModal();
                this.updateStats();
                this.renderVehicles();
                this.renderHistory();
            }

            getCurrentCost(vehicle) {
                const now = new Date();
                const cost = this.calculateCost(vehicle.entryTime, now, vehicle.type);
                return cost.total;
            }

            updateStats() {
                const total = this.vehicles.length;
                const cars = this.vehicles.filter(v => v.type === 'carro').length;
                const motos = this.vehicles.filter(v => v.type === 'moto').length;
                const available = this.maxSpaces - total;
                const dailyEarnings = this.dailyHistory.reduce((sum, record) => sum + record.cost, 0);

                document.getElementById('totalVehicles').textContent = total;
                document.getElementById('totalCars').textContent = cars;
                document.getElementById('totalMotos').textContent = motos;
                document.getElementById('availableSpaces').textContent = available;
                document.getElementById('dailyEarnings').textContent = `$${dailyEarnings.toLocaleString('es-CO')}`;
            }

            renderVehicles() {
                const container = document.getElementById('vehicleList');
                
                if (this.vehicles.length === 0) {
                    container.innerHTML = '<div class="empty-state">No hay vehículos en el parqueadero</div>';
                    return;
                }

                container.innerHTML = this.vehicles
                    .sort((a, b) => b.entryTime - a.entryTime)
                    .map(vehicle => {
                        const entryTime = vehicle.entryTime.toLocaleString('es-CO', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        });

                        const currentCost = this.getCurrentCost(vehicle);

                        return `
                            <div class="vehicle-item ${vehicle.type}">
                                <div class="vehicle-type">${vehicle.type === 'carro' ? '🚗 Carro' : '🏍️ Moto'}</div>
                                <div class="vehicle-plate">${vehicle.plate}</div>
                                <div class="vehicle-time">Entrada: ${entryTime}</div>
                                <div class="vehicle-cost">Costo actual: $${currentCost.toLocaleString('es-CO')}</div>
                                <button class="exit-btn" onclick="parking.showExitModal(${vehicle.id})">
                                    Salida
                                </button>
                            </div>
                        `;
                    }).join('');
            }

            renderHistory() {
                const container = document.getElementById('historyList');
                
                if (this.dailyHistory.length === 0) {
                    container.innerHTML = '<div class="empty-state">No hay registros del día de hoy</div>';
                    return;
                }

                container.innerHTML = this.dailyHistory
                    .sort((a, b) => new Date(b.exitTime) - new Date(a.exitTime))
                    .map(record => {
                        const entryTime = new Date(record.entryTime).toLocaleTimeString('es-CO', {
                            hour: '2-digit',
                            minute: '2-digit'
                        });
                        const exitTime = new Date(record.exitTime).toLocaleTimeString('es-CO', {
                            hour: '2-digit',
                            minute: '2-digit'
                        });

                        return `
                            <div class="history-item ${record.type}">
                                <div class="history-header">
                                    <span class="history-plate">${record.plate} (${record.type === 'carro' ? '🚗' : '🏍️'})</span>
                                    <span class="history-cost">$${record.cost.toLocaleString('es-CO')}</span>
                                </div>
                                <div class="history-details">
                                    Entrada: ${entryTime} | Salida: ${exitTime} | Tiempo: ${record.hours}h
                                </div>
                            </div>
                        `;
                    }).join('');
            }

            renderMonthlyHistory() { const container = document.getElementById('monthlyList');
    
    if (this.monthlyHistory.length === 0) {
        container.innerHTML = '<div class="empty-state">No hay registros del mes actual</div>';
        return;
    }

    // Agrupar por días
    const groupedByDay = this.monthlyHistory.reduce((acc, record) => {
        const date = new Date(record.exitTime).toDateString();
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(record);
        return acc;
    }, {});

    container.innerHTML = Object.entries(groupedByDay)
        .sort(([a], [b]) => new Date(b) - new Date(a))
        .map(([date, records]) => {
            const dayTotal = records.reduce((sum, record) => sum + record.cost, 0);
            const dayDate = new Date(date).toLocaleDateString('es-CO', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            const recordsHtml = records
                .sort((a, b) => new Date(b.exitTime) - new Date(a.exitTime))
                .map(record => {
                    const entryTime = new Date(record.entryTime).toLocaleTimeString('es-CO', {
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    const exitTime = new Date(record.exitTime).toLocaleTimeString('es-CO', {
                        hour: '2-digit',
                        minute: '2-digit'
                    });

                    return `
                        <div class="monthly-record">
                            <span class="record-plate">${record.plate} (${record.type === 'carro' ? '🚗' : '🏍️'})</span>
                            <span class="record-time">${entryTime} - ${exitTime}</span>
                            <span class="record-cost">$${record.cost.toLocaleString('es-CO')}</span>
                        </div>
                    `;
                }).join('');

            return `
                <div class="monthly-day-group">
                    <div class="day-header">
                        <h3>${dayDate}</h3>
                        <span class="day-total">Total: $${dayTotal.toLocaleString('es-CO')}</span>
                    </div>
                    <div class="day-records">
                        ${recordsHtml}
                    </div>
                </div>
            `;
        }).join(''); }
        }

        function switchTab(tab) {
            // Actualizar botones
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelector(`[onclick="switchTab('${tab}')"]`).classList.add('active');
            
            // Actualizar contenido
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            document.getElementById(`${tab}Tab`).classList.add('active');
            
           if (tab === 'history') {
    parking.renderHistory();
} else if (tab === 'monthly') {
    parking.renderMonthlyHistory();
}
        }

        // Inicializar sistema
        const parking = new ParkingSystem();
        
        // Actualizar costos cada minuto
        setInterval(() => {
            parking.renderVehicles();
        }, 60000);
 