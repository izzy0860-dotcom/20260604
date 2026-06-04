// Scene setup
const scene = new THREE.Scene();

// Camera setup
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 300, 600);

// Renderer setup
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('canvas-container').appendChild(renderer.domElement);

// OrbitControls
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxDistance = 1500;
controls.minDistance = 50;

// Lighting
const ambientLight = new THREE.AmbientLight(0x222222); // Dim ambient light
scene.add(ambientLight);

const sunLight = new THREE.PointLight(0xffffff, 2, 1000);
scene.add(sunLight);

// Texture Loader (using basic colors since textures are external, but colors look great with good materials)
const labelsContainer = document.getElementById('labels-container');

// Celestial Body Class
class Planet {
    constructor(name, radius, distance, speed, color, isSun = false) {
        this.name = name;
        this.distance = distance;
        this.speed = speed;
        this.angle = Math.random() * Math.PI * 2;
        
        // Geometry
        const geometry = new THREE.SphereGeometry(radius, 32, 32);
        
        // Material
        let material;
        if (isSun) {
            // Make the sun look 3-dimensional and glowing
            material = new THREE.MeshStandardMaterial({ 
                color: 0xffffff,
                emissive: color,
                emissiveIntensity: 0.7,
                roughness: 0.3,
                metalness: 0.1
            });
        } else {
            material = new THREE.MeshStandardMaterial({ 
                color: color, 
                roughness: 0.7, 
                metalness: 0.1 
            });
        }
        
        this.mesh = new THREE.Mesh(geometry, material);
        scene.add(this.mesh);
        
        if (isSun) {
            // Add an outer corona/glow for extra visual effect
            const glowGeo = new THREE.SphereGeometry(radius * 1.25, 32, 32);
            const glowMat = new THREE.MeshBasicMaterial({
                color: 0xffaa00,
                transparent: true,
                opacity: 0.3,
                blending: THREE.AdditiveBlending,
                side: THREE.BackSide
            });
            const glowMesh = new THREE.Mesh(glowGeo, glowMat);
            this.mesh.add(glowMesh);
            
            // Add a second softer, larger glow
            const glowGeo2 = new THREE.SphereGeometry(radius * 1.5, 32, 32);
            const glowMat2 = new THREE.MeshBasicMaterial({
                color: 0xff5500,
                transparent: true,
                opacity: 0.15,
                blending: THREE.AdditiveBlending,
                side: THREE.BackSide
            });
            const glowMesh2 = new THREE.Mesh(glowGeo2, glowMat2);
            this.mesh.add(glowMesh2);
            
            // Add a faint directional light just to give the sun itself some 3D shading
            const sunSelfLight = new THREE.DirectionalLight(0xffffff, 0.8);
            sunSelfLight.position.set(1, 1, 1);
            scene.add(sunSelfLight);
        }
        
        // Orbit Path (Ring)
        if (distance > 0) {
            const orbitGeometry = new THREE.RingGeometry(distance - 0.5, distance + 0.5, 64);
            const orbitMaterial = new THREE.MeshBasicMaterial({ 
                color: 0xffffff, 
                side: THREE.DoubleSide, 
                transparent: true, 
                opacity: 0.15 
            });
            const orbit = new THREE.Mesh(orbitGeometry, orbitMaterial);
            orbit.rotation.x = Math.PI / 2; // Lay flat
            scene.add(orbit);
        }
        
        // HTML Label Element
        this.labelElem = document.createElement('div');
        this.labelElem.className = 'planet-label';
        this.labelElem.textContent = name;
        labelsContainer.appendChild(this.labelElem);
    }

    update() {
        // Move planet
        this.angle += this.speed;
        this.mesh.position.x = Math.cos(this.angle) * this.distance;
        this.mesh.position.z = Math.sin(this.angle) * this.distance;
        
        // Rotate planet on its axis
        this.mesh.rotation.y += 0.01;
    }

    updateLabel(camera, width, height) {
        // Project 3D position to 2D screen coordinates
        const vector = this.mesh.position.clone();
        vector.project(camera);
        
        // Convert to CSS coordinates
        const x = (vector.x * .5 + .5) * width;
        const y = (vector.y * -.5 + .5) * height;
        
        // Hide label if planet is behind the camera
        if (vector.z > 1) {
            this.labelElem.style.display = 'none';
        } else {
            this.labelElem.style.display = 'block';
            this.labelElem.style.left = `${x}px`;
            this.labelElem.style.top = `${y - 15}px`; // Offset slightly above
        }
    }
}

// Create celestial bodies (name, radius, distance, speed, color, isSun)
const bodies = [
    new Planet('태양', 45, 0, 0, 0xffcc00, true),
    new Planet('수성', 4, 80, 0.015, 0xa8a8a8),
    new Planet('금성', 9, 120, 0.012, 0xe0c090),
    new Planet('지구', 10, 170, 0.010, 0x4b90ff),
    new Planet('화성', 6, 220, 0.008, 0xff5733),
    new Planet('목성', 24, 320, 0.004, 0xc88b3a),
    new Planet('토성', 20, 420, 0.003, 0xe3d599),
    new Planet('천왕성', 14, 510, 0.002, 0x82b3d1),
    new Planet('해왕성', 14, 600, 0.0015, 0x3e66f9)
];

// Create Saturn's Ring separately for visual flair
const saturn = bodies[6].mesh;
const saturnRingGeo = new THREE.RingGeometry(25, 40, 64);
const saturnRingMat = new THREE.MeshStandardMaterial({
    color: 0xe3d599,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
    roughness: 0.6
});
const saturnRing = new THREE.Mesh(saturnRingGeo, saturnRingMat);
saturnRing.rotation.x = Math.PI / 2 + 0.3; // Tilted ring
saturn.add(saturnRing); // Attach to Saturn so it moves with it

// Generate Starfield Background
const starsGeometry = new THREE.BufferGeometry();
const starsCount = 2000;
const positions = new Float32Array(starsCount * 3);
const colors = new Float32Array(starsCount * 3);

for(let i = 0; i < starsCount * 3; i+=3) {
    // Generate spherical coordinates for stars
    const r = 800 + Math.random() * 700;
    const theta = 2 * Math.PI * Math.random();
    const phi = Math.acos(2 * Math.random() - 1);
    
    positions[i] = r * Math.sin(phi) * Math.cos(theta);
    positions[i+1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i+2] = r * Math.cos(phi);

    // Give stars slightly different whitish colors
    const shade = 0.5 + Math.random() * 0.5;
    colors[i] = shade;
    colors[i+1] = shade;
    colors[i+2] = shade;
}

starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
starsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

const starsMaterial = new THREE.PointsMaterial({
    size: 2,
    vertexColors: true,
    transparent: true,
    opacity: 0.8
});
const starField = new THREE.Points(starsGeometry, starsMaterial);
scene.add(starField);

// Handle Window Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation Loop
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    // Rotate starfield slowly
    starField.rotation.y -= 0.0002;
    
    controls.update(); // required if controls.enableDamping is true
    
    const width = window.innerWidth;
    const height = window.innerHeight;

    for (let body of bodies) {
        body.update();
        body.updateLabel(camera, width, height);
    }

    renderer.render(scene, camera);
}

// Start animation
animate();
