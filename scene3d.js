class TerminalScene3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.scene = new THREE.Scene();
    // Cerah siang hari (Clean Daylight Industrial Sky)
    this.scene.background = new THREE.Color(0xe0f2fe);
    this.scene.fog = new THREE.FogExp2(0xe0f2fe, 0.0024);

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 520;

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 1000);
    this.camera.position.set(52, 38, 60);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 4, 0);

    this.tankLiquids = [];
    this.flowPulses = [];
    this.outFlowPulses = [];
    this.queueShips = [];
    this.mlaArms = [];
    this.mooringLines = [];

    this._initLights();
    this._buildSeaAndLand();
    this._buildJettyAndTrestle();
    this._buildTankers();
    this._buildMarineLoadingArms();
    this._buildPumpHouseAndPipelines();
    this._buildStorageTankFarm();
    this._buildTruckLoadingBay();

    window.addEventListener("resize", () => this.onResize());
  }

  _initLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.85);
    hemi.position.set(0, 80, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.15);
    sun.position.set(55, 85, 45);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 220;
    const d = 85;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);
  }

  _buildSeaAndLand() {
    // Laut biru cerah
    const seaGeo = new THREE.PlaneGeometry(340, 340);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.25,
      metalness: 0.15
    });
    this.seaMesh = new THREE.Mesh(seaGeo, seaMat);
    this.seaMesh.rotation.x = -Math.PI / 2;
    this.seaMesh.position.set(-40, 0, 0);
    this.seaMesh.receiveShadow = true;
    this.scene.add(this.seaMesh);

    // Daratan Terminal (Beton & Area Hijau Pesisir)
    const landGeo = new THREE.BoxGeometry(125, 2.4, 180);
    const landMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
    const land = new THREE.Mesh(landGeo, landMat);
    land.position.set(48, 1.0, 0);
    land.receiveShadow = true;
    this.scene.add(land);

    // Tanggul beton tepi laut (Seawall) beraksen oranye
    const seawallGeo = new THREE.BoxGeometry(2.2, 3.0, 180);
    const seawallMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
    const seawall = new THREE.Mesh(seawallGeo, seawallMat);
    seawall.position.set(-14, 1.3, 0);
    seawall.castShadow = true;
    this.scene.add(seawall);
  }

  _buildJettyAndTrestle() {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const orangeAccentMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    const pileMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4 });
    const fenderMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

    // Trestle Bridge dari darat (-14) ke Jetty Head (-42)
    const trestle = new THREE.Mesh(new THREE.BoxGeometry(28, 0.9, 6.5), concreteMat);
    trestle.position.set(-28, 2.5, 0);
    trestle.castShadow = true;
    trestle.receiveShadow = true;
    this.scene.add(trestle);

    // Strip pengaman oranye di tepi trestle
    [-3.1, 3.1].forEach((zOff) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(28, 0.35, 0.35), orangeAccentMat);
      curb.position.set(-28, 3.05, zOff);
      this.scene.add(curb);
    });

    // Tiang pancang trestle
    for (let x = -18; x >= -38; x -= 5) {
      [-2.4, 2.4].forEach((z) => {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.2, 12), pileMat);
        pile.position.set(x, 1.1, z);
        this.scene.add(pile);
      });
    }

    // Jetty Loading Platform (Dermaga Utama)
    const jettyHead = new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 22), concreteMat);
    jettyHead.position.set(-44, 2.6, 0);
    jettyHead.castShadow = true;
    jettyHead.receiveShadow = true;
    this.scene.add(jettyHead);

    // Breasting & Mooring Dolphins + Fender Karet
    [-16, -9, 9, 16].forEach((zPos) => {
      const dolphin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 3.6), concreteMat);
      dolphin.position.set(-45, 2.5, zPos);
      dolphin.castShadow = true;
      this.scene.add(dolphin);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 3.8), orangeAccentMat);
      cap.position.set(-45, 3.25, zPos);
      this.scene.add(cap);

      // Fender karet di sisi sandar kapal (-47)
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 2.2), fenderMat);
      fender.position.set(-47.1, 2.1, zPos);
      this.scene.add(fender);
    });
  }

  _createDetailedTanker(primaryColor = 0xea580c) {
    const ship = new THREE.Group();

    // Lambung bawah merah bata (waterline)
    const lowerHull = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.5, 32),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 })
    );
    lowerHull.position.y = 0.6;
    ship.add(lowerHull);

    // Lambung utama kapal
    const mainHull = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 2.4, 32),
      new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.45 })
    );
    mainHull.position.y = 2.4;
    mainHull.castShadow = true;
    ship.add(mainHull);

    // Haluan meruncing (Tapered Bow)
    const bowGeo = new THREE.ConeGeometry(5.9, 8.5, 4);
    const bow = new THREE.Mesh(
      bowGeo,
      new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.45 })
    );
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.0, 1.0, 0.46);
    bow.position.set(0, 2.1, 20.2);
    ship.add(bow);

    // Dek kargo putih bersih
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.25, 30),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    deck.position.y = 3.68;
    ship.add(deck);

    // Pipa manifold di atas dek kapal
    const deckPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 22, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.5 })
    );
    deckPipe.rotation.x = Math.PI / 2;
    deckPipe.position.set(0, 4.1, 2);
    ship.add(deckPipe);

    // Manifold koneksi tengah (target Marine Loading Arm)
    const manifold = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.2, 2.4),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4 })
    );
    manifold.position.set(2.4, 4.2, 0);
    ship.add(manifold);

    // Superstructure / Anjungan bertingkat putih-oranye di buritan
    const cabin1 = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 3.2, 5.5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    cabin1.position.set(0, 5.2, -11.5);
    cabin1.castShadow = true;
    ship.add(cabin1);

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 1.6, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    bridge.position.set(0, 7.3, -11.0);
    ship.add(bridge);

    // Kaca jendela anjungan
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(8.7, 0.65, 3.3),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 })
    );
    glass.position.set(0, 7.4, -11.0);
    ship.add(glass);

    // Cerobong asap (Funnel) oranye
    const funnel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.0, 2.6, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    funnel.position.set(0, 8.6, -13.2);
    ship.add(funnel);

    return ship;
  }

  _buildTankers() {
    // Kapal tanker aktif yang melakukan siklus berthing -> unloading -> departing
    this.activeTanker = this._createDetailedTanker(0xea580c);
    this.activeTanker.position.set(-52.2, 0.3, 0);
    this.scene.add(this.activeTanker);

    // Tali tambat (Mooring lines) saat kapal sandar
    const lineMat = new THREE.LineBasicMaterial({ color: 0x334155 });
    [
      [new THREE.Vector3(-48, 3.6, 12), new THREE.Vector3(-45, 3.3, 16)],
      [new THREE.Vector3(-48, 3.6, -12), new THREE.Vector3(-45, 3.3, -16)]
    ].forEach(([p1, p2]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const line = new THREE.Line(geo, lineMat);
      this.scene.add(line);
      this.mooringLines.push(line);
    });

    // Kapal tanker antrean di lepas pantai
    for (let i = 0; i < 3; i++) {
      const qShip = this._createDetailedTanker(0x64748b);
      qShip.position.set(-76 - i * 16, 0.3, -18 - i * 16);
      qShip.rotation.y = 0.25;
      qShip.visible = false;
      this.scene.add(qShip);
      this.queueShips.push(qShip);
    }
  }

  _buildMarineLoadingArms() {
    // 2 Unit Marine Loading Arm (MLA) oranye-putih di Jetty
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const armMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.5, roughness: 0.3 });

    [-1.4, 1.4].forEach((zPos) => {
      const mlaGroup = new THREE.Group();
      mlaGroup.position.set(-46.2, 3.2, zPos);

      // Tiang vertikal riser
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.6, 14), baseMat);
      riser.position.y = 2.3;
      mlaGroup.add(riser);

      // Lengan ayun (Pivot arm) yang bergerak menyambung ke kapal
      const pivot = new THREE.Group();
      pivot.position.set(0, 4.4, 0);

      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 4.4, 12), armMat);
      boom.rotation.z = Math.PI / 2.6;
      boom.position.set(-1.9, -0.5, 0);
      pivot.add(boom);

      const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), armMat);
      counterweight.position.set(1.1, 0.5, 0);
      pivot.add(counterweight);

      mlaGroup.add(pivot);
      this.scene.add(mlaGroup);
      this.mlaArms.push(pivot);
    });
  }

  _buildPumpHouseAndPipelines() {
    // Bangunan Stasiun Pompa Booster (Putih beraksen Oranye)
    const houseGroup = new THREE.Group();
    houseGroup.position.set(-5, 2.2, 0);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(8, 4.6, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
    );
    wall.position.y = 2.3;
    wall.castShadow = true;
    houseGroup.add(wall);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.6, 10.6),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
    );
    roof.position.y = 4.9;
    houseGroup.add(roof);

    // 2 Unit Pompa Sentrifugal di samping rumah pompa
    [-2.5, 2.5].forEach((zOff) => {
      const pumpUnit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 2.2, 16),
        new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.6 })
      );
      pumpUnit.rotation.z = Math.PI / 2;
      pumpUnit.position.set(-5.2, 1.1, zOff);
      houseGroup.add(pumpUnit);
    });

    // Lampu Beacon Status Bottleneck di atap stasiun pompa
    this.pumpBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6 })
    );
    this.pumpBeacon.position.set(0, 6.2, 0);
    houseGroup.add(this.pumpBeacon);

    this.scene.add(houseGroup);

    // Pipa Utama Trestle -> Stasiun Pompa -> Tangki Timbun
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.3 });
    const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 74, 16), pipeMat);
    mainPipe.rotation.z = Math.PI / 2;
    mainPipe.position.set(-9, 3.6, 0);
    this.scene.add(mainPipe);

    // Manifold distribusi ke 4 tangki
    const crossPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 36, 16), pipeMat);
    crossPipe.rotation.x = Math.PI / 2;
    crossPipe.position.set(28, 3.6, 0);
    this.scene.add(crossPipe);

    // Pulsa aliran CPO oranye terang di sepanjang pipa utama
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 10), pulseMat);
      p.position.set(-45 + i * 6.2, 3.6, 0);
      this.scene.add(p);
      this.flowPulses.push(p);
    }

    // Pipa distribusi keluar dari Tangki Timbun ke Truck Loading Bay
    const outPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 36, 16), pipeMat);
    outPipe.rotation.z = Math.PI / 2;
    outPipe.position.set(66, 3.4, 0);
    this.scene.add(outPipe);

    for (let i = 0; i < 6; i++) {
      const op = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), pulseMat);
      op.position.set(50 + i * 5.5, 3.4, 0);
      this.scene.add(op);
      this.outFlowPulses.push(op);
    }
  }

  _buildStorageTankFarm() {
    // Bundwall / Tanggul pengaman area tangki timbun
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.8 });
    const bundBack = new THREE.Mesh(new THREE.BoxGeometry(44, 1.4, 52), wallMat);
    bundBack.position.set(42, 2.3, 0);
    bundBack.receiveShadow = true;
    this.scene.add(bundBack);

    const tankPositions = [
      [32, -14],
      [32, 14],
      [52, -14],
      [52, 14]
    ];

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
      metalness: 0.1
    });

    const ringMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.25,
      roughness: 0.25
    });

    tankPositions.forEach(([x, z]) => {
      const radius = 6.8;
      const height = 13.5;

      // Dinding tangki semi-transparan putih bersih
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 36), shellMat);
      shell.position.set(x, 3.0 + height / 2, z);
      this.scene.add(shell);

      // Cincin penguat oranye di atas & bawah tangki
      [3.1, 3.0 + height].forEach((yRing) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.05, 0.22, 10, 36), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, yRing, z);
        this.scene.add(ring);
      });

      // Atap kerucut (Cone Roof)
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.3, 2.2, 36), roofMat);
      cone.position.set(x, 3.0 + height + 1.1, z);
      cone.castShadow = true;
      this.scene.add(cone);

      // Cairan CPO oranye keemasan di dalam tangki
      const liquidGeo = new THREE.CylinderGeometry(radius - 0.22, radius - 0.22, height, 32);
      const liquid = new THREE.Mesh(liquidGeo, liquidMat);
      liquid.position.set(x, 3.0, z);
      this.scene.add(liquid);

      this.tankLiquids.push({ mesh: liquid, maxHeight: height, baseY: 3.0 });
    });
  }

  _buildTruckLoadingBay() {
    // Kanopi pengisian truk tangki di sisi darat (x = 84)
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.6, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    canopy.position.set(84, 7.2, 0);
    canopy.castShadow = true;
    this.scene.add(canopy);

    // Tiang kanopi putih
    [
      [80, -6.5],
      [80, 6.5],
      [88, -6.5],
      [88, 6.5]
    ].forEach(([x, z]) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 5.0, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      col.position.set(x, 4.7, z);
      this.scene.add(col);
    });

    // Truk Tangki CPO Oranye-Putih
    this.tankTruck = new THREE.Group();
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.6, 2.4),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    cab.position.set(0, 1.8, 3.8);
    this.tankTruck.add(cab);

    const trailer = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.25, 6.2, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.3 })
    );
    trailer.rotation.x = Math.PI / 2;
    trailer.position.set(0, 2.0, -0.8);
    this.tankTruck.add(trailer);

    this.tankTruck.position.set(84, 2.2, 0);
    this.scene.add(this.tankTruck);
  }

  setCameraPreset(preset) {
    const presets = {
      overview: { pos: [52, 38, 60], target: [0, 4, 0] },
      jetty: { pos: [-68, 18, 34], target: [-46, 3.5, 0] },
      mla: { pos: [-38, 12, 16], target: [-47, 4.5, 0] },
      pump: { pos: [-5, 16, 24], target: [-5, 3.5, 0] },
      tanks: { pos: [68, 28, 42], target: [42, 7, 0] }
    };
    const p = presets[preset] || presets.overview;
    this.camera.position.set(...p.pos);
    this.controls.target.set(...p.target);
    this.controls.update();
  }

  updateVisuals(state, dt) {
    const t = performance.now() * 0.001;

    // 1. Update tinggi cairan CPO di 4 tangki timbun
    const ratio = Math.max(0.04, Math.min(1.0, state.tankLevelPct / 100));
    this.tankLiquids.forEach((tk) => {
      const h = tk.maxHeight * ratio;
      tk.mesh.scale.y = ratio;
      tk.mesh.position.y = tk.baseY + h / 2;
    });

    // 2. Animasi siklus kapal tanker (Berthing -> Unloading -> Departing)
    let shipX = -52.2;
    let shipZ = 0;
    let mlaAngle = 0; // 0 = terhubung ke kapal, -0.55 = parkir tegak

    if (state.shipPhase === "berthing") {
      // Kapal merapat perlahan dari lepas pantai (-66 -> -52.2)
      const p = state.phaseProgress;
      shipX = -66 + (52.2 - 66) * -1 * p; // -66 + 13.8 * p
      shipZ = -18 * (1 - p);
      mlaAngle = -0.55;
    } else if (state.shipPhase === "unloading") {
      shipX = -52.2;
      shipZ = 0;
      mlaAngle = 0.02 + Math.sin(t * 2) * 0.015;
    } else if (state.shipPhase === "departing") {
      const p = state.phaseProgress;
      shipX = -52.2 - 16 * p;
      shipZ = 24 * p;
      mlaAngle = -0.55;
    }

    this.activeTanker.position.x = shipX;
    this.activeTanker.position.z = shipZ;
    this.activeTanker.position.y = 0.3 + Math.sin(t * 2.2) * 0.14;
    this.activeTanker.rotation.z = Math.sin(t * 1.6) * 0.015;

    // Gerakkan Marine Loading Arm
    this.mlaArms.forEach((arm) => {
      arm.rotation.z = mlaAngle;
    });

    // Tali tambat hanya terlihat saat unloading
    const isMoored = state.shipPhase === "unloading";
    this.mooringLines.forEach((l) => {
      l.visible = isMoored;
    });

    // 3. Tampilkan kapal antrean di lepas pantai sesuai Lq
    const visibleQueue = Math.min(3, Math.round(state.lq));
    this.queueShips.forEach((qShip, idx) => {
      qShip.visible = idx < visibleQueue;
      if (qShip.visible) {
        qShip.position.y = 0.3 + Math.sin(t * 2 + idx) * 0.15;
      }
    });

    // 4. Warna Beacon Stasiun Pompa sesuai status bottleneck
    if (state.status === "danger") {
      this.pumpBeacon.material.color.setHex(0xef4444);
      this.pumpBeacon.material.emissive.setHex(0xb91c1c);
    } else if (state.status === "warn") {
      this.pumpBeacon.material.color.setHex(0xf59e0b);
      this.pumpBeacon.material.emissive.setHex(0xb45309);
    } else {
      this.pumpBeacon.material.color.setHex(0x10b981);
      this.pumpBeacon.material.emissive.setHex(0x059669);
    }

    // 5. Animasi aliran CPO di pipa utama & pipa distribusi
    const isPumping = state.isRunning && state.shipPhase === "unloading";
    const inSpeed = isPumping ? (state.jettyPumpRate / 450) * 18 : 0;
    this.flowPulses.forEach((p) => {
      p.visible = isPumping;
      p.position.x += inSpeed * dt;
      if (p.position.x > 28) p.position.x = -45;
    });

    const outSpeed = state.isRunning && state.tankLevelPct > 4 ? (state.distRate / 320) * 14 : 0;
    this.outFlowPulses.forEach((op) => {
      op.visible = outSpeed > 0;
      op.position.x += outSpeed * dt;
      if (op.position.x > 84) op.position.x = 50;
    });

    // 6. Animasi Truk Tangki distribusi di darat
    if (state.isRunning) {
      const truckCycle = (t * 0.18) % 1;
      if (truckCycle < 0.65) {
        this.tankTruck.position.z = 0;
      } else {
        const move = (truckCycle - 0.65) / 0.35;
        this.tankTruck.position.z = move < 0.5 ? move * 45 : -22 + (move - 0.5) * 44;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 520;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
