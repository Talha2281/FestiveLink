import * as THREE from 'three';
import type { OccasionCategorySlug } from '../types';
import { TEAM_OCCASION_DESIGNS } from '../utils/teamCardCanvas';

export function buildOccasionPopupSculpture(occasion: OccasionCategorySlug): THREE.Group {
  const group = new THREE.Group();
  const design = TEAM_OCCASION_DESIGNS[occasion] || TEAM_OCCASION_DESIGNS.birthday;

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(design.coverFoil),
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.6,
  });

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(design.sculpturePrimary),
    roughness: 0.42,
    metalness: 0.08,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(design.sculptureSecondary),
    roughness: 0.35,
    metalness: 0.25,
  });

  const whitePaperMat = new THREE.MeshStandardMaterial({
    color: 0xfaf7f0,
    roughness: 0.68,
    metalness: 0.02,
  });

  // Grounded paper-craft pop-up plinth shared across all occasions (bottom flush at y=0)
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.04, 24), whitePaperMat);
  basePlate.position.y = 0.02;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  group.add(basePlate);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.015, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.04;
  group.add(trimRing);

  if (occasion === 'birthday') {
    // 3-Tier Frosted Birthday Cake + 5 Lit Candles + Gift Cubes
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.22, 24), primaryMat);
    tier1.position.y = 0.15;
    tier1.castShadow = true;
    group.add(tier1);

    const frosting1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 10, 28), whitePaperMat);
    frosting1.rotation.x = Math.PI / 2;
    frosting1.position.y = 0.26;
    group.add(frosting1);

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.19, 24), secondaryMat);
    tier2.position.y = 0.35;
    tier2.castShadow = true;
    group.add(tier2);

    const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.16, 20), primaryMat);
    tier3.position.y = 0.52;
    tier3.castShadow = true;
    group.add(tier3);

    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });

    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.11;
      const cx = Math.cos(ang) * r;
      const cz = Math.sin(ang) * r;

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10),
        i % 2 === 0 ? whitePaperMat : goldMat
      );
      candle.position.set(cx, 0.67, cz);
      group.add(candle);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 8), flameMat);
      flame.position.set(cx, 0.77, cz);
      group.add(flame);
    }

    // Side gift boxes
    const gift1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), secondaryMat);
    gift1.position.set(-0.46, 0.12, 0.24);
    gift1.rotation.y = 0.35;
    gift1.castShadow = true;
    group.add(gift1);

    const gift2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), goldMat);
    gift2.position.set(0.44, 0.1, 0.22);
    gift2.rotation.y = -0.4;
    gift2.castShadow = true;
    group.add(gift2);
  } else if (occasion === 'christmas') {
    // 4-Tier Faceted Pine Tree + Trunk + Gold Star + Wrapped Gifts
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 12), trunkMat);
    trunk.position.y = 0.13;
    group.add(trunk);

    const tiers = [
      { r: 0.44, h: 0.28, y: 0.3 },
      { r: 0.34, h: 0.25, y: 0.48 },
      { r: 0.24, h: 0.22, y: 0.64 },
      { r: 0.14, h: 0.18, y: 0.78 },
    ];
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), primaryMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      group.add(cone);
    });

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
    star.position.y = 0.92;
    group.add(star);

    // Ornament baubles
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const bauble = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 12, 12),
        i % 2 === 0 ? secondaryMat : goldMat
      );
      bauble.position.set(Math.cos(ang) * 0.28, 0.33 + (i % 2) * 0.18, Math.sin(ang) * 0.28);
      group.add(bauble);
    }

    const gift = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), secondaryMat);
    gift.position.set(0.38, 0.11, 0.22);
    gift.rotation.y = 0.4;
    gift.castShadow = true;
    group.add(gift);
  } else if (occasion === 'wedding' || occasion === 'anniversary') {
    // Sculpted Arch Pillars + Interlocking Rings / Twin Hearts
    const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.68, 14), whitePaperMat);
    pillarL.position.set(-0.34, 0.38, -0.05);
    pillarL.castShadow = true;
    group.add(pillarL);

    const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.68, 14), whitePaperMat);
    pillarR.position.set(0.34, 0.38, -0.05);
    pillarR.castShadow = true;
    group.add(pillarR);

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.042, 12, 28, Math.PI),
      goldMat
    );
    arch.position.set(0, 0.72, -0.05);
    group.add(arch);

    if (occasion === 'wedding') {
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 14, 32), goldMat);
      ring1.position.set(-0.1, 0.34, 0.08);
      ring1.rotation.y = 0.35;
      ring1.castShadow = true;
      group.add(ring1);

      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 14, 32), goldMat);
      ring2.position.set(0.1, 0.34, 0.08);
      ring2.rotation.y = -0.35;
      ring2.rotation.x = 0.28;
      ring2.castShadow = true;
      group.add(ring2);
    } else {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 1), primaryMat);
      gem.position.set(0, 0.36, 0.06);
      gem.scale.set(1.1, 1.25, 0.7);
      gem.castShadow = true;
      group.add(gem);
    }
  } else if (occasion === 'valentine') {
    // Extruded Beveled 3D Heart Sculpture + Pedestal
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.15);
    heartShape.bezierCurveTo(0, 0.18, -0.06, 0.32, -0.22, 0.32);
    heartShape.bezierCurveTo(-0.42, 0.32, -0.42, 0.06, -0.42, 0.06);
    heartShape.bezierCurveTo(-0.42, -0.1, -0.24, -0.26, 0, -0.42);
    heartShape.bezierCurveTo(0.24, -0.26, 0.42, -0.1, 0.42, 0.06);
    heartShape.bezierCurveTo(0.42, 0.06, 0.42, 0.32, 0.22, 0.32);
    heartShape.bezierCurveTo(0.06, 0.32, 0, 0.18, 0, 0.15);

    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    heartGeo.center();
    const bigHeart = new THREE.Mesh(heartGeo, primaryMat);
    bigHeart.position.set(0, 0.48, 0);
    bigHeart.castShadow = true;
    group.add(bigHeart);

    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 10, 32), goldMat);
    ribbon.position.set(0, 0.46, 0);
    ribbon.rotation.x = Math.PI / 3;
    ribbon.rotation.y = 0.4;
    group.add(ribbon);
  } else if (occasion === 'eid') {
    // Golden Crescent Moon + Octagonal Lantern + Star
    const crescentShape = new THREE.Shape();
    crescentShape.absarc(0, 0, 0.34, 0.45, Math.PI * 2 - 0.45, false);
    crescentShape.absarc(0.12, 0.04, 0.26, Math.PI * 2 - 0.55, 0.55, true);
    const crescentGeo = new THREE.ExtrudeGeometry(crescentShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    crescentGeo.center();
    const crescent = new THREE.Mesh(crescentGeo, goldMat);
    crescent.position.set(-0.04, 0.54, 0);
    crescent.castShadow = true;
    group.add(crescent);

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
    star.position.set(0.24, 0.62, 0.05);
    group.add(star);

    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.08, 0.22, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.2,
        roughness: 0.25,
      })
    );
    lanternGlass.position.set(0.26, 0.22, 0.16);
    group.add(lanternGlass);

    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 6), secondaryMat);
    lanternCap.position.set(0.26, 0.37, 0.16);
    group.add(lanternCap);
  } else {
    // New Year / Thank You: Architectural Starburst Pedestal & Layered Blossom Spire
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.36, 12), secondaryMat);
    stem.position.y = 0.22;
    stem.castShadow = true;
    group.add(stem);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 6), primaryMat);
      petal.position.set(Math.cos(ang) * 0.18, 0.44, Math.sin(ang) * 0.18);
      petal.rotation.z = -Math.cos(ang) * 0.7;
      petal.rotation.x = Math.sin(ang) * 0.7;
      petal.castShadow = true;
      group.add(petal);
    }

    const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldMat);
    crownStar.position.y = 0.68;
    crownStar.castShadow = true;
    group.add(crownStar);
  }

  return group;
}
