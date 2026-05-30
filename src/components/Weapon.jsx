import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Weapon({ activeWeapon, isReloading, ammo }) {
  const modelRef = useRef();
  const muzzleRef = useRef();

  // Muzzle flash visibility timer
  const [showMuzzle, setShowMuzzle] = useState(false);
  const prevAmmo = useRef(ammo);

  // Trigger muzzle flash on ammo decrement
  useEffect(() => {
    if (ammo < prevAmmo.current && ammo >= 0) {
      setShowMuzzle(true);
      const timer = setTimeout(() => setShowMuzzle(false), 50);
      return () => clearTimeout(timer);
    }
    prevAmmo.current = ammo;
  }, [ammo]);

  // Smooth reload swing animation
  useFrame((state, delta) => {
    if (!modelRef.current) return;
    
    const d = Math.min(delta, 0.1);

    if (isReloading) {
      // Rotate gun downwards and slide it back/down slightly
      modelRef.current.rotation.x = THREE.MathUtils.lerp(modelRef.current.rotation.x, -Math.PI / 3, 8 * d);
      modelRef.current.rotation.z = THREE.MathUtils.lerp(modelRef.current.rotation.z, -0.4, 8 * d);
      modelRef.current.position.y = THREE.MathUtils.lerp(modelRef.current.position.y, -0.15, 8 * d);
    } else {
      // Return to neutral position
      modelRef.current.rotation.x = THREE.MathUtils.lerp(modelRef.current.rotation.x, 0, 10 * d);
      modelRef.current.rotation.z = THREE.MathUtils.lerp(modelRef.current.rotation.z, 0, 10 * d);
      modelRef.current.position.y = THREE.MathUtils.lerp(modelRef.current.position.y, 0, 10 * d);
    }
  });

  return (
    <group ref={modelRef} name="weapon-model">
      {activeWeapon === 'm4' && <M4Carbine showMuzzle={showMuzzle} />}
      {activeWeapon === 'sniper' && <SniperRifle showMuzzle={showMuzzle} />}
      {activeWeapon === 'pistol' && <DesertEagle showMuzzle={showMuzzle} />}
    </group>
  );
}

// 1. M4 Carbine Procedural Model
function M4Carbine({ showMuzzle }) {
  return (
    <group position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
      {/* Upper receiver */}
      <mesh position={[0, 0.05, 0.05]} castShadow>
        <boxGeometry args={[0.04, 0.06, 0.28]} />
        <meshStandardMaterial color="#1a1c1e" roughness={0.6} metalness={0.7} />
      </mesh>

      {/* Handguard */}
      <mesh position={[0, 0.05, 0.22]} castShadow>
        <boxGeometry args={[0.045, 0.05, 0.16]} />
        <meshStandardMaterial color="#2d3033" roughness={0.8} metalness={0.5} />
      </mesh>

      {/* Barrel */}
      <mesh position={[0, 0.055, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.16]} />
        <meshStandardMaterial color="#0e0f10" roughness={0.4} metalness={0.9} />
      </mesh>

      {/* Magazine (angled slightly forward) */}
      <mesh position={[0, -0.07, 0.06]} rotation={[0.15, 0, 0]} castShadow>
        <boxGeometry args={[0.032, 0.12, 0.06]} />
        <meshStandardMaterial color="#121314" roughness={0.6} metalness={0.8} />
      </mesh>

      {/* Scope mount & Red dot sight */}
      <mesh position={[0, 0.1, 0.02]} castShadow>
        <boxGeometry args={[0.02, 0.03, 0.08]} />
        <meshStandardMaterial color="#1a1c1e" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.12, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.06]} />
        <meshStandardMaterial color="#2d3033" roughness={0.5} metalness={0.8} />
      </mesh>
      {/* Red Dot lens color */}
      <mesh position={[0, 0.12, 0.051]} rotation={[Math.PI / 2, 0, 0]}>
        <diskGeometry args={[0.013, 16]} />
        <meshBasicMaterial color="#ff3b30" />
      </mesh>

      {/* Stock (Tactical retractable stock) */}
      <mesh position={[0, 0.04, -0.16]} castShadow>
        <boxGeometry args={[0.038, 0.07, 0.15]} />
        <meshStandardMaterial color="#2d3033" roughness={0.85} />
      </mesh>

      {/* Grip */}
      <mesh position={[0, -0.06, -0.04]} rotation={[-0.3, 0, 0]} castShadow>
        <boxGeometry args={[0.035, 0.08, 0.035]} />
        <meshStandardMaterial color="#2d3033" roughness={0.9} />
      </mesh>

      {/* MUZZLE FLASH */}
      {showMuzzle && (
        <group position={[0, 0.055, 0.45]}>
          <mesh>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#ffcc00" toneMapped={false} />
          </mesh>
          <pointLight color="#ffcc00" intensity={4} distance={4} />
        </group>
      )}
    </group>
  );
}

