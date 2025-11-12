// ============================================================================
// GLOBAL VARIABLES
// ============================================================================
let scene, camera, renderer, controls;
let composer, bloomPass; // Post-processing
let leftLungMesh = null;
let rightLungMesh = null;
let currentMode = 'Full';
let isAutoRotate = false;
let sliderConfigs = {
    Left: [],
    Right: []
};
let currentCoefficients = {
    Left: [],
    Right: []
};
let isSyncEnabled = {
    Left: false,
    Right: false
};
let isGlobalSyncEnabled = false; // Đồng bộ giữa Left và Right master sliders

// Material and lighting settings
let currentMaterialType = 0; // 0: Standard, 1: Glass, 2: Metallic, 3: Toon
let currentLightingMode = 0; // 0: Studio, 1: Medical, 2: Dramatic
let showWireframe = false;

// Smooth animation variables
let targetVertices = {
    Left: null,
    Right: null
};
let currentVertices = {
    Left: null,
    Right: null
};
let isAnimating = {
    Left: false,
    Right: false
};
const LERP_SPEED = 0.08; // Smooth interpolation speed (lower = smoother)

// Debouncing for slider updates
let updateTimeout = null;
const UPDATE_DELAY = 16; // ~60fps

// Auto-detect API base URL (works for both local and ngrok)
const API_BASE = `${window.location.origin}/api`;

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('App initialized');
    await loadPatientList();
    setupEventListeners();
    initThreeJS();
});

// ============================================================================
// THREE.JS SETUP
// ============================================================================

function initThreeJS() {
    const container = document.getElementById('viewer-container');
    
    // Scene với fog cho depth perception
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    scene.fog = new THREE.Fog(0x0a0a0a, 100, 800);
    
    // Camera với FOV tốt hơn
    camera = new THREE.PerspectiveCamera(
        60,
        container.clientWidth / container.clientHeight,
        0.1,
        2000
    );
    camera.position.set(200, 150, 300);
    
    // Renderer với các settings cao cấp
    renderer = new THREE.WebGLRenderer({ 
        antialias: true, 
        alpha: true,
        powerPreference: "high-performance"
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    
    // Remove placeholder and add canvas
    const placeholder = container.querySelector('.placeholder');
    if (placeholder) placeholder.style.display = 'none';
    container.appendChild(renderer.domElement);
    renderer.domElement.id = 'viewer-canvas';
    
    // Setup lighting (Studio mode default)
    setupLighting(0);
    
    // Enhanced controls với smooth damping
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05; // Smooth damping
    controls.rotateSpeed = 0.5;
    controls.zoomSpeed = 1.0;
    controls.panSpeed = 0.7;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0;
    controls.minDistance = 100;
    controls.maxDistance = 800;
    controls.maxPolarAngle = Math.PI * 0.95;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    
    // Setup post-processing
    setupPostProcessing();
    
    // Add grid helper
    const gridHelper = new THREE.GridHelper(400, 40, 0x444444, 0x222222);
    gridHelper.position.y = -100;
    scene.add(gridHelper);
    
    // Add subtle ambient particles/stars
    addBackgroundParticles();
    
    // Handle window resize
    window.addEventListener('resize', onWindowResize);
    
    // Start animation loop
    animate();
    
    console.log('Advanced Three.js initialized');
}

function setupLighting(mode) {
    // Remove old lights
    scene.children.filter(child => child.isLight).forEach(light => {
        scene.remove(light);
    });
    
    switch(mode) {
        case 0: // Studio lighting
            const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
            scene.add(ambientLight);
            
            const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
            keyLight.position.set(100, 100, 100);
            keyLight.castShadow = true;
            keyLight.shadow.camera.near = 0.1;
            keyLight.shadow.camera.far = 500;
            keyLight.shadow.mapSize.width = 2048;
            keyLight.shadow.mapSize.height = 2048;
            scene.add(keyLight);
            
            const fillLight = new THREE.DirectionalLight(0x4488ff, 0.5);
            fillLight.position.set(-80, 50, -100);
            scene.add(fillLight);
            
            const rimLight = new THREE.DirectionalLight(0xff8844, 0.3);
            rimLight.position.set(0, 50, -100);
            scene.add(rimLight);
            break;
            
        case 1: // Medical lighting (bright, clinical)
            const medAmbient = new THREE.AmbientLight(0xffffff, 0.7);
            scene.add(medAmbient);
            
            const medMain = new THREE.DirectionalLight(0xffffff, 0.8);
            medMain.position.set(50, 100, 50);
            scene.add(medMain);
            
            const medFill = new THREE.DirectionalLight(0xffffff, 0.5);
            medFill.position.set(-50, 50, -50);
            scene.add(medFill);
            break;
            
        case 2: // Dramatic lighting
            const dramAmbient = new THREE.AmbientLight(0x1a1a2e, 0.2);
            scene.add(dramAmbient);
            
            const dramKey = new THREE.SpotLight(0xff4444, 2.0);
            dramKey.position.set(100, 150, 100);
            dramKey.angle = Math.PI / 6;
            dramKey.penumbra = 0.3;
            dramKey.castShadow = true;
            scene.add(dramKey);
            
            const dramRim = new THREE.SpotLight(0x4444ff, 1.5);
            dramRim.position.set(-100, 100, -100);
            dramRim.angle = Math.PI / 6;
            dramRim.penumbra = 0.3;
            scene.add(dramRim);
            
            const dramFill = new THREE.PointLight(0x8844ff, 0.5, 300);
            dramFill.position.set(0, -50, 0);
            scene.add(dramFill);
            break;
    }
}

function setupPostProcessing() {
    // Render pass
    const renderPass = new THREE.RenderPass(scene, camera);
    
    // Bloom pass for glow effect
    bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.5,  // strength
        0.4,  // radius
        0.85  // threshold
    );
    
    // Composer
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
}

function addBackgroundParticles() {
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = 500;
    const positions = new Float32Array(particlesCount * 3);
    
    for (let i = 0; i < particlesCount * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 1000;
    }
    
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const particlesMaterial = new THREE.PointsMaterial({
        color: 0x4488ff,
        size: 2,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending
    });
    
    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particles);
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    
    // Smooth mesh animation loop
    smoothUpdateMesh('Left');
    smoothUpdateMesh('Right');
    
    // Render with post-processing
    if (composer) {
        composer.render();
    } else {
        renderer.render(scene, camera);
    }
}

