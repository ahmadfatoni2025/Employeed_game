import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';

// Bounding box colliders array to export for player & bullet collisions
// Format: { x, y, z, w, h, d } (width along X, height along Y, depth along Z)
export const ARENA_COLLIDERS = [
  // Outer boundaries (to prevent falling off)
  { x: 0, y: 5, z: -50, w: 100, h: 10, d: 2 },  // North wall
  { x: 0, y: 5, z: 50, w: 100, h: 10, d: 2 },   // South wall
  { x: -50, y: 5, z: 0, w: 2, h: 10, d: 100 },  // West wall
  { x: 50, y: 5, z: 0, w: 2, h: 10, d: 100 },   // East wall

  // Center Block
  { x: 0, y: 3, z: 0, w: 12, h: 6, d: 12 },

  // Shipping Containers
  { x: -20, y: 2.5, z: -20, w: 6, h: 5, d: 14 }, // Green container
  { x: 25, y: 2.5, z: -15, w: 14, h: 5, d: 6 },  // Orange container
  { x: -25, y: 2.5, z: 15, w: 14, h: 5, d: 6 },  // Blue container
  { x: 18, y: 2.5, z: 22, w: 6, h: 5, d: 12 },   // Yellow container

  // Watchtowers (solid columns/bases)
  { x: -40, y: 4, z: -40, w: 4, h: 8, d: 4 },
  { x: 40, y: 4, z: -40, w: 4, h: 8, d: 4 },
  { x: -40, y: 4, z: 40, w: 4, h: 8, d: 4 },
  { x: 40, y: 4, z: 40, w: 4, h: 8, d: 4 },

  // Mid-field Concrete Barriers
  { x: -10, y: 1.5, z: -5, w: 1.5, h: 3, d: 6 },
  { x: 10, y: 1.5, z: 5, w: 1.5, h: 3, d: 6 },
  { x: 0, y: 1.5, z: -25, w: 8, h: 3, d: 1.5 },
  { x: 0, y: 1.5, z: 25, w: 8, h: 3, d: 1.5 },
];

// Instanced barrel coordinates (which are also solid obstacles)
export const BARREL_POSITIONS = [
  { x: -8, y: 1, z: -3 },
  { x: -7, y: 1, z: -4.5 },
  { x: -8.5, y: 1, z: -4.5 },
  { x: 7, y: 1, z: 3.5 },
  { x: 8, y: 1, z: 2.5 },
  { x: 20, y: 1, z: -25 },
  { x: 21.5, y: 1, z: -24.5 },
  { x: -22, y: 1, z: -30 },
  { x: -20, y: 1, z: -31 },
  { x: -30, y: 1, z: 5 },
  { x: -31, y: 1, z: 3.5 },
  { x: 30, y: 1, z: 10 },
  { x: 31, y: 1, z: 8.5 }
];

// Add barrel positions to colliders
BARREL_POSITIONS.forEach((pos, idx) => {
  ARENA_COLLIDERS.push({
    x: pos.x,
    y: pos.y,
    z: pos.z,
    w: 1.2,
    h: 2,
    d: 1.2,
    id: `barrel_${idx}`
  });
});

