// Controller Selection UI
export class ControllerUI {
    constructor(inputManager) {
        this.inputManager = inputManager;
        this.modal = document.getElementById('controller-modal');
        this.controllerList = document.getElementById('controller-list');
        this.btnController = document.getElementById('btn-controller');
        this.btnCloseModal = document.getElementById('btn-close-modal');

        this.setupEventListeners();
        this.updateInterval = null;
    }

    setupEventListeners() {
        // Open modal
        this.btnController.addEventListener('click', () => {
            this.openModal();
        });

        // Close modal
        this.btnCloseModal.addEventListener('click', () => {
            this.closeModal();
        });

        // Close on background click
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
    }

    openModal() {
        this.modal.style.display = 'flex';
        this.updateControllerList();

        // Update list every 500ms while modal is open
        this.updateInterval = setInterval(() => {
            this.updateControllerList();
        }, 500);
    }

    closeModal() {
        this.modal.style.display = 'none';

        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    updateControllerList() {
        const gamepads = navigator.getGamepads();
        const controllers = [];

        // Find all connected gamepads
        for (let i = 0; i < gamepads.length; i++) {
            if (gamepads[i]) {
                controllers.push({
                    index: i,
                    id: gamepads[i].id,
                    connected: gamepads[i].connected
                });
            }
        }

        // Update UI
        if (controllers.length === 0) {
            this.controllerList.innerHTML = `
                <p style="color: #666;">No controllers detected. Make sure your controller is paired via Bluetooth and press any button.</p>
            `;
        } else {
            let html = '<div style="display: flex; flex-direction: column; gap: 10px;">';

            controllers.forEach(controller => {
                const isSelected = this.inputManager.gamepadIndex === controller.index;
                const bgColor = isSelected ? '#4CAF50' : '#444';
                const statusText = isSelected ? '✓ Selected' : 'Click to Select';

                html += `
                    <button 
                        class="controller-item" 
                        data-index="${controller.index}"
                        style="
                            padding: 15px;
                            background: ${bgColor};
                            color: white;
                            border: 2px solid ${isSelected ? '#66BB6A' : '#666'};
                            border-radius: 5px;
                            cursor: pointer;
                            text-align: left;
                            transition: all 0.2s;
                        "
                        onmouseover="this.style.background='${isSelected ? '#66BB6A' : '#555'}'"
                        onmouseout="this.style.background='${bgColor}'"
                    >
                        <div style="font-weight: bold; margin-bottom: 5px;">Controller ${controller.index}</div>
                        <div style="font-size: 12px; color: #ddd; margin-bottom: 5px;">${controller.id}</div>
                        <div style="font-size: 12px; color: ${isSelected ? '#C8E6C9' : '#aaa'};">${statusText}</div>
                    </button>
                `;
            });

            html += '</div>';
            this.controllerList.innerHTML = html;

            // Add click handlers
            const items = this.controllerList.querySelectorAll('.controller-item');
            items.forEach(item => {
                item.addEventListener('click', () => {
                    const index = parseInt(item.getAttribute('data-index'));
                    this.selectController(index);
                });
            });
        }
    }

    selectController(index) {
        console.log(`Selected controller ${index}`);
        this.inputManager.gamepadIndex = index;
        this.updateControllerList();

        // Show feedback
        this.btnController.textContent = `🎮 Controller ${index} Selected`;
        this.btnController.style.background = '#4CAF50';

        // Close modal after short delay
        setTimeout(() => {
            this.closeModal();
        }, 500);
    }
}