function smoothUpdateMesh(side) {
    const mesh = side === 'Left' ? leftLungMesh : rightLungMesh;
    
    if (!mesh || !targetVertices[side] || !isAnimating[side]) return;
    
    const positions = mesh.geometry.attributes.position;
    const target = targetVertices[side];
    const current = currentVertices[side];
    
    let hasReachedTarget = true;
    
    // Smooth interpolation với easing
    for (let i = 0; i < target.length; i++) {
        const diff = target[i] - current[i];
        
        if (Math.abs(diff) > 0.0001) {
            hasReachedTarget = false;
            current[i] += diff * LERP_SPEED;
        } else {
            current[i] = target[i];
        }
        
        positions.array[i] = current[i];
    }
    
    positions.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    
    // Update edges nếu tồn tại
    const edges = mesh.children.find(child => child.type === 'LineSegments');
    if (edges && hasReachedTarget) {
        edges.geometry.dispose();
        edges.geometry = new THREE.EdgesGeometry(mesh.geometry, 15);
    }
    
    // Stop animation khi đạt target
    if (hasReachedTarget) {
        isAnimating[side] = false;
    }
}

function onWindowResize() {
    const container = document.getElementById('viewer-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    if (composer) {
        composer.setSize(container.clientWidth, container.clientHeight);
    }
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

async function loadPatientList() {
    try {
        const response = await fetch(`${API_BASE}/patients`);
        const data = await response.json();
        
        const patientSelect = document.getElementById('patient-select');
        const visPatientSelect = document.getElementById('vis-patient-select');
        
        data.patients.forEach(patient => {
            const option1 = new Option(patient, patient);
            const option2 = new Option(patient, patient);
            patientSelect.add(option1);
            visPatientSelect.add(option2);
        });
        
        console.log('Loaded patients:', data.patients);
    } catch (error) {
        console.error('Error loading patients:', error);
        showError('Không thể tải danh sách bệnh nhân');
    }
}

async function trainModel() {
    const patient = document.getElementById('patient-select').value;
    const phase = document.getElementById('phase-select').value;
    
    if (!patient) {
        showError('Vui lòng chọn bệnh nhân');
        return;
    }
    
    const trainBtn = document.getElementById('train-btn');
    const progressBox = document.getElementById('train-progress');
    const resultBox = document.getElementById('train-result');
    
    // Show progress
    trainBtn.disabled = true;
    progressBox.style.display = 'block';
    resultBox.style.display = 'none';
    
    try {
        const response = await fetch(`${API_BASE}/train`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ patient, phase })
        });
        
        const data = await response.json();
        
        if (data.success) {
            let resultHTML = `<strong>✅ Training thành công!</strong><br><br>`;
            data.results.forEach(r => {
                resultHTML += `
                    <strong>${r.phase}:</strong><br>
                    - Left: ${r.left_components} components<br>
                    - Right: ${r.right_components} components<br><br>
                `;
            });
            resultBox.innerHTML = resultHTML;
            resultBox.className = 'result-box';
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    } catch (error) {
        console.error('Training error:', error);
        resultBox.innerHTML = `<strong>❌ Lỗi:</strong> ${error.message}`;
        resultBox.className = 'result-box error';
    } finally {
        trainBtn.disabled = false;
        progressBox.style.display = 'none';
        resultBox.style.display = 'block';
    }
}

