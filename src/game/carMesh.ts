import * as THREE from 'three';

export interface CarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  frontWheelPivots: [THREE.Group, THREE.Group];
  wheelMeshes: THREE.Group[];
  brakeLightMat: THREE.MeshStandardMaterial;
  nitroFlames: [THREE.Mesh, THREE.Mesh];
  primaryMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createBodyProfileGeometry(): THREE.ExtrudeGeometry {
  // Side profile in 2D: X = longitudinal (-2.25 rear to +2.35 front), Y = vertical height
  const shape = new THREE.Shape();
  shape.moveTo(-2.18, 0.28);
  shape.lineTo(2.15, 0.24);
  shape.quadraticCurveTo(2.38, 0.28, 2.34, 0.48); // low aerodynamic nose tip
  shape.quadraticCurveTo(2.05, 0.66, 1.32, 0.78); // sloped hood
  shape.lineTo(0.88, 0.84); // cowl
  shape.lineTo(-1.72, 0.88); // rear deck beltline
  shape.quadraticCurveTo(-2.15, 0.86, -2.24, 0.62); // Kammback tail
  shape.lineTo(-2.18, 0.28);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 10,
  });

  // Center extrusion depth on X and orient profile X -> local +Z (forward)
  geo.translate(0, 0, -0.86);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createCanopyGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.35, 0.78);
  shape.lineTo(0.95, 0.78);
  shape.quadraticCurveTo(0.55, 1.22, 0.15, 1.28); // raked windshield
  shape.lineTo(-0.62, 1.26); // sleek coupe roofline
  shape.quadraticCurveTo(-1.12, 1.15, -1.35, 0.78); // fastback rear glass

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 8,
  });

  geo.translate(0, 0, -0.62);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildWheelAssembly(
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  caliperMat: THREE.Material,
  sideSign: number,
  radius: number,
  width: number,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const wheel = new THREE.Group();

  // Matte rubber tire
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 20);
  tireGeo.rotateZ(Math.PI / 2);
  disposables.push(tireGeo);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheel.add(tire);

  // Recessed metallic outer rim barrel
  const rimBarrelGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width * 0.92, 16);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  disposables.push(rimBarrelGeo);
  const rimBarrel = new THREE.Mesh(rimBarrelGeo, rimMat);
  wheel.add(rimBarrel);

  // 5-spoke alloy star on outer wheel face
  const spokeGeo = new THREE.BoxGeometry(0.05, radius * 1.18, 0.065);
  disposables.push(spokeGeo);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.position.x = sideSign * (width * 0.44);
    spoke.rotation.x = (i * Math.PI) / 5;
    wheel.add(spoke);
  }

  // Center lock lug cap
  const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, width * 1.03, 10);
  hubGeo.rotateZ(Math.PI / 2);
  disposables.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, caliperMat);
  wheel.add(hub);

  return wheel;
}