// 2. Sniper Rifle (L96 AWP Style)
function SniperRifle({ showMuzzle }) {
  return (
    <group position={[0.02, -0.02, 0.05]} rotation={[0, Math.PI, 0]}>
      {/* Olive Green Body Stock */}
      <mesh position={[0, 0.02, 0.1]} castShadow>
        <boxGeometry args={[0.045, 0.08, 0.52]} />
        <meshStandardMaterial color="#3e4c3f" roughness={0.9} />
      </mesh>

      {/* Stock Cheek Rest */}
      <mesh position={[0, 0.04, -0.22]} castShadow>
        <boxGeometry args={[0.042, 0.07, 0.22]} />
        <meshStandardMaterial color="#3e4c3f" roughness={0.9} />
      </mesh>

      {/* Heavy Barrel */}
      <mesh position={[0, 0.045, 0.52]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.012, 0.45]} />
        <meshStandardMaterial color="#212224" roughness={0.4} metalness={0.9} />
      </mesh>

      {/* Muzzle Brake */}
      <mesh position={[0, 0.045, 0.76]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.05]} />
        <meshStandardMaterial color="#121314" roughness={0.5} />
      </mesh>

      {/* Large Sniper Scope */}
      <group position={[0, 0.12, 0.1]}>
        {/* Scope Body */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.018, 0.22]} />
          <meshStandardMaterial color="#1a1c1e" roughness={0.5} metalness={0.7} />
        </mesh>
        {/* Scope Lens (front) */}
        <mesh position={[0, 0, 0.111]} rotation={[Math.PI / 2, 0, 0]}>
          <diskGeometry args={[0.018, 16]} />
          <meshBasicMaterial color="#00f0ff" opacity={0.7} transparent />
        </mesh>
        {/* Scope Mounts */}
        <mesh position={[0, -0.04, -0.06]} castShadow>
          <boxGeometry args={[0.015, 0.04, 0.02]} />
          <meshStandardMaterial color="#1a1c1e" />
        </mesh>
        <mesh position={[0, -0.04, 0.06]} castShadow>
          <boxGeometry args={[0.015, 0.04, 0.02]} />
          <meshStandardMaterial color="#1a1c1e" />
        </mesh>
      </group>

      {/* Bolt Handle */}
      <mesh position={[0.03, 0.06, -0.05]} rotation={[0, 0, Math.PI / 3]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.08]} />
        <meshStandardMaterial color="#2d3033" metalness={0.8} />
      </mesh>

      {/* Magazine Box */}
      <mesh position={[0, -0.05, 0.2]} castShadow>
        <boxGeometry args={[0.03, 0.07, 0.07]} />
        <meshStandardMaterial color="#1a1c1e" roughness={0.7} />
      </mesh>

      {/* MUZZLE FLASH */}
      {showMuzzle && (
        <group position={[0, 0.045, 0.8]}>
          <mesh>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#ff6c00" toneMapped={false} />
          </mesh>
          <pointLight color="#ff6c00" intensity={6} distance={6} />
        </group>
      )}
    </group>
  );
}

// 3. Desert Eagle Procedural Model
function DesertEagle({ showMuzzle }) {
  return (
    <group position={[0.05, -0.03, 0.08]} rotation={[0, Math.PI, 0]}>
      {/* Slide / Top barrel block */}
      <mesh position={[0, 0.04, 0.05]} castShadow>
        <boxGeometry args={[0.036, 0.05, 0.22]} />
        <meshStandardMaterial color="#c0c5cc" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Frame Lower section */}
      <mesh position={[0, 0.01, 0.06]} castShadow>
        <boxGeometry args={[0.034, 0.02, 0.16]} />
        <meshStandardMaterial color="#c0c5cc" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Grip */}
      <mesh position={[0, -0.05, -0.01]} rotation={[-0.25, 0, 0]} castShadow>
        <boxGeometry args={[0.035, 0.1, 0.055]} />
        <meshStandardMaterial color="#1c1d1f" roughness={0.95} metalness={0.1} />
      </mesh>

      {/* Trigger Guard */}
      <mesh position={[0, -0.005, 0.06]} castShadow>
        <boxGeometry args={[0.025, 0.03, 0.04]} />
        <meshStandardMaterial color="#c0c5cc" roughness={0.3} />
      </mesh>

      {/* Laser sight attachment (Underbarrel cyan pointer) */}
      <mesh position={[0, -0.01, 0.12]} castShadow>
        <boxGeometry args={[0.02, 0.02, 0.04]} />
        <meshStandardMaterial color="#1c1d1f" />
      </mesh>
      <mesh position={[0, -0.01, 0.14]}>
        <sphereGeometry args={[0.006, 8, 8]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* MUZZLE FLASH */}
      {showMuzzle && (
        <group position={[0, 0.04, 0.17]}>
          <mesh>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshBasicMaterial color="#ffcc00" toneMapped={false} />
          </mesh>
          <pointLight color="#ffcc00" intensity={3} distance={3} />
        </group>
      )}
    </group>
  );
}