async function loadModel() {
    const patient = document.getElementById('vis-patient-select').value;
    const phase = document.getElementById('vis-phase-select').value;
    const mode = document.getElementById('vis-mode-select').value;
    
    if (!patient) {
        showError('Vui lòng chọn bệnh nhân');
        return;
    }
    
    const loadBtn = document.getElementById('load-btn');
    const progressBox = document.getElementById('load-progress');
    
    loadBtn.disabled = true;
    progressBox.style.display = 'block';
    
    try {
        // Load model configuration
        const response = await fetch(`${API_BASE}/load_model`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ patient, phase, mode })
        });
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        currentMode = mode;
        
        // Clear old meshes
        clearMeshes();
        
        // Load mesh data for Left lung
        if (mode === 'Left' || mode === 'Full') {
            await loadAndRenderMesh('Left', 0x4ade80);  // Green
        }
        
        // Load mesh data for Right lung
        if (mode === 'Right' || mode === 'Full') {
            await loadAndRenderMesh('Right', 0x3b82f6);  // Blue
        }
        
        // Setup sliders với data mới (có sliders_left và sliders_right)
        setupSliders(data);
        
        // Update UI
        document.getElementById('viewer-status').textContent = 
            `Model: ${patient} - ${phase} - ${mode}`;
        
        // Reset camera
        resetCamera();
        
    } catch (error) {
        console.error('Load model error:', error);
        showError(`Không thể tải model: ${error.message}`);
    } finally {
        loadBtn.disabled = false;
        progressBox.style.display = 'none';
    }
}

async function loadAndRenderMesh(side, color) {
    try {
        const response = await fetch(`${API_BASE}/get_mesh?side=${side}`);
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        
        const vertices = new Float32Array(data.vertices);
        const indices = new Uint32Array(data.faces);
        
        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setIndex(new THREE.BufferAttribute(indices, 1));
        geometry.computeVertexNormals();
        
        // Initialize animation buffers
        currentVertices[side] = new Float32Array(vertices);
        targetVertices[side] = new Float32Array(vertices);
        isAnimating[side] = false;
        
        // Create advanced material based on current type
        const material = createMaterial(color, currentMaterialType);
        
        // Create mesh
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Add outline/edge glow
        const edgeGeometry = new THREE.EdgesGeometry(geometry, 15);
        const edgeMaterial = new THREE.LineBasicMaterial({ 
            color: 0xffffff, 
            opacity: 0.15, 
            transparent: true,
            linewidth: 1
        });
        const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
        mesh.add(edges);
        
        // Store mesh reference
        if (side === 'Left') {
            leftLungMesh = mesh;
        } else {
            rightLungMesh = mesh;
        }
        
        scene.add(mesh);
        
        // Animate mesh entrance
        mesh.scale.set(0.01, 0.01, 0.01);
        animateMeshEntrance(mesh);
        
        console.log(`Loaded ${side} lung: ${vertices.length / 3} vertices, ${indices.length / 3} faces`);
        
        updateStats();
        
    } catch (error) {
        console.error(`Error loading ${side} mesh:`, error);
        throw error;
    }
}

