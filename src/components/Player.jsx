import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { ARENA_COLLIDERS } from './Arena';
import { audioSynth } from '../services/audio';
import Weapon from './Weapon';

const PLAYER_RADIUS = 0.8;
const GRAVITY = 18;
const JUMP_FORCE = 6.2;
const WALK_SPEED = 6.5;
const SPRINT_MULTIPLIER = 1.6;
const CROUCH_MULTIPLIER = 0.55;

export default function Player({
  activeWeapon,
  ammo,
  setAmmo,
  maxAmmo,
  isReloading,
  setIsReloading,
  score,
  setScore,
  kills,
  setKills,
  onTakeDamage,
  health,
  registerHit, // callback to register hit on targets
  sparksRef,   // ref to trigger sparks at coordinate
  drones,      // array of active drones
  onPlayerMove,
  onPlayerRotate,
  onThrowGrenade,
  grenadesCount,
  setGrenadesCount
}) {
  const { camera, scene } = useThree();
  const controlsRef = useRef();

  // Movement state
  const keys = useRef({ w: false, a: false, s: false, d: false, shift: false, c: false, space: false });
  const velocity = useRef(new THREE.Vector3());
  const isGrounded = useRef(true);
  const playerPos = useRef(new THREE.Vector3(0, 1.6, 25)); // Start position
  const isCrouched = useRef(false);
  const currentHeight = useRef(1.6);

  // Weapon states
  const [isAiming, setIsAiming] = useState(false);
  const fireCooldown = useRef(false);

  // Weapon sway & recoil animation refs
  const weaponGroupRef = useRef();
  const recoilOffset = useRef(new THREE.Vector3());
  const recoilRotation = useRef(new THREE.Vector3());

  // Input listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') keys.current[k] = true;
      if (e.key === 'Shift') keys.current.shift = true;
      if (k === 'c') {
        keys.current.c = true;
        isCrouched.current = true;
      }
      if (e.key === ' ') {
        keys.current.space = true;
        if (isGrounded.current) {
          velocity.current.y = JUMP_FORCE;
          isGrounded.current = false;
        }
      }
      if (k === 'r') {
        handleReload();
      }
      if (k === 'g') {
        if (grenadesCount > 0 && !isReloading) {
          setGrenadesCount(prev => prev - 1);
          const spawnPos = playerPos.current.clone();
          spawnPos.y += currentHeight.current - 0.2; // camera height offset
          
          // Calculate lob velocity based on camera heading
          const launchDir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
          launchDir.y += 0.25; // lob slightly upward
          launchDir.normalize().multiplyScalar(14.5); // speed

          onThrowGrenade(spawnPos, launchDir);
        }
      }
    };

    const handleKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') keys.current[k] = false;
      if (e.key === 'Shift') keys.current.shift = false;
      if (k === 'c') {
        keys.current.c = false;
        isCrouched.current = false;
      }
      if (e.key === ' ') keys.current.space = false;
    };

    // Shooting mouse inputs
    const handleMouseDown = (e) => {
      if (!controlsRef.current || !controlsRef.current.isLocked) return;
      if (e.button === 0) {
        // Left click to shoot
        handleShoot();
      } else if (e.button === 2) {
        // Right click to ADS
        setIsAiming(true);
      }
    };

    const handleMouseUp = (e) => {
      if (e.button === 2) {
        setIsAiming(false);
      }
    };

    // Disable right click context menu in game
    const preventContextMenu = (e) => {
      if (controlsRef.current && controlsRef.current.isLocked) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('contextmenu', preventContextMenu);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('contextmenu', preventContextMenu);
    };
  }, [ammo, isReloading, activeWeapon, drones, grenadesCount]);

  // Handle shooting logic
  const handleShoot = () => {
    if (ammo <= 0) {
      // Auto reload or play reload clicks
      handleReload();
      return;
    }
    if (isReloading || fireCooldown.current) return;

    // Firing cooldowns depending on weapon
    let cooldown = 150; // M4 rapid fire
    if (activeWeapon === 'sniper') cooldown = 1200; // Bolt action sniper
    if (activeWeapon === 'pistol') cooldown = 350; // Pistol semi-auto

    fireCooldown.current = true;
    setTimeout(() => { fireCooldown.current = false; }, cooldown);

    // Consume ammo
    setAmmo(prev => prev - 1);

    // Play synthesized gunfire
    if (activeWeapon === 'm4') audioSynth.playM4();
    else if (activeWeapon === 'sniper') audioSynth.playSniper();
    else if (activeWeapon === 'pistol') audioSynth.playPistol();

    // Trigger visual weapon recoil (push back in Z, kick up in X)
    recoilOffset.current.z = 0.25;
    recoilRotation.current.x = activeWeapon === 'sniper' ? 0.45 : activeWeapon === 'pistol' ? 0.3 : 0.15;

    // Raycast hit detection
    const raycaster = new THREE.Raycaster();
    // Ray from camera center (0,0)
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

    // Dynamic obstacle collision (find what we hit)
    const intersects = raycaster.intersectObjects(scene.children, true);
    
    // Process hits
    if (intersects.length > 0) {
      // Find the first hit that isn't the player's weapon model
      let hit = null;
      for (let i = 0; i < intersects.length; i++) {
        let parent = intersects[i].object;
        let isWeaponModel = false;
        while (parent) {
          if (parent.name === 'weapon-model') {
            isWeaponModel = true;
            break;
          }
          parent = parent.parent;
        }
        if (!isWeaponModel) {
          hit = intersects[i];
          break;
        }
      }

      if (hit) {
        const hitPoint = hit.point;
        
        // Spawn hit sparks
        if (sparksRef && sparksRef.current) {
          sparksRef.current.trigger(hitPoint);
        }

        // Check if hit object belongs to an active drone
        let obj = hit.object;
        let hitDroneId = null;
        let isHeadshot = false;

        // Traverse upwards to see if it belongs to a drone
        while (obj) {
          if (obj.userData && obj.userData.droneId) {
            hitDroneId = obj.userData.droneId;
            // Check if we hit the head sphere mesh
            if (hit.object.name === 'drone-head') {
              isHeadshot = true;
            }
            break;
          }
          obj = obj.parent;
        }

        if (hitDroneId) {
          // Register hit on drone
          let damage = activeWeapon === 'sniper' ? 100 : activeWeapon === 'pistol' ? 35 : 22;
          if (isHeadshot) {
            damage *= 2; // double damage for headshots!
          }
          
          registerHit(hitDroneId, damage, isHeadshot, hitPoint);
        }
      }
    }
  };

  // Handle reload sequence
  const handleReload = () => {
    if (isReloading || ammo === maxAmmo) return;
    setIsReloading(true);
    audioSynth.playReload();

    // Reload duration (longer for sniper)
    const duration = activeWeapon === 'sniper' ? 2200 : activeWeapon === 'pistol' ? 1200 : 1500;
    setTimeout(() => {
      setAmmo(maxAmmo);
      setIsReloading(false);
    }, duration);
  };

  // Custom Axis-Aligned Bounding Box (AABB) collision checks against static arena colliders
  const checkCollision = (px, pz, radius) => {
    for (const col of ARENA_COLLIDERS) {
      const halfW = col.w / 2;
      const halfD = col.d / 2;
      // Bounding box dimensions
      const minX = col.x - halfW - radius;
      const maxX = col.x + halfW + radius;
      const minZ = col.z - halfD - radius;
      const maxZ = col.z + halfD + radius;

      if (px > minX && px < maxX && pz > minZ && pz < maxZ) {
        return true; // Collision detected!
      }
    }
    return false;
  };

  useFrame((state, delta) => {
    // Limit delta time during lags
    const d = Math.min(delta, 0.1);

    if (!controlsRef.current || !controlsRef.current.isLocked) return;

    // 1. HEIGHT LERPING (Crouch vs Stand)
    const targetHeight = isCrouched.current ? 0.9 : 1.6;
    currentHeight.current = THREE.MathUtils.lerp(currentHeight.current, targetHeight, 10 * d);
    camera.position.y = playerPos.current.y + currentHeight.current - 1.6; // adjusting camera height

    // 2. GRAVITY & JUMPING
    if (!isGrounded.current) {
      velocity.current.y -= GRAVITY * d;
      playerPos.current.y += velocity.current.y * d;

      // Floor boundary
      if (playerPos.current.y <= 1.6) {
        playerPos.current.y = 1.6;
        velocity.current.y = 0;
        isGrounded.current = true;
      }
    }

    // 3. DIRECTIONAL MOVEMENT CALCS
    const speedMultiplier = isCrouched.current 
      ? CROUCH_MULTIPLIER 
      : keys.current.shift ? SPRINT_MULTIPLIER : 1;
    const speed = WALK_SPEED * speedMultiplier;

    // Calculate directions relative to camera look
    const frontVector = new THREE.Vector3(0, 0, (keys.current.s ? 1 : 0) - (keys.current.w ? 1 : 0));
    const sideVector = new THREE.Vector3((keys.current.d ? 1 : 0) - (keys.current.a ? 1 : 0), 0, 0);
    const direction = new THREE.Vector3()
      .subVectors(frontVector, sideVector)
      .normalize()
      .multiplyScalar(speed)
      .applyEuler(camera.rotation); // Align direction with camera angle

    // Do not move player along Y axis with WASD keys (lock player to ground grid)
    velocity.current.x = direction.x;
    velocity.current.z = direction.z;

    // 4. AABB COLLISION SLIDING (separate checking for X and Z axes)
    const nextX = playerPos.current.x + velocity.current.x * d;
    const nextZ = playerPos.current.z + velocity.current.z * d;

    if (!checkCollision(nextX, playerPos.current.z, PLAYER_RADIUS)) {
      playerPos.current.x = nextX;
    }
    if (!checkCollision(playerPos.current.x, nextZ, PLAYER_RADIUS)) {
      playerPos.current.z = nextZ;
    }

    // Sync camera XZ coordinate to player
    camera.position.x = playerPos.current.x;
    camera.position.z = playerPos.current.z;

    // Report location and angle for minimap HUD
    if (onPlayerMove) {
      onPlayerMove({ x: playerPos.current.x, z: playerPos.current.z });
    }
    if (onPlayerRotate) {
      onPlayerRotate(camera.rotation.y);
    }

    // 5. ADS CAMERA FOV LERP
    let targetFov = 75; // Standard FOV
    if (isAiming) {
      targetFov = activeWeapon === 'sniper' ? 12 : activeWeapon === 'pistol' ? 55 : 38;
    }
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 12 * d);
    camera.updateProjectionMatrix();

    // 6. WEAPON POSING & SWAY
    if (weaponGroupRef.current) {
      // Weapon Sway based on speed
      const time = state.clock.getElapsedTime();
      const isMoving = keys.current.w || keys.current.a || keys.current.s || keys.current.d;
      let swayX = 0;
      let swayY = 0;

      if (isMoving && isGrounded.current) {
        const bobSpeed = keys.current.shift ? 12 : 8;
        const bobAmountX = keys.current.shift ? 0.05 : 0.03;
        const bobAmountY = keys.current.shift ? 0.04 : 0.02;
        
        swayX = Math.sin(time * bobSpeed) * bobAmountX;
        swayY = Math.abs(Math.cos(time * bobSpeed)) * bobAmountY;
      }

      // Smoothly recover recoil
      recoilOffset.current.z = THREE.MathUtils.lerp(recoilOffset.current.z, 0, 10 * d);
      recoilRotation.current.x = THREE.MathUtils.lerp(recoilRotation.current.x, 0, 8 * d);

      // Positioning Weapon (Right-side standard, Center-screen if Aiming/ADS)
      let targetPosX = isAiming ? 0 : 0.28;
      let targetPosY = isAiming ? -0.17 : -0.28;
      let targetPosZ = isAiming ? -0.35 : -0.45;

      // Crouch height offset weapon pose
      if (isCrouched.current) {
        targetPosY += 0.03;
      }

      // Incorporate recoil offset
      const posX = THREE.MathUtils.lerp(weaponGroupRef.current.position.x, targetPosX + swayX, 15 * d);
      const posY = THREE.MathUtils.lerp(weaponGroupRef.current.position.y, targetPosY + swayY, 15 * d);
      const posZ = THREE.MathUtils.lerp(weaponGroupRef.current.position.z, targetPosZ + recoilOffset.current.z, 15 * d);

      weaponGroupRef.current.position.set(posX, posY, posZ);

      // Apply recoil rotation (kick back rotation)
      const rotX = THREE.MathUtils.lerp(weaponGroupRef.current.rotation.x, recoilRotation.current.x, 15 * d);
      const rotY = THREE.MathUtils.lerp(weaponGroupRef.current.rotation.y, isAiming ? 0 : -0.05, 15 * d);
      const rotZ = THREE.MathUtils.lerp(weaponGroupRef.current.rotation.z, 0, 15 * d);

      weaponGroupRef.current.rotation.set(rotX, rotY, rotZ);
    }
  });

  return (
    <>
      <PointerLockControls ref={controlsRef} />
      
      {/* Attached Weapon Group (Attached to Camera view, so matches rotation) */}
      <group name="weapon-view" position={[0, 0, 0]}>
        <group ref={weaponGroupRef}>
          <Weapon activeWeapon={activeWeapon} isReloading={isReloading} ammo={ammo} />
        </group>
      </group>
    </>
  );
}
