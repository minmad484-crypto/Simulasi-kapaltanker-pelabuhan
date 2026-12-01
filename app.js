document.addEventListener("DOMContentLoaded", () => {
  const scene3d = new TerminalScene3D("canvasContainer");

  const state = {
    isRunning: true,
    simHours: 0,
    arrivalRate: 0.30,    // kapal/jam
    jettyPumpRate: 500,   // ton/jam
    distRate: 320,        // ton/jam
    cargoPerShip: 2500,   // ton
    tankCapacity: 20000,  // ton (4 tangki x 5000 ton)
    tankVolume: 8400,     // ton awal (42%)
    tankLevelPct: 42.0,
    rho: 0,
    lq: 0,
    wq: 0,
    status: "ok",
    shipPhase: "unloading", // berthing | unloading | departing
    phaseProgress: 0,
    shipCargoRemaining: 2500
  };

  // DOM References
  const elArrival = document.getElementById("arrivalRate");
  const elJettyPump = document.getElementById("jettyPumpRate");
  const elDistRate = document.getElementById("distRate");
  const elCargo = document.getElementById("cargoPerShip");

  const valArrival = document.getElementById("valArrival");
  const valJettyPump = document.getElementById("valJettyPump");
  const valDistRate = document.getElementById("valDistRate");
  const valCargo = document.getElementById("valCargo");

  const kpiRho = document.getElementById("kpiRho");
  const kpiWq = document.getElementById("kpiWq");
  const kpiLq = document.getElementById("kpiLq");
  const kpiTankPct = document.getElementById("kpiTankPct");
  const kpiTankTon = document.getElementById("kpiTankTon");

  const banner = document.getElementById("bottleneckBanner");
  const cycleBadge = document.getElementById("shipCycleBadge");
  const simHoursDisplay = document.getElementById("simHoursDisplay");

  function syncInputs() {
    state.arrivalRate = parseFloat(elArrival.value);
    state.jettyPumpRate = parseFloat(elJettyPump.value);
    state.distRate = parseFloat(elDistRate.value);
    state.cargoPerShip = parseFloat(elCargo.value);

    valArrival.textContent = state.arrivalRate.toFixed(2);
    valJettyPump.textContent = state.jettyPumpRate;
    valDistRate.textContent = state.distRate;
    valCargo.textContent = state.cargoPerShip;
  }

  [elArrival, elJettyPump, elDistRate, elCargo].forEach((input) => {
    input.addEventListener("input", syncInputs);
  });

  document.getElementById("btnToggleSim").addEventListener("click", (e) => {
    state.isRunning = !state.isRunning;
    e.target.textContent = state.isRunning ? "Jeda" : "Lanjut";
  });

  document.getElementById("btnResetSim").addEventListener("click", () => {
    state.simHours = 0;
    state.tankVolume = 8400;
    state.tankLevelPct = 42.0;
    state.shipPhase = "unloading";
    state.phaseProgress = 0;
    state.shipCargoRemaining = state.cargoPerShip;
  });

  document.querySelectorAll(".cam-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cam-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      scene3d.setCameraPreset(btn.dataset.cam);
    });
  });

  function stepSimulation(dtSimHours, dtReal) {
    // 1. Model Antrian M/M/1
    const mu = state.jettyPumpRate / state.cargoPerShip;
    const rawRho = state.arrivalRate / mu;
    const effectiveRho = Math.min(rawRho, 0.97);

    state.rho = rawRho;
    state.lq = (effectiveRho * effectiveRho) / (1 - effectiveRho);
    state.wq = state.lq / state.arrivalRate;

    // 2. Siklus Visual Kapal Tanker & Neraca Massa Tangki
    if (state.isRunning) {
      state.simHours += dtSimHours;

      if (state.shipPhase === "berthing") {
        state.phaseProgress += dtReal * 0.45;
        if (state.phaseProgress >= 1) {
          state.shipPhase = "unloading";
          state.phaseProgress = 0;
          state.shipCargoRemaining = state.cargoPerShip;
        }
      } else if (state.shipPhase === "unloading") {
        const pumpedTon = state.jettyPumpRate * dtSimHours;
        state.shipCargoRemaining -= pumpedTon;
        state.tankVolume += pumpedTon;

        if (state.shipCargoRemaining <= 0) {
          state.shipPhase = "departing";
          state.phaseProgress = 0;
        }
      } else if (state.shipPhase === "departing") {
        state.phaseProgress += dtReal * 0.45;
        if (state.phaseProgress >= 1) {
          state.shipPhase = "berthing";
          state.phaseProgress = 0;
        }
      }

      // Distribusi keluar Q_out
      state.tankVolume -= state.distRate * dtSimHours;
      state.tankVolume = Math.max(0, Math.min(state.tankCapacity, state.tankVolume));
    }

    state.tankLevelPct = (state.tankVolume / state.tankCapacity) * 100;

    // Update badge fase siklus kapal
    const phaseLabels = {
      berthing: "Fase: Kapal Merapat ke Jetty",
      unloading: "Fase: Bongkar Muat (MLA Aktif)",
      departing: "Fase: Kapal Lepas Sandar"
    };
    cycleBadge.textContent = phaseLabels[state.shipPhase];
    simHoursDisplay.textContent = `${state.simHours.toFixed(1)} jam`;

    // 3. Evaluasi Bottleneck & Peringatan Kausal
    banner.className = "status-banner";
    if (rawRho >= 1.0) {
      state.status = "danger";
      banner.classList.add("status-danger");
      banner.textContent =
        "BOTTLENECK KRITIS (Dermaga): Laju kedatangan kapal melampaui kapasitas pompa dermaga (ρ ≥ 100%).";
    } else if (state.tankLevelPct >= 90) {
      state.status = "danger";
      banner.classList.add("status-danger");
      banner.textContent =
        "PERINGATAN OVERFLOW (Tangki Timbun ≥ 90%): Tingkatkan laju distribusi keluar (Q_out).";
    } else if (rawRho >= 0.8 || state.tankLevelPct >= 75) {
      state.status = "warn";
      banner.classList.add("status-warn");
      banner.textContent =
        "WASPADA UTILISASI TINGGI: Antrian tanker di lepas pantai atau kapasitas tangki mendekati batas aman.";
    } else {
      state.status = "ok";
      banner.classList.add("status-ok");
      banner.textContent =
        "Status Sistem: NORMAL — Siklus bongkar muat tanker, pompa trestle, dan tangki timbun seimbang.";
    }

    // 4. Update KPI Cards
    kpiRho.textContent = `${(rawRho * 100).toFixed(1)}%`;
    kpiWq.textContent = rawRho >= 1.0 ? "∞ (Overload)" : `${state.wq.toFixed(2)} jam`;
    kpiLq.textContent = rawRho >= 1.0 ? "> 10 kapal" : `${state.lq.toFixed(2)} kapal`;
    kpiTankPct.textContent = `${state.tankLevelPct.toFixed(1)}%`;
    kpiTankTon.textContent = `${Math.round(state.tankVolume).toLocaleString("id-ID")} / 20.000 ton`;
  }

  syncInputs();

  let lastTime = performance.now();
  function animate(now) {
    const dtReal = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    // 1 detik nyata = 0.65 jam simulasi
    stepSimulation(dtReal * 0.65, dtReal);
    scene3d.updateVisuals(state, dtReal);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
});