function createMaterial(color, type) {
    switch(type) {
        case 0: // Standard PBR
            return new THREE.MeshStandardMaterial({
                color: color,
                metalness: 0.2,
                roughness: 0.4,
                transparent: true,
                opacity: 0.9,
                side: THREE.DoubleSide,
                envMapIntensity: 1.0,
                flatShading: false
            });
            
        case 1: // Glass/Transparent
            return new THREE.MeshPhysicalMaterial({
                color: color,
                metalness: 0.0,
                roughness: 0.1,
                transmission: 0.9,
                thickness: 0.5,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide,
                clearcoat: 1.0,
                clearcoatRoughness: 0.1
            });
            
        case 2: // Metallic
            return new THREE.MeshStandardMaterial({
                color: color,
                metalness: 0.9,
                roughness: 0.2,
                transparent: true,
                opacity: 0.95,
                side: THREE.DoubleSide,
                emissive: color,
                emissiveIntensity: 0.1
            });
            
        case 3: // Toon/Cartoon
            return new THREE.MeshToonMaterial({
                color: color,
                transparent: true,
                opacity: 0.85,
                side: THREE.DoubleSide
            });
            
        default:
            return new THREE.MeshStandardMaterial({
                color: color,
                transparent: true,
                opacity: 0.9,
                side: THREE.DoubleSide
            });
    }
}

function animateMeshEntrance(mesh) {
    const duration = 1000; // 1 second
    const startTime = Date.now();
    
    function animate() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Ease out cubic
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        
        mesh.scale.set(easeProgress, easeProgress, easeProgress);
        mesh.rotation.y = (1 - easeProgress) * Math.PI * 2;
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }
    
    animate();
}

