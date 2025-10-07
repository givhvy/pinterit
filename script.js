// State management
let images = [];
let imageIdCounter = 0;

// DOM elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const canvas = document.getElementById('canvas');
const imageCount = document.getElementById('imageCount');
const clearAllBtn = document.getElementById('clearAll');

// Initialize
init();

function init() {
    setupEventListeners();
    updateUI();
}

function setupEventListeners() {
    // Drop zone events
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('drop', handleDrop);

    // File input
    fileInput.addEventListener('change', handleFileSelect);

    // Clear all button
    clearAllBtn.addEventListener('click', clearAll);

    // Prevent default drag behaviors on document
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => e.preventDefault());
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drag-over');

    const files = Array.from(e.dataTransfer.files);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));

    if (imageFiles.length > 0) {
        addImages(imageFiles);
    }
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    addImages(files);
    fileInput.value = ''; // Reset input
}

function addImages(files) {
    files.forEach(file => {
        const reader = new FileReader();

        reader.onload = (e) => {
            const imageData = {
                id: imageIdCounter++,
                src: e.target.result,
                name: file.name,
                file: file, // Store original file object
                path: file.path || null // Store file path if available
            };

            images.push(imageData);
            createImageElement(imageData);
            updateUI();
        };

        reader.readAsDataURL(file);
    });
}

function createImageElement(imageData) {
    const imageItem = document.createElement('div');
    imageItem.className = 'image-item';
    imageItem.dataset.id = imageData.id;

    const img = document.createElement('img');
    img.src = imageData.src;
    img.alt = imageData.name;
    img.draggable = true;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.innerHTML = '×';
    removeBtn.onclick = (e) => {
        e.stopPropagation();
        removeImage(imageData.id);
    };

    imageItem.appendChild(img);
    imageItem.appendChild(removeBtn);

    // Drag events on the image element
    img.addEventListener('dragstart', (e) => handleImageDragStart(e, imageData));
    img.addEventListener('dragend', handleImageDragEnd);

    canvas.appendChild(imageItem);
}

function handleImageDragStart(e, imageData) {
    e.stopPropagation();

    // Store the image ID for removal
    e.target.setAttribute('data-dragging-id', imageData.id);
    e.target.parentElement.classList.add('dragging');

    // Set the file directly for drag and drop to Filmora
    if (imageData.file) {
        e.dataTransfer.effectAllowed = 'copyMove';

        // Set the file directly
        const dt = e.dataTransfer;
        dt.items.add(imageData.file);

        // Also set file path if available (for Electron apps)
        if (imageData.path) {
            dt.setData('text/plain', imageData.path);
        }
    }
}

function handleImageDragEnd(e) {
    const imageId = e.target.getAttribute('data-dragging-id');
    const imageItem = e.target.parentElement;

    imageItem.classList.remove('dragging');

    // Check if the drag ended outside the window (likely dropped into another app)
    // We'll use a small timeout to detect if the image was successfully dropped
    setTimeout(() => {
        // If drag ended outside browser window
        if (e.dataTransfer.dropEffect === 'none' || e.dataTransfer.dropEffect === 'copy') {
            // Check if mouse is outside canvas
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX;
            const y = e.clientY;

            // If coordinates are 0,0 it means it was dropped outside the browser
            // Or if it's outside the canvas area
            if ((x === 0 && y === 0) ||
                x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
                removeImage(imageId);
                showNotification('Ảnh đã được chuyển ra ngoài');
            }
        }
    }, 100);
}

function removeImage(imageId) {
    // Remove from array
    images = images.filter(img => img.id != imageId);

    // Remove from DOM
    const element = canvas.querySelector(`[data-id="${imageId}"]`);
    if (element) {
        element.style.transition = 'all 0.3s';
        element.style.transform = 'scale(0)';
        element.style.opacity = '0';

        setTimeout(() => {
            element.remove();
            updateUI();
        }, 300);
    } else {
        updateUI();
    }
}

function clearAll() {
    if (images.length === 0) return;

    if (confirm(`Bạn có chắc muốn xóa tất cả ${images.length} ảnh?`)) {
        images = [];
        canvas.innerHTML = '';
        updateUI();
        showNotification('Đã xóa tất cả ảnh');
    }
}

function updateUI() {
    // Update count
    imageCount.textContent = `${images.length} ảnh`;

    // Toggle empty state
    if (images.length === 0) {
        canvas.classList.add('empty');
    } else {
        canvas.classList.remove('empty');
    }
}

function showNotification(message) {
    // Simple notification
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #48bb78;
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
