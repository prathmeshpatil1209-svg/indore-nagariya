import * as THREE from 'three';

export function createCharacterMesh(cfg) {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor || 0xcf9463, roughness: 0.6 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirtColor || 0xf59e0b, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pantsColor || 0x1e3a5f, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor || 0x1c1412, roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor || 0x111827, roughness: 0.4 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.4), shirtMat);
  torso.position.y = 1.28;
  torso.castShadow = true;
  group.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), skinMat);
  head.position.y = 2.02;
  head.castShadow = true;
  group.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 2.06, -0.02);
  group.add(hair);

  // Eyes
  [-0.09, 0.09].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), hairMat);
    eye.position.set(ex, 2.02, 0.26);
    group.add(eye);
  });

  // Character signature accessory
  if (cfg.accessory === 'shades') {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.12), accentMat);
    shades.position.set(0, 2.02, 0.25);
    group.add(shades);
  } else if (cfg.accessory === 'cap') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.15, 12), shirtMat);
    cap.position.set(0, 2.22, 0);
    group.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.28), accentMat);
    visor.position.set(0, 2.18, 0.28);
    group.add(visor);
  } else if (cfg.accessory === 'mustache') {
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), hairMat);
    stache.position.set(0, 1.92, 0.27);
    group.add(stache);
  } else if (cfg.accessory === 'scarf') {
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.44), accentMat);
    scarf.position.set(0, 1.66, 0);
    group.add(scarf);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.08), accentMat);
    tail.position.set(0.22, 1.38, -0.22);
    tail.rotation.x = 0.22;
    group.add(tail);
  }

  // Articulated Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.46, 1.62, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), shirtMat);
  leftArm.position.y = -0.32;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), skinMat);
  lHand.position.y = -0.68;
  leftArmPivot.add(lHand);
  group.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.46, 1.62, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), shirtMat);
  rightArm.position.y = -0.32;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), skinMat);
  rHand.position.y = -0.68;
  rightArmPivot.add(rHand);
  group.add(rightArmPivot);

  // Articulated Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, 0.88, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.26), pantsMat);
  lLeg.position.y = -0.39;
  lLeg.castShadow = true;
  leftLegPivot.add(lLeg);
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.36), shoeMat);
  lShoe.position.set(0, -0.82, 0.05);
  leftLegPivot.add(lShoe);
  group.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, 0.88, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.26), pantsMat);
  rLeg.position.y = -0.39;
  rLeg.castShadow = true;
  rightLegPivot.add(rLeg);
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.36), shoeMat);
  rShoe.position.set(0, -0.82, 0.05);
  rightLegPivot.add(rShoe);
  group.add(rightLegPivot);

  // Optional glowing Pohā parcel in hand when delivering
  const pohaBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.24, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4 })
  );
  pohaBox.position.set(0, 1.35, 0.55);
  pohaBox.visible = false;
  group.add(pohaBox);

  group.userData = {
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    pohaBox
  };

  return group;
}

export function animateCharacter(mesh, elapsed, moving, riding, speedRatio = 1) {
  const { leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot } = mesh.userData;
  if (!leftArmPivot) return;
  if (riding) {
    // Seated Activa riding pose!
    leftArmPivot.rotation.x = -0.85;
    rightArmPivot.rotation.x = -0.85;
    leftLegPivot.rotation.x = -0.6;
    rightLegPivot.rotation.x = -0.6;
    mesh.position.y = 0.28;
    return;
  }
  mesh.position.y = 0;
  if (moving) {
    const freq = 9 + speedRatio * 4;
    const amp = 0.55 + speedRatio * 0.2;
    const swing = Math.sin(elapsed * freq) * amp;
    leftArmPivot.rotation.x = swing;
    rightArmPivot.rotation.x = -swing;
    leftLegPivot.rotation.x = -swing;
    rightLegPivot.rotation.x = swing;
  } else {
    leftArmPivot.rotation.x *= 0.85;
    rightArmPivot.rotation.x *= 0.85;
    leftLegPivot.rotation.x *= 0.85;
    rightLegPivot.rotation.x *= 0.85;
  }
}

export function createVehicleMesh(type = 'activa', color = 0xe11d48) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });

  const isBike = type === 'bullet';

  // Wheels
  const wheelR = isBike ? 0.42 : 0.32;
  const fWheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.2, 16), wheelMat);
  fWheel.rotation.z = Math.PI / 2;
  fWheel.position.set(0, wheelR, 0.92);
  g.add(fWheel);

  const rWheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.22, 16), wheelMat);
  rWheel.rotation.z = Math.PI / 2;
  rWheel.position.set(0, wheelR, -0.82);
  g.add(rWheel);

  if (isBike) {
    // Classic Royal Bullet-style frame
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.9), bodyMat);
    tank.position.set(0, 1.0, 0.22);
    tank.castShadow = true;
    g.add(tank);

    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.65), chromeMat);
    engine.position.set(0, 0.62, 0.05);
    g.add(engine);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 1.05), darkMat);
    seat.position.set(0, 0.88, -0.42);
    g.add(seat);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.3, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.28, 0.42, -0.35);
    g.add(exhaust);
  } else {
    // Iconic Indori Activa Scooter!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 1.35), darkMat);
    deck.position.set(0, 0.46, 0.05);
    g.add(deck);

    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.95, 0.42), bodyMat);
    frontShield.position.set(0, 0.9, 0.72);
    frontShield.rotation.x = -0.18;
    frontShield.castShadow = true;
    g.add(frontShield);

    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.56, 1.02), bodyMat);
    rearBody.position.set(0, 0.76, -0.46);
    rearBody.castShadow = true;
    g.add(rearBody);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.92), darkMat);
    seat.position.set(0, 1.08, -0.42);
    g.add(seat);
  }

  // Handlebar
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.65, 8), chromeMat);
  stem.position.set(0, 1.25, 0.74);
  g.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.92, 8), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.48, 0.68);
  g.add(bar);

  // Glowing Headlight
  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef08a, emissiveIntensity: 1.6 })
  );
  headlight.position.set(0, 1.32, 0.94);
  g.add(headlight);

  // Rear tail light
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.12, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.2 })
  );
  tailLight.position.set(0, 0.92, -1.0);
  g.add(tailLight);

  // Boost exhaust flame cone (hidden unless boosting!)
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.75, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
  );
  flame.rotation.x = -Math.PI / 2;
  flame.position.set(0, 0.45, -1.35);
  flame.visible = false;
  g.add(flame);

  // Ground shadow blob
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.98, 20),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  g.add(halo);

  g.userData = {
    type,
    color,
    fWheel,
    rWheel,
    flame,
    halo,
    maxSpeed: isBike ? 34 : 29,
    boostSpeed: isBike ? 48 : 42,
    accel: isBike ? 26 : 30
  };

  return g;
}