async function updateMeshWithCoefficients(side, coefficients) {
    try {
        const response = await fetch(`${API_BASE}/update_mesh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ coefficients, side })
        });
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        // Set target vertices và bật animation
        const mesh = side === 'Left' ? leftLungMesh : rightLungMesh;
        if (mesh && targetVertices[side]) {
            const newVertices = new Float32Array(data.vertices);
            
            // Update target
            targetVertices[side].set(newVertices);
            
            // Start smooth animation
            isAnimating[side] = true;
        }
        
    } catch (error) {
        console.error(`Error updating ${side} mesh:`, error);
    }
}

// ============================================================================
// UI FUNCTIONS
// ============================================================================

function setupSliders(data) {
    const container = document.getElementById('sliders-container');
    const section = document.getElementById('sliders-section');
    
    container.innerHTML = '';
    
    // Header với option đồng bộ global giữa Left và Right
    const globalSyncHTML = `
        <div class="global-sync-container">
            <label class="global-sync-label" title="Đồng bộ cả 2 phổi cùng lúc (chỉ khi cả 2 đều bật Master Control)">
                <input type="checkbox" id="global-sync-checkbox" />
                <span style="font-weight: 700; color: #e74c3c;">
                    ⚡ Đồng bộ TOÀN CỤC (Left ↔️ Right)
                </span>
            </label>
            <div class="global-sync-hint">
                ⚠️ Chỉ hoạt động khi cả 2 phổi đều BẬT "Đồng bộ tất cả PC"
            </div>
        </div>
    `;
    
    // Tạo layout 2 cột
    const columnsHTML = globalSyncHTML + `
        <div class="sliders-columns">
            <div class="left-column">
                <h3 class="slider-header">
                    Phổi Trái (Left Lung)
                    ${data.model_info?.left ? `
                    <div class="model-info">
                        <span>Vertices: ${data.model_info.left.n_vertices}</span>
                        <span>Faces: ${data.model_info.left.n_faces}</span>
                        <span>Variance: ${data.model_info.left.total_variance_explained.toFixed(1)}%</span>
                    </div>` : ''}
                </h3>
                <div id="sliders-left"></div>
            </div>
            <div class="right-column">
                <h3 class="slider-header">
                    Phổi Phải (Right Lung)
                    ${data.model_info?.right ? `
                    <div class="model-info">
                        <span>Vertices: ${data.model_info.right.n_vertices}</span>
                        <span>Faces: ${data.model_info.right.n_faces}</span>
                        <span>Variance: ${data.model_info.right.total_variance_explained.toFixed(1)}%</span>
                    </div>` : ''}
                </h3>
                <div id="sliders-right"></div>
            </div>
        </div>
    `;
    
    container.innerHTML = columnsHTML;
    
    // Tạo sliders cho từng bên
    if (data.sliders_left && data.sliders_left.length > 0) {
        createSlidersForSide('Left', data.sliders_left);
    }
    
    if (data.sliders_right && data.sliders_right.length > 0) {
        createSlidersForSide('Right', data.sliders_right);
    }
    
    // Setup global sync sau khi cả 2 bên đã được tạo
    setupGlobalSync();
    
    section.style.display = 'block';
}

function createSlidersForSide(side, sliderData) {
    const containerId = `sliders-${side.toLowerCase()}`;
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Khởi tạo coefficients cho side này
    currentCoefficients[side] = new Array(sliderData.length).fill(0);
    sliderConfigs[side] = sliderData;
    
    // Master slider cho side này
    const masterHTML = `
        <div class="master-slider-group">
            <label class="sync-label" title="Kích hoạt để điều khiển tất cả ${sliderData.length} PC cùng lúc">
                <input type="checkbox" id="sync-checkbox-${side}" />
                <span style="font-weight: 600;">
                    ${side === 'Left' ? '🟢' : '🔵'} Đồng bộ tất cả PC (${side === 'Left' ? 'Phổi Trái' : 'Phổi Phải'})
                </span>
            </label>
            <div class="master-slider-container" id="master-container-${side}" style="display: none;">
                <div class="slider-label">
                    <span><strong>🎛️ Master Control</strong></span>
                    <span class="slider-value" id="master-value-${side}">0.00</span>
                </div>
                <input type="range" id="master-slider-${side}" min="-3" max="3" value="0" step="0.01" />
                <div class="master-hint">
                    💡 Kéo để điều chỉnh tất cả ${sliderData.length} PCs theo tỷ lệ
                </div>
            </div>
        </div>
    `;
    
    container.innerHTML = masterHTML;
    
    // Individual sliders
    sliderData.forEach((slider, index) => {
        const sliderGroup = document.createElement('div');
        sliderGroup.className = 'slider-group';
        
        sliderGroup.innerHTML = `
            <div class="slider-label">
                <span>${slider.name}</span>
                <span class="variance-badge">${slider.variance_explained.toFixed(1)}%</span>
                <span class="slider-value" id="value-${side}-${index}">0.00</span>
            </div>
            <div class="slider-details">
                Range: [${slider.min.toFixed(1)}, ${slider.max.toFixed(1)}] | Std: ${slider.std_dev.toFixed(2)}
            </div>
            <input 
                type="range" 
                id="slider-${side}-${index}"
                min="${slider.min}"
                max="${slider.max}"
                value="${slider.value}"
                step="0.01"
                data-side="${side}"
                data-index="${index}"
            >
        `;
        
        container.appendChild(sliderGroup);
        
        const sliderElement = document.getElementById(`slider-${side}-${index}`);
        sliderElement.addEventListener('input', (e) => {
            onSliderChange(side, index, parseFloat(e.target.value));
        });
    });
    
    // Setup master slider cho side này
    setupMasterSliderForSide(side);
}

function setupMasterSliderForSide(side) {
    const syncCheckbox = document.getElementById(`sync-checkbox-${side}`);
    const masterContainer = document.getElementById(`master-container-${side}`);
    const masterSlider = document.getElementById(`master-slider-${side}`);
    const masterValue = document.getElementById(`master-value-${side}`);
    
    if (!syncCheckbox || !masterSlider) return;
    
    syncCheckbox.addEventListener('change', (e) => {
        isSyncEnabled[side] = e.target.checked;
        masterContainer.style.display = isSyncEnabled[side] ? 'block' : 'none';
        
        if (!isSyncEnabled[side]) {
            masterSlider.value = 0;
            masterValue.textContent = '0.00';
        }
    });
    
    masterSlider.addEventListener('input', (e) => {
        if (!isSyncEnabled[side]) return;
        
        const value = parseFloat(e.target.value);
        masterValue.textContent = value.toFixed(2);
        
        const masterRatio = value / 3.0;
        
        // Cập nhật tất cả sliders của side này
        currentCoefficients[side].forEach((_, index) => {
            const slider = document.getElementById(`slider-${side}-${index}`);
            const valueDisplay = document.getElementById(`value-${side}-${index}`);
            
            if (slider) {
                const sliderMax = parseFloat(slider.max);
                const newValue = masterRatio * sliderMax;
                
                slider.value = newValue;
                valueDisplay.textContent = newValue.toFixed(2);
                currentCoefficients[side][index] = newValue;
            }
        });
        
        updateMeshWithCoefficients(side, currentCoefficients[side]);
        
        // Nếu global sync được bật, đồng bộ sang bên kia
        if (isGlobalSyncEnabled) {
            const otherSide = side === 'Left' ? 'Right' : 'Left';
            if (isSyncEnabled[otherSide]) {
                const otherMasterSlider = document.getElementById(`master-slider-${otherSide}`);
                const otherMasterValue = document.getElementById(`master-value-${otherSide}`);
                
                if (otherMasterSlider) {
                    // Đồng bộ giá trị master slider
                    otherMasterSlider.value = value;
                    otherMasterValue.textContent = value.toFixed(2);
                    
                    // Cập nhật tất cả sliders của bên kia
                    currentCoefficients[otherSide].forEach((_, index) => {
                        const slider = document.getElementById(`slider-${otherSide}-${index}`);
                        const valueDisplay = document.getElementById(`value-${otherSide}-${index}`);
                        
                        if (slider) {
                            const sliderMax = parseFloat(slider.max);
                            const newValue = masterRatio * sliderMax;
                            
                            slider.value = newValue;
                            valueDisplay.textContent = newValue.toFixed(2);
                            currentCoefficients[otherSide][index] = newValue;
                        }
                    });
                    
                    updateMeshWithCoefficients(otherSide, currentCoefficients[otherSide]);
                }
            }
        }
    });
}

function setupGlobalSync() {
    const globalCheckbox = document.getElementById('global-sync-checkbox');
    if (!globalCheckbox) return;
    
    globalCheckbox.addEventListener('change', (e) => {
        isGlobalSyncEnabled = e.target.checked;
        
        // Hiển thị cảnh báo nếu bật global sync
        if (isGlobalSyncEnabled) {
            const bothEnabled = isSyncEnabled.Left && isSyncEnabled.Right;
            if (!bothEnabled) {
                alert('⚠️ Lưu ý: Global Sync chỉ hoạt động khi CẢ 2 phổi đều bật "Đồng bộ tất cả PC"\n\n' +
                      'Hiện tại:\n' +
                      `- Phổi Trái: ${isSyncEnabled.Left ? '✅ Đã bật' : '❌ Chưa bật'}\n` +
                      `- Phổi Phải: ${isSyncEnabled.Right ? '✅ Đã bật' : '❌ Chưa bật'}`);
            } else {
                console.log('✅ Global Sync đã được bật - 2 Master Sliders sẽ đồng bộ với nhau');
            }
        }
    });
}

function updateMeshes() {
    if (updateTimeout) {
        clearTimeout(updateTimeout);
    }
    
    updateTimeout = setTimeout(() => {
        if (currentMode === 'Left' || currentMode === 'Full') {
            updateMeshWithCoefficients('Left', currentCoefficients.Left);
        }
        
        if (currentMode === 'Right' || currentMode === 'Full') {
            updateMeshWithCoefficients('Right', currentCoefficients.Right);
        }
    }, UPDATE_DELAY);
}

function onSliderChange(side, index, value) {
    // Update display
    document.getElementById(`value-${side}-${index}`).textContent = value.toFixed(2);
    
    // Update coefficients
    currentCoefficients[side][index] = value;
    
    // Visual feedback - highlight slider
    const slider = document.getElementById(`slider-${side}-${index}`);
    if (slider) {
        slider.parentElement.style.transition = 'all 0.2s ease';
        slider.parentElement.style.transform = 'scale(1.02)';
        slider.parentElement.style.boxShadow = '0 4px 12px rgba(52, 152, 219, 0.3)';
        
        setTimeout(() => {
            slider.parentElement.style.transform = 'scale(1)';
            slider.parentElement.style.boxShadow = '';
        }, 200);
    }
    
    // Nếu đang ở chế độ sync, cập nhật master slider
    if (isSyncEnabled[side]) {
        updateMasterSliderFromIndividual(side);
    }
    
    // Update mesh cho side này
    updateMeshWithCoefficients(side, currentCoefficients[side]);
    
    // Update meshes với debouncing
    updateMeshes();
}

function updateMasterSliderFromIndividual(side) {
    const masterSlider = document.getElementById(`master-slider-${side}`);
    const masterValue = document.getElementById(`master-value-${side}`);
    
    if (!masterSlider) return;
    
    let totalRatio = 0;
    let count = 0;
    
    currentCoefficients[side].forEach((coeff, index) => {
        const slider = document.getElementById(`slider-${side}-${index}`);
        if (slider) {
            const max = parseFloat(slider.max);
            const ratio = coeff / max;
            totalRatio += ratio;
            count++;
        }
    });
    
    const avgRatio = count > 0 ? totalRatio / count : 0;
    const masterVal = avgRatio * 3.0;
    
    masterSlider.value = masterVal;
    masterValue.textContent = masterVal.toFixed(2);
}

function resetSliders() {
    // Reset Left
    if (currentCoefficients.Left) {
        currentCoefficients.Left.fill(0);
        sliderConfigs.Left.forEach((_, index) => {
            const slider = document.getElementById(`slider-Left-${index}`);
            const valueDisplay = document.getElementById(`value-Left-${index}`);
            if (slider) {
                slider.value = 0;
                valueDisplay.textContent = '0.00';
            }
        });
        updateMeshWithCoefficients('Left', currentCoefficients.Left);
    }
    
    // Reset Right
    if (currentCoefficients.Right) {
        currentCoefficients.Right.fill(0);
        sliderConfigs.Right.forEach((_, index) => {
            const slider = document.getElementById(`slider-Right-${index}`);
            const valueDisplay = document.getElementById(`value-Right-${index}`);
            if (slider) {
                slider.value = 0;
                valueDisplay.textContent = '0.00';
            }
        });
        updateMeshWithCoefficients('Right', currentCoefficients.Right);
    }
}

function clearMeshes() {
    if (leftLungMesh) {
        scene.remove(leftLungMesh);
        leftLungMesh.geometry.dispose();
        leftLungMesh.material.dispose();
        leftLungMesh = null;
    }
    
    if (rightLungMesh) {
        scene.remove(rightLungMesh);
        rightLungMesh.geometry.dispose();
        rightLungMesh.material.dispose();
        rightLungMesh = null;
    }
}

function updateStats() {
    let totalVertices = 0;
    let totalFaces = 0;
    
    if (leftLungMesh) {
        totalVertices += leftLungMesh.geometry.attributes.position.count;
        totalFaces += leftLungMesh.geometry.index.count / 3;
    }
    
    if (rightLungMesh) {
        totalVertices += rightLungMesh.geometry.attributes.position.count;
        totalFaces += rightLungMesh.geometry.index.count / 3;
    }
    
    document.getElementById('viewer-stats').textContent = 
        `Vertices: ${totalVertices.toLocaleString()} | Faces: ${Math.floor(totalFaces).toLocaleString()}`;
}

function resetCamera() {
    camera.position.set(0, 0, 300);
    controls.target.set(0, 0, 0);
    controls.update();
}

function toggleAutoRotate() {
    isAutoRotate = !isAutoRotate;
    controls.autoRotate = isAutoRotate;
    controls.autoRotateSpeed = 1.0; // Rotation speed
    
    const btn = document.getElementById('rotate-btn');
    if (isAutoRotate) {
        btn.style.background = 'linear-gradient(135deg, #3498db, #2980b9)';
        btn.style.color = 'white';
        btn.style.boxShadow = '0 4px 12px rgba(52, 152, 219, 0.4)';
        console.log('Auto-rotate: ON');
    } else {
        btn.style.background = '';
        btn.style.color = '';
        btn.style.boxShadow = '';
        console.log('Auto-rotate: OFF');
    }
}

function changeMaterial() {
    currentMaterialType = (currentMaterialType + 1) % 4;
    const materialNames = ['Standard', 'Glass', 'Metallic', 'Toon'];
    
    // Update left lung
    if (leftLungMesh) {
        const newMaterial = createMaterial(0x4ade80, currentMaterialType);
        leftLungMesh.material.dispose();
        leftLungMesh.material = newMaterial;
    }
    
    // Update right lung
    if (rightLungMesh) {
        const newMaterial = createMaterial(0x3b82f6, currentMaterialType);
        rightLungMesh.material.dispose();
        rightLungMesh.material = newMaterial;
    }
    
    console.log('Material changed to:', materialNames[currentMaterialType]);
}

function toggleWireframe() {
    showWireframe = !showWireframe;
    
    [leftLungMesh, rightLungMesh].forEach(mesh => {
        if (mesh) {
            mesh.material.wireframe = showWireframe;
        }
    });
    
    const btn = document.getElementById('wireframe-btn');
    if (showWireframe) {
        btn.style.background = 'linear-gradient(135deg, #e74c3c, #c0392b)';
        btn.style.color = 'white';
        btn.style.boxShadow = '0 4px 12px rgba(231, 76, 60, 0.4)';
        console.log('Wireframe: ON');
    } else {
        btn.style.background = '';
        btn.style.color = '';
        btn.style.boxShadow = '';
        console.log('Wireframe: OFF');
    }
}

function changeLighting() {
    currentLightingMode = (currentLightingMode + 1) % 3;
    setupLighting(currentLightingMode);
    
    const lightingNames = ['Studio', 'Medical', 'Dramatic'];
    console.log('Lighting changed to:', lightingNames[currentLightingMode]);
    
    // Update background based on lighting
    const backgrounds = [0x0a0a0a, 0x1a1a1a, 0x000000];
    scene.background = new THREE.Color(backgrounds[currentLightingMode]);
}

function takeScreenshot() {
    if (!renderer) {
        showError('Vui lòng load model trước khi chụp ảnh');
        return;
    }
    
    try {
        // Render one frame to ensure current state
        renderer.render(scene, camera);
        
        const canvas = renderer.domElement;
        const link = document.createElement('a');
        
        // Get current patient, phase info for filename
        const patient = document.getElementById('patient-select').value;
        const phase = document.getElementById('phase-select').value;
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        
        link.download = `lung_${patient}_${phase}_${timestamp}.png`;
        link.href = canvas.toDataURL('image/png', 1.0);
        link.click();
        
        console.log('Screenshot saved:', link.download);
        
        // Visual feedback
        const btn = document.getElementById('screenshot-btn');
        const originalBg = btn.style.background;
        btn.style.background = '#27ae60';
        setTimeout(() => {
            btn.style.background = originalBg;
        }, 300);
    } catch (error) {
        console.error('Screenshot error:', error);
        showError('Không thể chụp ảnh. Lỗi: ' + error.message);
    }
}

function showError(message) {
    alert(message);
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

function setupEventListeners() {
    // Training
    document.getElementById('train-btn').addEventListener('click', trainModel);
    
    // Visualization
    document.getElementById('load-btn').addEventListener('click', loadModel);
    document.getElementById('reset-btn').addEventListener('click', resetSliders);
    
    // Viewer controls
    document.getElementById('rotate-btn').addEventListener('click', toggleAutoRotate);
    document.getElementById('zoom-reset-btn').addEventListener('click', resetCamera);
    document.getElementById('screenshot-btn').addEventListener('click', takeScreenshot);
    document.getElementById('material-btn').addEventListener('click', changeMaterial);
    document.getElementById('wireframe-btn').addEventListener('click', toggleWireframe);
    document.getElementById('lighting-btn').addEventListener('click', changeLighting);
}
