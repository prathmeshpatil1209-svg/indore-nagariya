import * as THREE from 'three';
import {
  createAsphaltTexture,
  createGroundTileTexture,
  createGrassTexture,
  createRajwadaFacadeTexture,
  createGlassTowerTexture,
  createBuildingFacadeTexture,
  createSignTexture,
  createWaterfallTexture,
  createKachraTruckBanner
} from './textures.js';

export class IndoreWorld {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.nightLights = [];
    this.lampBulbs = [];
    this.flags = [];
    this.waterfallTex = null;
    this.kachraTruck = null;
    this.kachraAngle = 0;
    this.kachraBeacon = null;
    this.iBus = null;
    this.iBusDir = 1;
    this.fountainRings = [];
    this.timeOfDay = 'sunset';

    // Lighting handles
    this.sunLight = null;
    this.hemiLight = null;
    this.ambientLight = null;
    this.skyMat = null;

    this.buildSkyAndLights();
    this.buildGroundAndRoads();
    this.buildRajwada();
    this.buildChappanDukan();
    this.buildSarafaBazaar();
    this.buildVijayNagar();
    this.buildKhajranaMandir();
    this.buildPatalpaniFalls();
    this.buildCityBuildings();
    this.buildTreesAndLamps();
    this.buildKachraGaadi();
    this.buildBRTSBus();
    this.applyTimeOfDay('sunset');
  }

  addCollider(x, z, w, d) {
    this.colliders.push({ x, z, halfW: w / 2, halfD: d / 2 });
  }

  buildSkyAndLights() {
    // Gradient sky dome shader
    const skyGeo = new THREE.SphereGeometry(280, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: { value: new THREE.Color(0x1e3a5f) },
        horizonColor: { value: new THREE.Color(0xfbbf24) },
        bottomColor: { value: new THREE.Color(0xfde68a) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(h, 0.55))
            : mix(horizonColor, bottomColor, clamp(-h * 4.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const sky = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(sky);

    this.hemiLight = new THREE.HemisphereLight(0xfff4d6, 0x6b5344, 0.78);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xfff0d4, 0.32);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffcf87, 1.65);
    this.sunLight.position.set(70, 95, -45);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 280;
    const d = 125;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  applyTimeOfDay(tod) {
    this.timeOfDay = tod;
    const nightMode = tod === 'night';
    if (tod === 'morning') {
      this.skyMat.uniforms.topColor.value.setHex(0x2563eb);
      this.skyMat.uniforms.horizonColor.value.setHex(0xdbeafe);
      this.skyMat.uniforms.bottomColor.value.setHex(0xfef3c7);
      this.scene.fog = new THREE.FogExp2(0xdbeafe, 0.0035);
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 1.85;
      this.sunLight.position.set(60, 110, 40);
      this.hemiLight.intensity = 0.9;
      this.ambientLight.intensity = 0.38;
    } else if (tod === 'sunset') {
      this.skyMat.uniforms.topColor.value.setHex(0x1e3a5f);
      this.skyMat.uniforms.horizonColor.value.setHex(0xf59e0b);
      this.skyMat.uniforms.bottomColor.value.setHex(0xfde68a);
      this.scene.fog = new THREE.FogExp2(0xeab37e, 0.0038);
      this.sunLight.color.setHex(0xffc978);
      this.sunLight.intensity = 1.75;
      this.sunLight.position.set(-80, 58, -55);
      this.hemiLight.intensity = 0.72;
      this.ambientLight.intensity = 0.3;
    } else {
      // Sarafa Night!
      this.skyMat.uniforms.topColor.value.setHex(0x090f24);
      this.skyMat.uniforms.horizonColor.value.setHex(0x1e2945);
      this.skyMat.uniforms.bottomColor.value.setHex(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x111a33, 0.0052);
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.55;
      this.sunLight.position.set(-40, 80, 50);
      this.hemiLight.intensity = 0.32;
      this.ambientLight.intensity = 0.24;
    }

    this.nightLights.forEach(l => {
      l.visible = nightMode;
    });
    this.lampBulbs.forEach(b => {
      b.material.emissiveIntensity = nightMode ? 2.4 : 0.2;
    });
  }

  buildGroundAndRoads() {
    // Large tiled sandstone city base
    const groundTex = createGroundTileTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Outer green Malwa meadow ring
    const grassTex = createGrassTexture();
    const grassPatch = new THREE.Mesh(
      new THREE.RingGeometry(132, 240, 48),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1.0 })
    );
    grassPatch.rotation.x = -Math.PI / 2;
    grassPatch.position.y = -0.02;
    this.scene.add(grassPatch);

    // City Road Network (asphalt with lane dashes!)
    const roadTexV = createAsphaltTexture(1, 10);
    const roadTexH = createAsphaltTexture(1, 10);
    roadTexH.rotation = Math.PI / 2;
    roadTexH.center.set(0.5, 0.5);

    const makeRoad = (x, z, w, d, isHorizontal) => {
      const tex = isHorizontal ? roadTexH : roadTexV;
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.04, z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };

    // Main cross boulevards
    makeRoad(0, -26, 200, 12, true); // MG Road North (Rajwada front)
    makeRoad(0, 86, 200, 12, true);  // Patalpani Ring Link
    makeRoad(94, 0, 14, 210, false); // BRTS East Boulevard
    makeRoad(-94, 0, 12, 210, false); // West Sarafa Ring
    makeRoad(0, 32, 12, 110, false);  // Rajwada South connector

    // BRTS dedicated red-tinted lane strip along East boulevard
    const brtsLane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 190),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 })
    );
    brtsLane.rotation.x = -Math.PI / 2;
    brtsLane.position.set(97.5, 0.06, 0);
    brtsLane.receiveShadow = true;
    this.scene.add(brtsLane);

    // Chappan Dukan pedestrian red-brick promenade
    const chappanFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 30),
      new THREE.MeshStandardMaterial({ color: 0xa16247, roughness: 0.88 })
    );
    chappanFloor.rotation.x = -Math.PI / 2;
    chappanFloor.position.set(74, 0.05, -56);
    chappanFloor.receiveShadow = true;
    this.scene.add(chappanFloor);

    // Sarafa Bazaar warm cobble strip
    const sarafaFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 32),
      new THREE.MeshStandardMaterial({ color: 0x785a46, roughness: 0.86 })
    );
    sarafaFloor.rotation.x = -Math.PI / 2;
    sarafaFloor.position.set(-74, 0.05, 48);
    sarafaFloor.receiveShadow = true;
    this.scene.add(sarafaFloor);
  }

  buildRajwada() {
    const group = new THREE.Group();
    const facadeTex = createRajwadaFacadeTexture();
    const wallMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.78 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc9935c, roughness: 0.75 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a2915, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 });

    // Raised Heritage Plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 20), stoneMat);
    plinth.position.set(0, 0.6, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Main 5-story lower sandstone body
    const body = new THREE.Mesh(new THREE.BoxGeometry(32, 16, 14), wallMat);
    body.position.set(0, 9.2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Grand Central Archway projection facing MG Road (-Z)
    const gateTower = new THREE.Mesh(new THREE.BoxGeometry(10, 22, 15.5), wallMat);
    gateTower.position.set(0, 12.2, 0);
    gateTower.castShadow = true;
    group.add(gateTower);

    // Top 2 recessed Maratha wooden-stone stories
    const topTier = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 11), darkWoodMat);
    topTier.position.set(0, 25.5, 0);
    topTier.castShadow = true;
    group.add(topTier);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(13.5, 1.0, 12.5), stoneMat);
    roofCap.position.set(0, 28.8, 0);
    group.add(roofCap);

    // Iconic front dark recessed gate arch
    const archMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 7.2, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x1e110a, roughness: 0.9 })
    );
    archMesh.position.set(0, 4.8, -7.7);
    group.add(archMesh);

    // Chhatri domes on corners
    const domePositions = [
      [-14.5, 17.5, -5.5], [14.5, 17.5, -5.5],
      [-14.5, 17.5, 5.5], [14.5, 17.5, 5.5],
      [-4.8, 29.5, -4.5], [4.8, 29.5, -4.5]
    ];
    domePositions.forEach(([dx, dy, dz]) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 2.2, 8), stoneMat);
      base.position.set(dx, dy + 1, dz);
      group.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), stoneMat);
      dome.position.set(dx, dy + 2.1, dz);
      group.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.2, 6), goldMat);
      finial.position.set(dx, dy + 3.9, dz);
      group.add(finial);
    });

    // Saffron Heritage Flag atop Rajwada
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6, 8), goldMat);
    pole.position.set(0, 32.3, 0);
    group.add(pole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 2.1, 8, 1),
      new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide, roughness: 0.6 })
    );
    flag.position.set(1.9, 34.1, 0);
    group.add(flag);
    this.flags.push(flag);

    // Heritage Signboard facing player spawn (-Z)
    const signTex = createSignTexture('RAJWADA PALACE', 'Heart of Indore • Est. 1747', '#451a03', '#fde68a', '#f59e0b');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 2.8),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x3b1f09, emissiveIntensity: 0.35 })
    );
    sign.position.set(0, 10.6, -7.88);
    sign.rotation.y = Math.PI;
    group.add(sign);

    // Courtyard garden & animated fountain in front (-Z)
    const gardenLawn = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.5, 0.18, 24),
      new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.95 })
    );
    gardenLawn.position.set(0, 0.09, -15.5);
    gardenLawn.receiveShadow = true;
    group.add(gardenLawn);

    const fountainBasin = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.5, 0.7, 16),
      stoneMat
    );
    fountainBasin.position.set(0, 0.35, -15.5);
    group.add(fountainBasin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 2.7, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.88 })
    );
    water.position.set(0, 0.68, -15.5);
    group.add(water);

    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 2.2, 10), stoneMat);
    spout.position.set(0, 1.5, -15.5);
    group.add(spout);

    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.6 + i * 0.6, 0.06, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.78, -15.5);
      group.add(ring);
      this.fountainRings.push(ring);
    }

    // Warm night floodlights on Rajwada
    const rwLight = new THREE.PointLight(0xffb74d, 38, 45);
    rwLight.position.set(0, 10, -13);
    group.add(rwLight);
    this.nightLights.push(rwLight);

    this.scene.add(group);
    this.addCollider(0, 0, 34, 17);
    this.addCollider(0, -15.5, 6.2, 6.2); // fountain
  }

  buildFoodStall(x, z, rotY, title, subtitle, awningColor, bgHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5e6d3, roughness: 0.78 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.2, 5.2), wallMat);
    base.position.y = 2.1;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Colored top parapet & corner trim so rear/side views feel crafted
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(7.1, 0.55, 5.5),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.55 })
    );
    parapet.position.set(0, 4.35, 0);
    g.add(parapet);

    const dado = new THREE.Mesh(
      new THREE.BoxGeometry(6.92, 1.05, 5.32),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(bgHex), roughness: 0.75 })
    );
    dado.position.set(0, 0.55, 0);
    g.add(dado);

    // Back wall small arched shutter / menu panel
    const backSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.2),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(title, '', bgHex, '#fef08a', '#f59e0b'),
        roughness: 0.65
      })
    );
    backSign.position.set(0, 2.75, -2.63);
    backSign.rotation.y = Math.PI;
    g.add(backSign);

    // Counter ledge
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(6.9, 1.15, 0.9),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.5 })
    );
    counter.position.set(0, 0.65, 2.75);
    g.add(counter);

    // Striped canopy awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.35, 2.2),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.65 })
    );
    awning.position.set(0, 3.1, 3.1);
    awning.rotation.x = 0.25;
    awning.castShadow = true;
    g.add(awning);

    // Vibrant signboard
    const signTex = createSignTexture(title, subtitle, bgHex, '#fef08a', '#f59e0b');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 1.6),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x331c08, emissiveIntensity: 0.45 })
    );
    sign.position.set(0, 4.2, 2.66);
    g.add(sign);

    this.scene.add(g);
    this.addCollider(x, z, 6.8, 5.8);
  }

  buildChappanDukan() {
    // Iconic Entrance Arch
    const archGroup = new THREE.Group();
    archGroup.position.set(53, 0, -56);
    archGroup.rotation.y = Math.PI / 2;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });
    [-6.5, 6.5].forEach(px => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 1.1), pillarMat);
      p.position.set(px, 3.75, 0);
      p.castShadow = true;
      archGroup.add(p);
    });
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 2.8, 0.9),
      new THREE.MeshStandardMaterial({ map: createSignTexture('CHAPPAN DUKAN', 'Indore Ka Taste Capital • 56 Shops', '#dc2626', '#fef08a', '#fbbf24') })
    );
    header.position.set(0, 7.6, 0);
    archGroup.add(header);
    this.scene.add(archGroup);

    // North row of legendary shops
    this.buildFoodStall(64, -67, 0, 'JOHNY HOT DOG', 'Legendary Benjo & Veg Hot Dog', 0xdc2626, '#991b1b');
    this.buildFoodStall(74, -67, 0, 'YOUNG TARANG', 'Poha • Jalebi • Kachori', 0xf59e0b, '#78350f');
    this.buildFoodStall(84, -67, 0, 'JAIN POHA', 'Double Sev Special', 0x16a34a, '#14532d');

    // South row
    this.buildFoodStall(64, -45, Math.PI, 'APNA SWEETS', 'Sweets • Chaat • Shikanji', 0xea580c, '#7c2d12');
    this.buildFoodStall(74, -45, Math.PI, 'MOMOS HUB', 'Chilli Cheese • Tandoori', 0x0284c7, '#0c4a6e');
    this.buildFoodStall(84, -45, Math.PI, 'CHAI SUTTA', 'Kulhad Chai & Vibes', 0x9333ea, '#4c1d95');

    // Colorful outdoor umbrella tables in the promenade
    [62, 74, 86].forEach(tx => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      pole.position.set(tx, 1.25, -56);
      this.scene.add(pole);
      const umb = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 0.9, 8),
        new THREE.MeshStandardMaterial({ color: tx === 74 ? 0xef4444 : 0xf59e0b, roughness: 0.7 })
      );
      umb.position.set(tx, 2.7, -56);
      umb.castShadow = true;
      this.scene.add(umb);
    });

    // Night fairy light glow
    const cLight = new THREE.PointLight(0xffd27f, 45, 42);
    cLight.position.set(74, 7.5, -56);
    this.scene.add(cLight);
    this.nightLights.push(cLight);

    // Hanging bulb strings
    for (let i = 0; i < 6; i++) {
      const bx = 61 + i * 5.2;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xf59e0b, emissiveIntensity: 0.4 })
      );
      bulb.position.set(bx, 6.2, -56);
      this.scene.add(bulb);
      this.lampBulbs.push(bulb);
    }
  }

  buildSarafaBazaar() {
    // Festive Archway
    const arch = new THREE.Group();
    arch.position.set(-54, 0, 48);
    arch.rotation.y = -Math.PI / 2;
    const mat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 });
    [-6.5, 6.5].forEach(px => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 1.1), mat);
      p.position.set(px, 3.75, 0);
      arch.add(p);
    });
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 2.8, 0.9),
      new THREE.MeshStandardMaterial({ map: createSignTexture('SARAFA BAZAAR', 'Midnight Street Food & Jewelry', '#7c2d12', '#fde047', '#fb923c') })
    );
    sign.position.set(0, 7.6, 0);
    arch.add(sign);
    this.scene.add(arch);

    // Night food & jewelry lane shops
    this.buildFoodStall(-64, 36, 0, 'JOSHI DAHI BADA', 'Flying Dahi Bada Legend', 0xf97316, '#9a3412');
    this.buildFoodStall(-74, 36, 0, 'GARADU EXPRESS', 'Hot Spicy Winter Garadu', 0xef4444, '#7f1d1d');
    this.buildFoodStall(-84, 36, 0, 'BHUTTE KA KEES', 'Desi Ghee Indori Classic', 0xeab308, '#713f12');

    this.buildFoodStall(-64, 60, Math.PI, 'SHIKANJI POINT', 'Chilled Rabdi Shikanji', 0x06b6d4, '#155e75');
    this.buildFoodStall(-74, 60, Math.PI, 'MALPUA RABDI', 'Sweet Midnight Indulgence', 0xd946ef, '#701a75');
    this.buildFoodStall(-84, 60, Math.PI, 'SONI JEWELLERS', 'Bada Sarafa Gold & Silver', 0xf59e0b, '#451a03');

    const sLight = new THREE.PointLight(0xff9a3c, 55, 45);
    sLight.position.set(-74, 8, 48);
    this.scene.add(sLight);
    this.nightLights.push(sLight);

    // Festoon garlands along Sarafa lane
    for (let i = 0; i < 6; i++) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xf97316, emissiveIntensity: 0.45 })
      );
      bulb.position.set(-60 - i * 5.2, 6.2, 48);
      this.scene.add(bulb);
      this.lampBulbs.push(bulb);
    }
  }

  buildVijayNagar() {
    const glassTex = createGlassTowerTexture();
    const mall = new THREE.Mesh(
      new THREE.BoxGeometry(28, 30, 22),
      new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.65 })
    );
    mall.position.set(72, 15, 68);
    mall.castShadow = true;
    mall.receiveShadow = true;
    this.scene.add(mall);

    // Sleek rooftop crown
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(29.5, 2.2, 23.5),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
    );
    crown.position.set(72, 30.8, 68);
    this.scene.add(crown);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 4.5),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('C21 MALL', 'Vijay Nagar • Indore', '#0c4a6e', '#7dd3fc', '#38bdf8'),
        emissive: 0x0284c7,
        emissiveIntensity: 0.55
      })
    );
    sign.position.set(72, 24, 56.8);
    sign.rotation.y = Math.PI;
    this.scene.add(sign);

    const vLight = new THREE.PointLight(0x38bdf8, 48, 48);
    vLight.position.set(72, 12, 50);
    this.scene.add(vLight);
    this.nightLights.push(vLight);

    this.addCollider(72, 68, 28, 22);
  }

  buildKhajranaMandir() {
    const g = new THREE.Group();
    g.position.set(-74, 0, -66);

    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.7 });
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.75 });

    // Raised marble steps plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(24, 1.4, 24), creamMat);
    plinth.position.y = 0.7;
    plinth.receiveShadow = true;
    g.add(plinth);

    // Main sanctum hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 16), creamMat);
    hall.position.y = 5.4;
    hall.castShadow = true;
    g.add(hall);

    // Stepped Shikhar Tower
    const tiers = [
      [11, 4, 11, 11.4],
      [8.2, 4, 8.2, 15.2],
      [5.4, 3.8, 5.4, 18.8]
    ];
    tiers.forEach(([w, h, d, y]) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), saffronMat);
      t.position.y = y;
      t.castShadow = true;
      g.add(t);
    });

    const dome = new THREE.Mesh(new THREE.ConeGeometry(3.8, 6.2, 8), saffronMat);
    dome.position.y = 23.4;
    g.add(dome);

    const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), goldMat);
    kalash.position.y = 26.8;
    g.add(kalash);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.8),
      new THREE.MeshStandardMaterial({ map: createSignTexture('KHAJRANA MANDIR', 'Jai Shri Ganesh', '#9a3412', '#fde047', '#fbbf24') })
    );
    sign.position.set(0, 8.8, 8.15);
    g.add(sign);

    const kLight = new THREE.PointLight(0xffb74d, 45, 36);
    kLight.position.set(0, 14, 10);
    g.add(kLight);
    this.nightLights.push(kLight);

    this.scene.add(g);
    this.addCollider(-74, -66, 22, 22);
  }

  buildPatalpaniFalls() {
    const g = new THREE.Group();
    g.position.set(0, 0, 118);

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
    const leftCliff = new THREE.Mesh(new THREE.BoxGeometry(24, 24, 14), rockMat);
    leftCliff.position.set(-14, 12, 6);
    leftCliff.castShadow = true;
    g.add(leftCliff);

    const rightCliff = new THREE.Mesh(new THREE.BoxGeometry(24, 22, 14), rockMat);
    rightCliff.position.set(14, 11, 6);
    rightCliff.castShadow = true;
    g.add(rightCliff);

    // Center recessed ridge
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 23, 8), rockMat);
    backWall.position.set(0, 11.5, 9);
    g.add(backWall);

    // Animated waterfall curtain
    this.waterfallTex = createWaterfallTexture();
    const fall = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 22),
      new THREE.MeshBasicMaterial({ map: this.waterfallTex, transparent: true, opacity: 0.92 })
    );
    fall.position.set(0, 11, 4.7);
    g.add(fall);

    // Misty pool at base
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 11, 0.25, 24),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.35 })
    );
    pool.position.set(0, 0.13, -1);
    g.add(pool);

    // Wooden viewing deck railing
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.5, 5),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    deck.position.set(0, 0.25, -13);
    g.add(deck);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.5),
      new THREE.MeshStandardMaterial({ map: createSignTexture('PATALPANI FALLS', 'Scenic Indore Viewpoint', '#065f46', '#a7f3d0', '#10b981') })
    );
    sign.position.set(-10, 4.2, -13);
    sign.rotation.y = Math.PI;
    g.add(sign);

    this.scene.add(g);
    this.addCollider(0, 124, 52, 16);
  }

  buildCityBuildings() {
    const palettes = [
      ['#f5e6d3', '#d97706'],
      ['#e2e8f0', '#334155'],
      ['#fde68a', '#b45309'],
      ['#fed7aa', '#9a3412'],
      ['#cbd5e1', '#0284c7']
    ];

    const blocks = [
      [-34, 6, 16, 16, 12], [-34, -56, 18, 13, 14],
      [34, 8, 16, 15, 12], [34, -58, 14, 12, 14],
      [42, 46, 18, 18, 16], [28, 62, 14, 13, 14],
      [-36, 54, 14, 12, 16], [-115, -20, 16, 18, 22],
      [-115, 22, 16, 14, 24], [116, -24, 16, 22, 20],
      [116, 28, 18, 26, 22], [36, -92, 18, 16, 16],
      [-36, -92, 20, 14, 16]
    ];

    blocks.forEach(([x, z, w, h, d], idx) => {
      const [base, accent] = palettes[idx % palettes.length];
      const tex = createBuildingFacadeTexture(base, accent, Math.max(2, Math.round(h / 4)), 4);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 })
      );
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.addCollider(x, z, w, d);
    });
  }

  buildTreesAndLamps() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 })
    ];

    const treeCoords = [
      [-18, -14], [18, -14], [-22, -38], [22, -38], [46, -20],
      [48, -68], [88, -36], [56, 18], [56, 48], [24, 34],
      [-24, 34], [-48, -14], [-48, -50], [-88, -46], [-88, 12],
      [-48, 74], [48, 96], [-48, 96], [24, 98], [-24, 98],
      [-105, -60], [108, -60], [-108, 75], [108, 75]
    ];

    treeCoords.forEach(([x, z], i) => {
      const tg = new THREE.Group();
      tg.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 3.6, 7), trunkMat);
      trunk.position.y = 1.8;
      trunk.castShadow = true;
      tg.add(trunk);

      const foliage = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.4 + (i % 2) * 0.4, 1),
        leafMats[i % leafMats.length]
      );
      foliage.position.y = 4.6;
      foliage.scale.set(1, 0.82, 1);
      foliage.castShadow = true;
      tg.add(foliage);
      this.scene.add(tg);
    });

    // Street lamps along MG Road & BRTS
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const lampSpots = [
      [-60, -18], [-30, -18], [30, -18], [60, -18],
      [-60, 78], [-30, 78], [30, 78], [60, 78],
      [85, -10], [85, 25], [85, 50], [-85, -10], [-85, 20]
    ];
    lampSpots.forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 6), poleMat);
      pole.position.set(x, 3.1, z);
      this.scene.add(pole);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xf59e0b, emissiveIntensity: 0.2 })
      );
      bulb.position.set(x, 6.3, z);
      this.scene.add(bulb);
      this.lampBulbs.push(bulb);
    });
  }

  buildKachraGaadi() {
    const g = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

    // Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 2.2), whiteMat);
    cab.position.set(0, 1.5, 2.0);
    cab.castShadow = true;
    g.add(cab);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.9, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 })
    );
    windshield.position.set(0, 1.9, 3.08);
    g.add(windshield);

    // Split wet/dry cargo bin
    const bin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 4.2), greenMat);
    bin.position.set(0, 1.55, -1.2);
    bin.castShadow = true;
    g.add(bin);

    // Banner sides
    const bannerTex = createKachraTruckBanner();
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex });
    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.25), bannerMat);
    sideL.position.set(-1.42, 1.7, -1.2);
    sideL.rotation.y = -Math.PI / 2;
    g.add(sideL);
    const sideR = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.25), bannerMat);
    sideR.position.set(1.42, 1.7, -1.2);
    sideR.rotation.y = Math.PI / 2;
    g.add(sideR);

    // Flashing Amber Swachh Beacon
    this.kachraBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.0 })
    );
    this.kachraBeacon.position.set(0, 2.9, 2.0);
    g.add(this.kachraBeacon);

    // Wheels
    [[-1.35, 2.0], [1.35, 2.0], [-1.35, -1.8], [1.35, -1.8]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.55, wz);
      g.add(w);
    });

    this.kachraTruck = g;
    this.scene.add(g);
  }

  buildBRTSBus() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 3.1, 10.5),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 })
    );
    body.position.y = 1.85;
    body.castShadow = true;
    g.add(body);

    const glassStrip = new THREE.Mesh(
      new THREE.BoxGeometry(3.28, 1.1, 8.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
    );
    glassStrip.position.y = 2.2;
    g.add(glassStrip);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 0.9),
      new THREE.MeshStandardMaterial({ map: createSignTexture('INDORE iBus • BRTS', '', '#0f172a', '#fed7aa', '#ea580c') })
    );
    sign.position.set(-1.62, 1.1, 0);
    sign.rotation.y = -Math.PI / 2;
    g.add(sign);

    g.position.set(97.5, 0, -20);
    this.iBus = g;
    this.scene.add(g);
  }

  update(dt, elapsed) {
    // Animate waterfall flow
    if (this.waterfallTex) {
      this.waterfallTex.offset.y -= dt * 0.85;
    }

    // Animate Rajwada flag wave
    this.flags.forEach(flag => {
      const pos = flag.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, Math.sin(elapsed * 4.5 + x * 1.4) * 0.22 * ((x + 1.9) / 3.8));
      }
      pos.needsUpdate = true;
    });

    // Fountain ripples
    this.fountainRings.forEach((ring, i) => {
      const s = 0.6 + ((elapsed * 0.9 + i * 0.33) % 1) * 1.8;
      ring.scale.set(s, s, 1);
      ring.material.opacity = Math.max(0, 0.7 - ((elapsed * 0.9 + i * 0.33) % 1) * 0.7);
    });

    // Kachra Gaadi driving smoothly around the rectangular ring road!
    if (this.kachraTruck) {
      this.kachraAngle = (this.kachraAngle + dt * 0.14) % 4;
      const t = this.kachraAngle;
      let kx = 0, kz = -26, krot = Math.PI / 2;
      if (t < 1) {
        kx = -94 + t * 188;
        kz = -26;
        krot = Math.PI / 2;
      } else if (t < 2) {
        kx = 92;
        kz = -26 + (t - 1) * 112;
        krot = 0;
      } else if (t < 3) {
        kx = 92 - (t - 2) * 186;
        kz = 86;
        krot = -Math.PI / 2;
      } else {
        kx = -94;
        kz = 86 - (t - 3) * 112;
        krot = Math.PI;
      }
      this.kachraTruck.position.set(kx, 0, kz);
      this.kachraTruck.rotation.y = krot;
      if (this.kachraBeacon) {
        this.kachraBeacon.material.emissiveIntensity = 1.0 + Math.abs(Math.sin(elapsed * 9)) * 2.5;
      }
    }

    // BRTS iBus gliding along dedicated East boulevard
    if (this.iBus) {
      this.iBus.position.z += dt * 15 * this.iBusDir;
      if (this.iBus.position.z > 80) {
        this.iBusDir = -1;
        this.iBus.rotation.y = Math.PI;
      } else if (this.iBus.position.z < -80) {
        this.iBusDir = 1;
        this.iBus.rotation.y = 0;
      }
    }
  }
}