export function createBeacon(color = 0xf59e0b, radius = 3.2) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.22, 10, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  g.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.45, radius * 0.7, 26, 16, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  pillar.position.y = 13;
  g.add(pillar);

  const arrow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.9, 0),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 })
  );
  arrow.position.y = 3.8;
  g.add(arrow);

  g.userData = { ring, pillar, arrow };
  return g;
}

export function createCollectibleProp(type = 'food') {
  const g = new THREE.Group();
  if (type === 'litter') {
    const bag = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4, roughness: 0.5 })
    );
    bag.position.y = 0.7;
    g.add(bag);
  } else {
    // Glowing golden Poha / Garadu platter
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.52, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
    );
    plate.position.y = 0.9;
    g.add(plate);
    const topping = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.45 })
    );
    topping.scale.set(1, 0.5, 1);
    topping.position.y = 1.05;
    g.add(topping);
  }
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.08, 8, 24),
    new THREE.MeshBasicMaterial({ color: type === 'litter' ? 0x34d399 : 0xfbbf24 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.15;
  g.add(ring);
  return g;
}

export function createNPCSpawnList() {
  return [
    { name: 'Chacha Rajwada', zone: 'rajwada', x: -6, z: -18, wander: false, shirt: 0xea580c, acc: 'mustache' },
    { name: 'Rajwada Guard', zone: 'rajwada', x: 8, z: -14, wander: true, shirt: 0x475569, acc: 'cap' },
    { name: 'Tourist Vicky', zone: 'rajwada', x: -16, z: -22, wander: true, shirt: 0x38bdf8, acc: 'shades' },
    { name: 'Bhiya Poha Lover', zone: 'rajwada', x: 14, z: -26, wander: true, shirt: 0xf59e0b, acc: 'none' },

    { name: 'Johny Uncle', zone: 'chappan', x: 64, z: -60, wander: false, shirt: 0xdc2626, acc: 'mustache' },
    { name: 'College Riya', zone: 'chappan', x: 74, z: -53, wander: true, shirt: 0xec4899, acc: 'scarf' },
    { name: 'Bunty Foodie', zone: 'chappan', x: 82, z: -58, wander: true, shirt: 0x16a34a, acc: 'cap' },
    { name: 'Shreya 56', zone: 'chappan', x: 68, z: -50, wander: true, shirt: 0x0ea5e9, acc: 'shades' },

    { name: 'Sarafa Mamu', zone: 'sarafa', x: -66, z: 44, wander: false, shirt: 0xf97316, acc: 'mustache' },
    { name: 'Dahi Bada King', zone: 'sarafa', x: -74, z: 52, wander: true, shirt: 0xfbbf24, acc: 'none' },
    { name: 'Night Owl Kabir', zone: 'sarafa', x: -82, z: 48, wander: true, shirt: 0x6366f1, acc: 'shades' },
    { name: 'Meera Garadu', zone: 'sarafa', x: -62, z: 54, wander: true, shirt: 0xe11d48, acc: 'scarf' },

    { name: 'IT Bro Aarav', zone: 'vijaynagar', x: 64, z: 54, wander: true, shirt: 0x0284c7, acc: 'shades' },
    { name: 'Traffic Mama', zone: 'vijaynagar', x: 88, z: 42, wander: false, shirt: 0x1e293b, acc: 'cap' },
    { name: 'C21 Neha', zone: 'vijaynagar', x: 78, z: 50, wander: true, shirt: 0x14b8a6, acc: 'scarf' },

    { name: 'Pandit Ji', zone: 'khajrana', x: -64, z: -54, wander: false, shirt: 0xf97316, acc: 'mustache' },
    { name: 'Bhakt Ramesh', zone: 'khajrana', x: -58, z: -60, wander: true, shirt: 0xfef3c7, acc: 'none' },

    { name: 'Reel Maker Avi', zone: 'patalpani', x: -6, z: 101, wander: true, shirt: 0xef4444, acc: 'cap' },
    { name: 'Bhutta Aunty', zone: 'patalpani', x: 8, z: 102, wander: false, shirt: 0xa855f7, acc: 'scarf' }
  ];
}
