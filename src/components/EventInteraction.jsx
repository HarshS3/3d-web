import React, { useRef, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import * as THREE from 'three'
  
/**
 * EventInteraction Component - Detects player proximity to events
 * 
 * This component:
 * 1. Monitors distance between player and each Event object
 * 2. Shows "Press E to Enter" when close enough
 * 3. Triggers event modal when E is pressed
 * 
 * Props:
 * - playerArmature: Player Object3D (we read its world position)
 * - event1, event2, event3, event4: References to Event objects from GLB
 * - onEventNearby: Callback when player is near an event (receives event name)
 * - onEventInteraction: Callback when player presses E near an event
 */
function EventInteraction({ playerArmature, event1, event2, event3, event4, onEventNearby, onEventInteraction }) {
  // Interaction radius (units). Keep this small so you must be close to the marker.
  const interactionDistance = 3.0
  
  // Current nearby event (null if none)
  const [nearbyEvent, setNearbyEvent] = useState(null)
  const nearbyEventRef = useRef(null)

  const boxRef = useRef(new THREE.Box3())
  const tmpVecRef = useRef(new THREE.Vector3())
  const tmpPivotRef = useRef(new THREE.Vector3())
  const tmpMeshPosRef = useRef(new THREE.Vector3())
  const tmpSizeRef = useRef(new THREE.Vector3())

  const boxesByEventRef = useRef({
    Event_1: new THREE.Box3(),
    Event_2: new THREE.Box3(),
    Event_3: new THREE.Box3(),
    Event_4: new THREE.Box3(),
  })
  
  // Event names mapping
  const eventNames = {
    Event_1: 'Coders Hunt',
    Event_2: 'BidWars',
    Event_3: 'CP Event',
    Event_4: 'Borderland'
  }

  const isDev = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV
  
  const getEventBox = (obj, outBox) => {
    if (!obj || !outBox) return null

    outBox.makeEmpty()
    let hasMesh = false

    obj.traverse((child) => {
      if (!child.isMesh) return
      if (!child.geometry) return
      hasMesh = true
      child.updateWorldMatrix(true, false)
      outBox.expandByObject(child)
    })

    if (hasMesh && !outBox.isEmpty()) return outBox

    // Fallback: tiny box around pivot.
    const pivot = tmpPivotRef.current
    obj.getWorldPosition(pivot)
    outBox.setFromCenterAndSize(pivot, new THREE.Vector3(0.75, 0.75, 0.75))
    return outBox
  }

  // Dev-only marker meshes to visualize computed centers.
  const markerGroupRefs = useRef({})
  const playerMarkerRef = useRef(null)
  const devMarkers = useMemo(() => {
    if (!isDev) return null
    return [
      { key: 'Event_1', obj: event1, color: '#00d1ff' },
      { key: 'Event_2', obj: event2, color: '#ffd400' },
      { key: 'Event_3', obj: event3, color: '#ff4d4d' },
      { key: 'Event_4', obj: event4, color: '#66ff66' },
    ]
  }, [isDev, event1, event2, event3, event4])
  
  // Check proximity to events each frame
  useFrame((state, delta) => {
    if (!playerArmature) {
      flushSync(() => setNearbyEvent(null))
      return
    }

    const playerPos = tmpVecRef.current
    playerArmature.getWorldPosition(playerPos)

    if (isDev && playerMarkerRef.current) {
      playerMarkerRef.current.position.copy(playerPos)
    }
    
    // Check distance to each event
    const events = [
      { obj: event1, name: 'Event_1' },
      { obj: event2, name: 'Event_2' },
      { obj: event3, name: 'Event_3' },
      { obj: event4, name: 'Event_4' }
    ]
    
    const candidates = []
    
    for (const event of events) {
      if (!event.obj) continue
      
      const box = boxesByEventRef.current[event.name] || boxRef.current
      const eventBox = getEventBox(event.obj, box)
      if (!eventBox) continue

      // Use the event box center as the interaction anchor (matches the marker).
      const center = tmpVecRef.current
      eventBox.getCenter(center)

      const radius = interactionDistance

      // Dev marker: show box center.
      if (isDev) {
        const markerGroup = markerGroupRefs.current[event.name]
        if (markerGroup) markerGroup.position.copy(center)
      }

      // Distance to anchor in XZ plane.
      const dx = playerPos.x - center.x
      const dz = playerPos.z - center.z
      const distanceSq = dx * dx + dz * dz

      candidates.push({ name: event.name, distanceSq, center: center.clone(), radius })
    }

    // Choose the nearest candidate inside the radius.
    let next = null
    let bestSq = Infinity
    for (const c of candidates) {
      const rSq = c.radius * c.radius
      if (c.distanceSq <= rSq && c.distanceSq < bestSq) {
        bestSq = c.distanceSq
        next = c.name
      }
    }

    if (isDev) {
      // Expose realtime debug info without spamming the console.
      window.__eventDebug = {
        interactionDistance,
        current: nearbyEventRef.current,
        next,
        player: { x: playerPos.x, y: playerPos.y, z: playerPos.z },
      }
    }
    
    // Update nearby event state
    if (next !== nearbyEventRef.current) {
      nearbyEventRef.current = next
      flushSync(() => setNearbyEvent(next))
      
      // Notify parent component
      if (onEventNearby) {
        onEventNearby(next ? eventNames[next] : null)
      }
    }
  })
  
  // Listen for E key press
  useEffect(() => {
    const handleKeyPress = (event) => {
      if (event.key.toLowerCase() === 'e' && nearbyEvent) {
        // Player pressed E near an event
        if (onEventInteraction) {
          onEventInteraction(nearbyEvent, eventNames[nearbyEvent])
        }
      }
    }
    
    window.addEventListener('keydown', handleKeyPress)
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress)
    }
  }, [nearbyEvent, onEventInteraction])
  
  if (!isDev || !devMarkers) return null

  return (
    <group>
      {/* Dev: show where the player actually is */}
      <group ref={playerMarkerRef}>
        <mesh>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshBasicMaterial color="#ff00ff" />
        </mesh>
        <Billboard>
          <Text
            position={[0, 0.9, 0]}
            fontSize={0.32}
            color="#ff00ff"
            anchorX="center"
            anchorY="middle"
          >
            PLAYER
          </Text>
        </Billboard>
      </group>

      {devMarkers.map((m) => (
        <group key={m.key}>
          <group
            ref={(el) => {
              if (el) markerGroupRefs.current[m.key] = el
            }}
          >
            <mesh scale={nearbyEvent === m.key ? 1.6 : 1}>
              <sphereGeometry args={[0.25, 16, 16]} />
              <meshBasicMaterial color={m.color} />
            </mesh>
            <Billboard>
              <Text
                position={[0, 1.0, 0]}
                fontSize={0.35}
                color={m.color}
                anchorX="center"
                anchorY="middle"
              >
                {eventNames[m.key]}
              </Text>
            </Billboard>
          </group>
        </group>
      ))}
    </group>
  )
}

export default EventInteraction
