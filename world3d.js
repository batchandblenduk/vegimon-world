import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Water } from 'three/examples/jsm/objects/Water.js';

export class VegimonWorld3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9fd6ec');
    this.scene.fog = new THREE.FogExp2('#bfe6f5', 0.025);

    const w = container.clientWidth || window.innerWidth || 800;
    const h = container.clientHeight || window.innerHeight || 480;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    this.camera.position.set(30, 12, 46);
    this.camera.lookAt(30, 0, 32);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight('#fff8e7', '#3b6e4c', 0.9));
    const sun = new THREE.DirectionalLight('#fff1d0', 1.6);
    sun.position.set(18, 30, 14);
    sun.castShadow = true;
    this.scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: '#5f9e44', roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.loader = new GLTFLoader();
    this.texLoader = new THREE.TextureLoader();
    this.water = null;

    window.addEventListener('resize', () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    });
  }

  async addWater(width, depth, x, z, normalMapUrl) {
    const geo = new THREE.PlaneGeometry(width, depth);
    const normals = await this.texLoader.loadAsync(normalMapUrl).catch(() => null);
    if (normals) {
      normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
      this.water = new Water(geo, {
        textureWidth: 512,
        textureHeight: 512,
        waterNormals: normals,
        sunDirection: new THREE.Vector3(0.5, 0.8, 0.4).normalize(),
        sunColor: 0xfff3d1,
        waterColor: 0x0e6ba8,
        distortionScale: 2.2
      });
      this.water.rotation.x = -Math.PI / 2;
      this.water.position.set(x, 0.05, z);
      this.scene.add(this.water);
    } else {
      const fallbackWater = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#1b9ad6', roughness: 0.2, metalness: 0.15 }));
      fallbackWater.rotation.x = -Math.PI / 2;
      fallbackWater.position.set(x, 0.04, z);
      this.scene.add(fallbackWater);
    }
  }

  async loadProp(url, x, y, z, scale = 1) {
    try {
      const gltf = await this.loader.loadAsync(url);
      const model = gltf.scene;
      model.position.set(x, y, z);
      model.scale.setScalar(scale);
      model.traverse((obj) => {
        if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
      });
      this.scene.add(model);
      return model;
    } catch {
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.4, 1.4),
        new THREE.MeshStandardMaterial({ color: '#6b8f71', roughness: 0.8 })
      );
      fallback.position.set(x, y + 0.7, z);
      fallback.castShadow = true;
      this.scene.add(fallback);
      return fallback;
    }
  }

  render(dt = 0.016) {
    if (this.water) this.water.material.uniforms['time'].value += dt * 0.6;
    this.renderer.render(this.scene, this.camera);
  }
}
