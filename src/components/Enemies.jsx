import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { audioSynth } from '../services/audio';

export default function Enemies({ drones, setDrones, onPlayerDamage, isGameActive, addDamagePopup }) {
  const { camera } = useThree();

  return (
    <group>
      {drones.map((drone) => (
        <Drone
          key={drone.id}
          drone={drone}
          setDrones={setDrones}
          camera={camera}
          onPlayerDamage={onPlayerDamage}
          isGameActive={isGameActive}
        />
      ))}
    </group>
  );
}

// Single Drone Component
function Drone({ drone, setDrones, camera, onPlayerDamage, isGameActive }) {
  const droneRef = useRef();
  const rotorRef1 = useRef();
  const rotorRef2 = useRef();
  
  // Laser state
  const [laserBeam, setLaserBeam] = useState(null); // { start: Vector3, end: Vector3 }
  const laserTimer = useRef(Math.random() * 2000 + 1000); // Random shoot offset

  useFrame((state, delta) => {
    if (!droneRef.current || !isGameActive) return;

    const d = Math.min(delta, 0.1);
    const time = state.clock.getElapsedTime();

    // 1. Hover motion (Sine wave bobbing)
    const bobOffset = Math.sin(time * 3 + drone.id.charCodeAt(0)) * 0.2;
    droneRef.current.position.y = drone.y + bobOffset;

    // 2. Patrol movement (Lerp between waypoints)
    const targetX = drone.waypoints[drone.currentWaypoint].x;
    const targetZ = drone.waypoints[drone.currentWaypoint].z;
    
    // Distance check
    const dx = targetX - droneRef.current.position.x;
    const dz = targetZ - droneRef.current.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 0.5) {
      // Switch waypoint
      setDrones(prev => prev.map(d => {
        if (d.id === drone.id) {
          const nextWp = (d.currentWaypoint + 1) % d.waypoints.length;
          return { ...d, currentWaypoint: nextWp };
        }
        return d;
      }));
    } else {
      // Move towards target waypoint
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const moveX = droneRef.current.position.x + dirX * drone.speed * d;
      const moveZ = droneRef.current.position.z + dirZ * drone.speed * d;
      
      // Update local values (so they persist in React state)
      drone.x = moveX;
      drone.z = moveZ;
      droneRef.current.position.x = moveX;
      droneRef.current.position.z = moveZ;
    }

    // 3. Look at Player
    const playerXZ = new THREE.Vector3(camera.position.x, droneRef.current.position.y, camera.position.z);
    droneRef.current.lookAt(playerXZ);

    // 4. Spin rotor blades
    if (rotorRef1.current) rotorRef1.current.rotation.y += 15 * d;
    if (rotorRef2.current) rotorRef2.current.rotation.y -= 15 * d;

    // 5. Fire lasers at player
    laserTimer.current -= d * 1000;
    if (laserTimer.current <= 0) {
      laserTimer.current = Math.random() * 1500 + 1500; // Reset timer 1.5 - 3.0s

      // Only shoot if player is within range (e.g. 35 units)
      const distToPlayer = droneRef.current.position.distanceTo(camera.position);
      if (distToPlayer < 38) {
        fireLaser(droneRef.current.position.clone(), camera.position.clone());
      }
    }
  });

  const fireLaser = (start, end) => {
    // Offset start from the drone's glowing core eye
    start.y += 0.25;

    // Laser visual beam triggers briefly
    setLaserBeam({ start, end });
    audioSynth.playClick(new (window.AudioContext || window.webkitAudioContext)(), 0, 400, 0.08); // laser click

    // Damage player
    onPlayerDamage(12); // Apply 12 damage

    // Fade out laser beam
    setTimeout(() => {
      setLaserBeam(null);
    }, 120);
  };

  const percentHealth = Math.max(0, (drone.hp / drone.maxHp) * 100);

  return (
    <group ref={droneRef} position={[drone.x, drone.y, drone.z]} userData={{ droneId: drone.id }}>
      {/* 3D DRONE MESH */}
      
      {/* Outer Hexagonal Body Frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.5, 1.2]} />
        <meshStandardMaterial color="#1f232b" roughness={0.5} metalness={0.8} />
      </mesh>

      {/* Glowing Central Red Eye */}
      <mesh position={[0, 0, 0.56]}>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshBasicMaterial color="#ff3b30" />
      </mesh>
      <pointLight position={[0, 0, 0.6]} color="#ff3b30" intensity={1.5} distance={5} />

      {/* Rotors Arm Left */}
      <mesh position={[-0.8, 0.2, 0]} castShadow>
        <boxGeometry args={[0.5, 0.08, 0.15]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      {/* Rotor Blade 1 */}
      <group ref={rotorRef1} position={[-1.0, 0.26, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.04]} />
          <meshStandardMaterial color="#00f0ff" />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.8, 0.01, 0.06]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>

      {/* Rotors Arm Right */}
      <mesh position={[0.8, 0.2, 0]} castShadow>
        <boxGeometry args={[0.5, 0.08, 0.15]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      {/* Rotor Blade 2 */}
      <group ref={rotorRef2} position={[1.0, 0.26, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.04]} />
          <meshStandardMaterial color="#00f0ff" />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.8, 0.01, 0.06]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>

      {/* Top Head Sphere (named for Raycast headshot detection!) */}
      <mesh name="drone-head" position={[0, 0.45, 0]} castShadow>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#ffcc00" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Floating high-tech HUD Healthbar above drone */}
      <Html position={[0, 1.1, 0]} center distanceFactor={12}>
        <div style={{
          width: '50px',
          height: '4px',
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          borderRadius: '2px',
          overflow: 'hidden',
          display: 'flex'
        }}>
          <div style={{
            width: `${percentHealth}%`,
            height: '100%',
            backgroundColor: percentHealth > 40 ? '#34c759' : '#ff3b30',
            transition: 'width 0.1s ease'
          }} />
        </div>
      </Html>

      {/* LASER BEAM RENDERER */}
      {laserBeam && (
        <Html position={[0, 0, 0]}>
          {/* Custom absolute laser beam lines generated dynamically using standard WebGL or Canvas lines. 
              But for simpler R3F layout, we can render a thin 3D cylinders lines! Let's do a 3D cylinders laser link! */}
          <LaserLine start={laserBeam.start} end={laserBeam.end} />
        </Html>
      )}
    </group>
  );
}

// 3D Cylindrical Laser Beam connector
function LaserLine({ start, end }) {
  const lineRef = useRef();

  useFrame(() => {
    if (!lineRef.current) return;
    
    // Calculate distance and midpoint between start and end
    const distance = start.distanceTo(end);
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    lineRef.current.position.copy(midpoint);
    lineRef.current.scale.set(1, distance, 1);
    
    // Rotate cylinder to point from start to end
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction);
    lineRef.current.setRotationFromQuaternion(quaternion);
  });

  return (
    <mesh ref={lineRef}>
      <cylinderGeometry args={[0.03, 0.03, 1, 6]} />
      <meshBasicMaterial color="#ff3b30" toneMapped={false} />
    </mesh>
  );
}