export function createCarRig(
  primaryHex: number,
  accentHex: number,
  shadowTexture: THREE.Texture,
  isSoftwareGl: boolean,
): CarRig {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    metalness: 0.68,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.35,
    roughness: 0.32,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x151821,
    metalness: 0.25,
    roughness: 0.62,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    metalness: 0.15,
    roughness: 0.06,
    clearcoat: 1.0,
    reflectivity: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    metalness: 0.92,
    roughness: 0.14,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x17191e,
    metalness: 0.05,
    roughness: 0.88,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.2,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    metalness: 0.4,
    roughness: 0.35,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfff8dc,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.75,
    roughness: 0.18,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  disposablesMat.push(
    primaryMat,
    accentMat,
    carbonMat,
    canopyMat,
    chromeMat,
    tireMat,
    rimMat,
    caliperMat,
    headlightMat,
    brakeLightMat,
    flameMat,
  );

  // 1. Sculpted aerodynamic chassis body
  const bodyGeo = createBodyProfileGeometry();
  disposablesGeo.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, primaryMat);
  bodyMesh.castShadow = !isSoftwareGl;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // 2. Sculpted cabin canopy glasshouse
  const canopyGeo = createCanopyGeometry();
  disposablesGeo.push(canopyGeo);
  const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
  canopyMesh.castShadow = !isSoftwareGl;
  bodyGroup.add(canopyMesh);

  // 3. Center racing stripe over hood and roof
  const hoodStripeGeo = new THREE.BoxGeometry(0.32, 0.03, 1.45);
  disposablesGeo.push(hoodStripeGeo);
  const hoodStripe = new THREE.Mesh(hoodStripeGeo, accentMat);
  hoodStripe.position.set(0, 0.75, 1.48);
  hoodStripe.rotation.x = 0.14;
  bodyGroup.add(hoodStripe);

  const roofStripeGeo = new THREE.BoxGeometry(0.28, 0.03, 0.96);
  disposablesGeo.push(roofStripeGeo);
  const roofStripe = new THREE.Mesh(roofStripeGeo, accentMat);
  roofStripe.position.set(0, 1.35, -0.25);
  bodyGroup.add(roofStripe);

  // 4. Carbon front splitter & side skirts
  const splitterGeo = new THREE.BoxGeometry(2.08, 0.08, 0.65);
  disposablesGeo.push(splitterGeo);
  const splitter = new THREE.Mesh(splitterGeo, carbonMat);
  splitter.position.set(0, 0.21, 2.15);
  bodyGroup.add(splitter);

  const skirtGeo = new THREE.BoxGeometry(2.06, 0.14, 2.55);
  disposablesGeo.push(skirtGeo);
  const skirts = new THREE.Mesh(skirtGeo, carbonMat);
  skirts.position.set(0, 0.22, 0.0);
  bodyGroup.add(skirts);

  // 5. Widened wheel arch fenders
  const fenderGeo = new THREE.BoxGeometry(2.12, 0.34, 0.96);
  disposablesGeo.push(fenderGeo);
  const frontFender = new THREE.Mesh(fenderGeo, primaryMat);
  frontFender.position.set(0, 0.52, 1.38);
  frontFender.castShadow = !isSoftwareGl;
  bodyGroup.add(frontFender);

  const rearFender = new THREE.Mesh(fenderGeo, primaryMat);
  rearFender.position.set(0, 0.56, -1.36);
  rearFender.castShadow = !isSoftwareGl;
  bodyGroup.add(rearFender);

  // 6. GT rear wing spoiler
  const wingBladeGeo = new THREE.BoxGeometry(2.16, 0.06, 0.38);
  disposablesGeo.push(wingBladeGeo);
  const wingBlade = new THREE.Mesh(wingBladeGeo, carbonMat);
  wingBlade.position.set(0, 1.24, -2.06);
  wingBlade.rotation.x = 0.08;
  wingBlade.castShadow = !isSoftwareGl;
  bodyGroup.add(wingBlade);

  const pylonGeo = new THREE.BoxGeometry(0.06, 0.34, 0.22);
  disposablesGeo.push(pylonGeo);
  for (const sx of [-0.62, 0.62]) {
    const pylon = new THREE.Mesh(pylonGeo, carbonMat);
    pylon.position.set(sx, 1.06, -1.98);
    bodyGroup.add(pylon);
  }

  const endplateGeo = new THREE.BoxGeometry(0.05, 0.26, 0.44);
  disposablesGeo.push(endplateGeo);
  for (const sx of [-1.08, 1.08]) {
    const plate = new THREE.Mesh(endplateGeo, accentMat);
    plate.position.set(sx, 1.24, -2.06);
    bodyGroup.add(plate);
  }

  // 7. Side aero mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.24, 0.1, 0.14);
  disposablesGeo.push(mirrorGeo);
  for (const sx of [-0.96, 0.96]) {
    const mirror = new THREE.Mesh(mirrorGeo, primaryMat);
    mirror.position.set(sx, 0.96, 0.62);
    bodyGroup.add(mirror);
  }

  // 8. Front intake grille & twin LED headlights
  const grilleGeo = new THREE.BoxGeometry(1.12, 0.22, 0.1);
  disposablesGeo.push(grilleGeo);
  const grille = new THREE.Mesh(grilleGeo, carbonMat);
  grille.position.set(0, 0.38, 2.38);
  bodyGroup.add(grille);

  const headGeo = new THREE.BoxGeometry(0.46, 0.1, 0.14);
  disposablesGeo.push(headGeo);
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(headGeo, headlightMat);
    hl.position.set(sx, 0.54, 2.26);
    hl.rotation.y = sx > 0 ? 0.18 : -0.18;
    bodyGroup.add(hl);
  }

  // 9. Rear diffuser, full-width LED tail light bar, and twin chrome exhausts
  const diffuserGeo = new THREE.BoxGeometry(1.86, 0.24, 0.25);
  disposablesGeo.push(diffuserGeo);
  const diffuser = new THREE.Mesh(diffuserGeo, carbonMat);
  diffuser.position.set(0, 0.28, -2.26);
  bodyGroup.add(diffuser);

  const tailBarGeo = new THREE.BoxGeometry(1.74, 0.1, 0.08);
  disposablesGeo.push(tailBarGeo);
  const tailBar = new THREE.Mesh(tailBarGeo, brakeLightMat);
  tailBar.position.set(0, 0.74, -2.31);
  bodyGroup.add(tailBar);

  const exhaustGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.26, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  disposablesGeo.push(exhaustGeo);

  const flameGeo = new THREE.ConeGeometry(0.11, 0.85, 10);
  flameGeo.rotateX(-Math.PI / 2);
  disposablesGeo.push(flameGeo);

  const nitroFlames: THREE.Mesh[] = [];
  for (const sx of [-0.46, 0.46]) {
    const pipe = new THREE.Mesh(exhaustGeo, chromeMat);
    pipe.position.set(sx, 0.31, -2.36);
    bodyGroup.add(pipe);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(sx, 0.31, -2.85);
    flame.visible = false;
    bodyGroup.add(flame);
    nitroFlames.push(flame);
  }

  // 10. Four articulated wheels
  const wheelRadius = 0.37;
  const frontWidth = 0.28;
  const rearWidth = 0.34;
  const wheelMeshes: THREE.Group[] = [];

  const flPivot = new THREE.Group();
  flPivot.position.set(0.95, wheelRadius, 1.42);
  const flWheel = buildWheelAssembly(tireMat, rimMat, caliperMat, 1, wheelRadius, frontWidth, disposablesGeo);
  flPivot.add(flWheel);
  root.add(flPivot);
  wheelMeshes.push(flWheel);

  const frPivot = new THREE.Group();
  frPivot.position.set(-0.95, wheelRadius, 1.42);
  const frWheel = buildWheelAssembly(tireMat, rimMat, caliperMat, -1, wheelRadius, frontWidth, disposablesGeo);
  frPivot.add(frWheel);
  root.add(frPivot);
  wheelMeshes.push(frWheel);

  const rlWheel = buildWheelAssembly(tireMat, rimMat, caliperMat, 1, wheelRadius, rearWidth, disposablesGeo);
  rlWheel.position.set(0.96, wheelRadius, -1.36);
  root.add(rlWheel);
  wheelMeshes.push(rlWheel);

  const rrWheel = buildWheelAssembly(tireMat, rimMat, caliperMat, -1, wheelRadius, rearWidth, disposablesGeo);
  rrWheel.position.set(-0.96, wheelRadius, -1.36);
  root.add(rrWheel);
  wheelMeshes.push(rrWheel);

  // 11. Soft radial contact shadow plane directly beneath chassis
  const shadowGeo = new THREE.PlaneGeometry(3.1, 5.5);
  shadowGeo.rotateX(-Math.PI / 2);
  disposablesGeo.push(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
  });
  disposablesMat.push(shadowMat);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.035, 0);
  root.add(shadowPlane);

  return {
    root,
    bodyGroup,
    frontWheelPivots: [flPivot, frPivot],
    wheelMeshes,
    brakeLightMat,
    nitroFlames: [nitroFlames[0], nitroFlames[1]],
    primaryMat,
    accentMat,
    dispose: () => {
      for (const g of disposablesGeo) g.dispose();
      for (const m of disposablesMat) m.dispose();
    },
  };
}