export default function Arena() {
  const barrelRef = useRef();

  // Create instanced barrels for efficiency
  useMemo(() => {
    // Wait until the mesh has mounted to apply positions
    setTimeout(() => {
      if (!barrelRef.current) return;
      const dummy = new THREE.Object3D();
      BARREL_POSITIONS.forEach((pos, i) => {
        dummy.position.set(pos.x, 0, pos.z);
        dummy.updateMatrix();
        barrelRef.current.setMatrixAt(i, dummy.matrix);
      });
      barrelRef.current.instanceMatrix.needsUpdate = true;
    }, 50);
  }, []);

  return (
    <group>
      {/* 1. ATMOSPHERE & LIGHTING */}
      <ambientLight intensity={0.15} />
      
      {/* Dynamic Sun/Moon Spotlight creating shadows */}
      <directionalLight
        castShadow
        position={[20, 40, 20]}
        intensity={0.6}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={150}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
      />

      {/* Cyberpunk accent lights (glow towers) */}
      <pointLight position={[-40, 6, -40]} intensity={1.5} color="#00f0ff" distance={25} />
      <pointLight position={[40, 6, 40]} intensity={1.5} color="#ff6c00" distance={25} />
      <pointLight position={[0, 6, 0]} intensity={1.2} color="#00f0ff" distance={20} />

      {/* 2. GROUND FLOOR WITH GRIDS */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial 
          color="#0d0f13" 
          roughness={0.8}
          metalness={0.7}
        />
      </mesh>

      {/* Decorative metal ground panels */}
      <gridHelper args={[100, 50, '#00f0ff', '#1a222a']} position={[0, 0.01, 0]} />

      {/* Outer borders / Glowing grid wall outlines */}
      <mesh position={[0, 0.05, -50]}>
        <boxGeometry args={[100, 0.1, 0.2]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>
      <mesh position={[0, 0.05, 50]}>
        <boxGeometry args={[100, 0.1, 0.2]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>
      <mesh position={[-50, 0.05, 0]}>
        <boxGeometry args={[0.2, 0.1, 100]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>
      <mesh position={[50, 0.05, 0]}>
        <boxGeometry args={[0.2, 0.1, 100]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* 3. CONTAINERS & STRUCTURES */}
      {/* Central block */}
      <mesh position={[0, 3, 0]} castShadow receiveShadow>
        <boxGeometry args={[12, 6, 12]} />
        <meshStandardMaterial color="#1a202c" roughness={0.5} metalness={0.8} />
      </mesh>
      {/* Central glowing reactor core */}
      <mesh position={[0, 6.2, 0]}>
        <cylinderGeometry args={[2, 2, 0.4, 16]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* Shipping Containers */}
      {/* Green */}
      <mesh position={[-20, 2.5, -20]} castShadow receiveShadow>
        <boxGeometry args={[6, 5, 14]} />
        <meshStandardMaterial color="#2d3a30" roughness={0.7} metalness={0.5} />
      </mesh>
      {/* Orange */}
      <mesh position={[25, 2.5, -15]} castShadow receiveShadow>
        <boxGeometry args={[14, 5, 6]} />
        <meshStandardMaterial color="#3d2c20" roughness={0.7} metalness={0.5} />
      </mesh>
      {/* Blue */}
      <mesh position={[-25, 2.5, 15]} castShadow receiveShadow>
        <boxGeometry args={[14, 5, 6]} />
        <meshStandardMaterial color="#202d3d" roughness={0.7} metalness={0.5} />
      </mesh>
      {/* Yellow */}
      <mesh position={[18, 2.5, 22]} castShadow receiveShadow>
        <boxGeometry args={[6, 5, 12]} />
        <meshStandardMaterial color="#3d3720" roughness={0.7} metalness={0.5} />
      </mesh>

      {/* 4. CONCRETE DIVIDERS */}
      <mesh position={[-10, 1.5, -5]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 3, 6]} />
        <meshStandardMaterial color="#4a5568" roughness={0.9} />
      </mesh>
      <mesh position={[10, 1.5, 5]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 3, 6]} />
        <meshStandardMaterial color="#4a5568" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.5, -25]} castShadow receiveShadow>
        <boxGeometry args={[8, 3, 1.5]} />
        <meshStandardMaterial color="#4a5568" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.5, 25]} castShadow receiveShadow>
        <boxGeometry args={[8, 3, 1.5]} />
        <meshStandardMaterial color="#4a5568" roughness={0.9} />
      </mesh>

      {/* 5. WATCHTOWERS with Level of Detail (LOD) / simple procedural models */}
      {/* Tower NE */}
      <Tower position={[40, 0, -40]} isGlowing={true} glowColor="#ff6c00" />
      {/* Tower NW */}
      <Tower position={[-40, 0, -40]} isGlowing={true} glowColor="#00f0ff" />
      {/* Tower SE */}
      <Tower position={[40, 0, 40]} isGlowing={false} />
      {/* Tower SW */}
      <Tower position={[-40, 0, 40]} isGlowing={false} />

      {/* 6. INSTANCED BARRELS (Efficiency optimization) */}
      <instancedMesh ref={barrelRef} args={[null, null, BARREL_POSITIONS.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.6, 2, 12]} />
        <meshStandardMaterial color="#1a202c" roughness={0.4} metalness={0.9} />
      </instancedMesh>
    </group>
  );
}

// Procedural Watchtower Mesh
function Tower({ position, isGlowing, glowColor = '#00f0ff' }) {
  return (
    <group position={position}>
      {/* Tower legs */}
      <mesh position={[-1.8, 4, -1.8]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 8]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>
      <mesh position={[1.8, 4, -1.8]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 8]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>
      <mesh position={[-1.8, 4, 1.8]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 8]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>
      <mesh position={[1.8, 4, 1.8]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 8]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>

      {/* Platform deck */}
      <mesh position={[0, 8, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.3, 4.4]} />
        <meshStandardMaterial color="#2d3748" metalness={0.7} />
      </mesh>

      {/* Guard rail */}
      <mesh position={[0, 8.6, -2]} castShadow>
        <boxGeometry args={[4.4, 1, 0.1]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>
      <mesh position={[0, 8.6, 2]} castShadow>
        <boxGeometry args={[4.4, 1, 0.1]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>
      <mesh position={[-2, 8.6, 0]} castShadow>
        <boxGeometry args={[0.1, 1, 4.4]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>
      <mesh position={[2, 8.6, 0]} castShadow>
        <boxGeometry args={[0.1, 1, 4.4]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} />
      </mesh>

      {/* Spotlight */}
      {isGlowing && (
        <group position={[0, 9.2, 0]}>
          <mesh>
            <sphereGeometry args={[0.4, 16, 16]} />
            <meshBasicMaterial color={glowColor} />
          </mesh>
          <spotLight
            position={[0, 0, 0]}
            target-position={[0, -9.2, 0]}
            color={glowColor}
            intensity={3.0}
            distance={40}
            angle={Math.PI / 4}
            penumbra={0.5}
            castShadow
          />
        </group>
      )}
    </group>
  );
}
