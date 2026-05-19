(function() {
    'use strict';

    const map = L.map('map').setView([40.007, -90.000], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    let markers = {};  // id -> L.marker
    let pointsData = [];
    let selectedId = null;

    const robotList = document.getElementById('robot-list');
    const categoryFilter = document.getElementById('category-filter');
    const addRobotBtn = document.getElementById('add-robot-btn');
    const addModal = document.getElementById('add-modal');
    const closeModal = document.getElementById('close-modal');
    const addForm = document.getElementById('add-robot-form');

    // Fetch and render points
    function loadPoints(category) {
        let url = '/api/points';
        if (category) url += '?category=' + encodeURIComponent(category);
        fetch(url)
            .then(res => res.json())
            .then(data => {
                pointsData = data;
                renderMarkers();
                renderList();
            })
            .catch(err => console.error('Failed to load points:', err));
    }

    function renderMarkers() {
        // Clear existing markers
        Object.values(markers).forEach(m => map.removeLayer(m));
        markers = {};

        pointsData.forEach(p => {
            const color = getCategoryColor(p.category);
            const icon = L.divIcon({
                className: 'custom-marker',
                html: `<div style="background:${color}; width:24px; height:24px; border-radius:50%; border:2px solid white; box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });
            const marker = L.marker([p.lat, p.lng], { icon }).addTo(map);
            marker.bindPopup(`
                <b>${p.name}</b><br>
                Battery: ${p.battery}%<br>
                Status: ${p.status}<br>
                Category: ${p.category}<br>
                Route: ${p.route || 'N/A'}
            `);
            marker.on('click', () => {
                selectRobot(p.id);
                // highlight list item
                document.querySelectorAll('.robot-item').forEach(el => el.classList.remove('selected'));
                const li = document.querySelector(`.robot-item[data-id="${p.id}"]`);
                if (li) li.classList.add('selected');
            });
            markers[p.id] = marker;
        });

        // If a robot was selected, re-select it (if still present)
        if (selectedId && markers[selectedId]) {
            markers[selectedId].openPopup();
        }
    }

    function renderList() {
        robotList.innerHTML = '';
        pointsData.forEach(p => {
            const li = document.createElement('li');
            li.className = 'robot-item' + (p.id === selectedId ? ' selected' : '');
            li.dataset.id = p.id;
            li.innerHTML = `
                <div class="robot-name">${p.name}</div>
                <div class="robot-meta">
                    <span class="battery-bar"><span class="battery-fill" style="width:${p.battery}%; background:${getBatteryColor(p.battery)};"></span></span>
                    <span class="status-indicator ${p.status}">${p.status}</span>
                    <span class="category-tag" style="background:${getCategoryColor(p.category)}">${p.category}</span>
                </div>
            `;
            li.addEventListener('click', () => {
                selectRobot(p.id);
                map.setView([p.lat, p.lng], 17);
                if (markers[p.id]) markers[p.id].openPopup();
            });
            robotList.appendChild(li);
        });
    }

    function selectRobot(id) {
        selectedId = id;
        // highlight in list
        document.querySelectorAll('.robot-item').forEach(el => el.classList.remove('selected'));
        const li = document.querySelector(`.robot-item[data-id="${id}"]`);
        if (li) li.classList.add('selected');
    }

    function getCategoryColor(cat) {
        const colors = {
            'Delivery': '#4CAF50',
            'Maintenance': '#2196F3',
            'Cleaning': '#FF9800',
            'Security': '#F44336'
        };
        return colors[cat] || '#9E9E9E';
    }

    function getBatteryColor(level) {
        if (level > 60) return '#4CAF50';
        if (level > 20) return '#FFC107';
        return '#F44336';
    }

    // Filter change
    categoryFilter.addEventListener('change', () => {
        loadPoints(categoryFilter.value);
    });

    // Add robot modal
    addRobotBtn.addEventListener('click', () => {
        addModal.classList.remove('hidden');
    });
    closeModal.addEventListener('click', () => {
        addModal.classList.add('hidden');
    });
    window.addEventListener('click', (e) => {
        if (e.target === addModal) addModal.classList.add('hidden');
    });

    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(addForm);
        const payload = {
            name: formData.get('name'),
            lat: parseFloat(formData.get('lat')),
            lng: parseFloat(formData.get('lng')),
            battery: parseInt(formData.get('battery')),
            status: formData.get('status'),
            category: formData.get('category'),
            route: formData.get('route')
        };
        fetch('/api/telemetry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(() => {
            addForm.reset();
            addModal.classList.add('hidden');
            loadPoints(categoryFilter.value);
        })
        .catch(err => console.error('Failed to add robot:', err));
    });

    // Initial load
    loadPoints();
})();
