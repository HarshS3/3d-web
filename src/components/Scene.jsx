import React, { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import * as THREE from 'three'
import { Environment, Stars } from '@react-three/drei'
import World from './World'
import PlayerController from './PlayerController'
import CameraController from './CameraController'
import EventInteraction from './EventInteraction'
import MouseLookController from './MouseLookController'
import ClickToMoveController from './ClickToMoveController'
import EventPortals from './EventPortals'
import PostProcessing from './PostProcessing'
import NeonGround from './NeonGround'
import UI from './UI'
import Pikachu from './Pikachu'

/**
 * Scene Component - Main 3D scene container
 * 
 * This component:
 * 1. Creates the Three.js Canvas
 * 2. Loads the GLB world
 * 3. Sets up player controller
 * 4. Sets up camera follow
 * 5. Handles event interactions
 * 6. Manages UI state
 * 
 * This is the central component that wires everything together.
 */
function Scene() {
  // Mouse look state is kept in a ref to avoid per-frame React re-renders.
  const lookRef = useRef({ yaw: 0, pitch: -0.25, isLocked: false })

  // Click-to-move target position (Vector3) stored in a ref to avoid re-renders.
  const moveTargetRef = useRef(null)

  // Pikachu as the controllable player (Object3D) + its feet offset.
  const [playerObject, setPlayerObject] = useState(null)
  const pikachuFeetOffsetRef = useRef(0)
  
  // State for scene objects (loaded from GLB)
  const [sceneData, setSceneData] = useState({
    playerArmature: null,
    ground: null,
    event1: null,
    event2: null,
    event3: null,
    event4: null,
    animations: []
  })
  
  // UI state
  const [nearbyEvent, setNearbyEvent] = useState(null) // Event name when nearby
  const [activeModal, setActiveModal] = useState(null) // Currently open modal
  
  // Handle scene loaded callback from World component
  const handleSceneLoaded = useCallback((data) => {
    // Hide the baked-in player from the world GLB; we use Pikachu instead.
    if (data?.playerArmature) data.playerArmature.visible = false

    setSceneData({
      playerArmature: data.playerArmature,
      ground: data.ground,
      event1: data.event1,
      event2: data.event2,
      event3: data.event3,
      event4: data.event4,
      animations: data.animations || []
    })
  }, [])

  const handlePikachuLoaded = useCallback(({ object, feetOffset }) => {
    pikachuFeetOffsetRef.current = feetOffset
    setPlayerObject(object)
  }, [])
  
  // Handle player position updates
  // (Player position/rotation are read from the armature directly)
  
  // Handle event nearby callback
  const handleEventNearby = (eventName) => {
    flushSync(() => setNearbyEvent(eventName))
  }
  
  // Handle event interaction
  const handleEventInteraction = (eventId, eventName) => {
    setActiveModal(eventName)
  }
  
  // Close modal
  const handleCloseModal = () => {
    setActiveModal(null)
  }
  
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* Three.js Canvas - Renders the 3D scene */}
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
        camera={{ position: [0, 5, 10], fov: 75 }}
        style={{ width: '100%', height: '100%' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#0b1020', 1)
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.2
          gl.outputColorSpace = THREE.SRGBColorSpace
        }}
        shadows
      >
        {/* Atmosphere */}
        <fog attach="fog" args={['#050814', 12, 85]} />
        <Stars radius={120} depth={55} count={1200} factor={3.0} saturation={0} fade speed={0.6} />

        {/* Basic lighting (neon-night balance) */}
        <ambientLight intensity={0.25} />
        <hemisphereLight args={['#4fe6ff', '#060814', 0.35]} />
        <directionalLight
          position={[5, 10, 5]}
          intensity={0.85}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        
        {/* Suspense allows us to show loading state while GLB loads */}
        <Suspense fallback={null}>
          {/* World - Loads and renders the GLB scene */}
          <World onSceneLoaded={handleSceneLoaded} />

          {/* Player model (Pikachu) */}
          <Pikachu
            onLoaded={handlePikachuLoaded}
          />

          {/* Ground visual upgrade (neon grid overlay) */}
          {sceneData.ground && <NeonGround ground={sceneData.ground} />}

          {/* Neon panels at events (also provides bright pixels for Bloom) */}
          <EventPortals
            event1={sceneData.event1}
            event2={sceneData.event2}
            event3={sceneData.event3}
            event4={sceneData.event4}
          />

          {/* Mouse Look - Pointer lock + yaw/pitch */}
          <MouseLookController lookRef={lookRef} />

          {/* Right-click to move to a ground point */}
          <ClickToMoveController
            ground={sceneData.ground}
            moveTargetRef={moveTargetRef}
          />
          
          {/* Player Controller - Handles movement and animations */}
          {playerObject && (
            <PlayerController
              playerArmature={playerObject}
              animations={[]}
              lookRef={lookRef}
              ground={sceneData.ground}
              moveTargetRef={moveTargetRef}
              feetOffset={pikachuFeetOffsetRef.current}
            />
          )}
          
          {/* Camera Controller - Makes camera follow player */}
          {playerObject && (
            <CameraController
              playerArmature={playerObject}
              lookRef={lookRef}
            />
          )}
          
          {/* Event Interaction - Detects proximity and handles interactions */}
          {playerObject && (
            <EventInteraction
              playerArmature={playerObject}
              event1={sceneData.event1}
              event2={sceneData.event2}
              event3={sceneData.event3}
              event4={sceneData.event4}
              onEventNearby={handleEventNearby}
              onEventInteraction={handleEventInteraction}
            />
          )}

          {/* HDRI-like lighting for richer reflections */}
          <Environment preset="night" />

          {/* Postprocessing (Bloom, etc.) */}
          <PostProcessing />
        </Suspense>
      </Canvas>
      
      {/* UI Overlay - Normal React DOM (not 3D), positioned on top of Canvas */}
      <UI
        nearbyEvent={nearbyEvent}
        activeModal={activeModal}
        onCloseModal={handleCloseModal}
      />
    </div>
  )
}

export default Scene
