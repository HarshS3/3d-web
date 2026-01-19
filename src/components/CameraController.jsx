import React, { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * CameraController Component - Third-person camera follow
 * 
 * This component makes the camera follow the player smoothly.
 * 
 * Features:
 * - Camera follows behind the player
 * - Slightly elevated angle (looking down at player)
 * - Smooth interpolation (lerp) for smooth movement
 * - Camera rotates with player
 * - Never clips through ground
 * - Never detaches from player
 * 
 * Props:
 * - playerArmature: Three.js Object3D for the player
 * - lookRef: Ref with { yaw, pitch, isLocked } (optional)
 */
function CameraController({ playerArmature, lookRef }) {
  const { camera } = useThree()
  
  // Fixed follow offset (camera position does not orbit with yaw/pitch)
  const distance = 8
  const baseHeight = 3
  const targetPosition = useRef(new THREE.Vector3())
  const currentPosition = useRef(new THREE.Vector3())
  
  // Lerp factor (0-1) - lower = smoother but slower
  const lerpFactor = 0.1
  
  // Minimum camera height to prevent clipping through ground
  const minCameraHeight = 2

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
  
  useFrame(() => {
    if (!playerArmature) return

    // Initialize current position once (prevents snapping from 0,0,0).
    if (currentPosition.current.lengthSq() === 0) {
      currentPosition.current.copy(camera.position)
    }

    const playerWorldPos = new THREE.Vector3()
    playerArmature.getWorldPosition(playerWorldPos)

    // Mouse look controls where the camera looks, not where it sits.
    const yaw = typeof lookRef?.current?.yaw === 'number' ? lookRef.current.yaw : playerArmature.rotation.y
    const pitch = typeof lookRef?.current?.pitch === 'number'
      ? clamp(lookRef.current.pitch, -1.1, 0.6)
      : -0.25
    
    // Fixed follow position behind the player in world space (behind is -Z).
    targetPosition.current.set(
      playerWorldPos.x,
      playerWorldPos.y + baseHeight,
      playerWorldPos.z - distance
    )
    
    // Ensure camera doesn't go below ground
    if (targetPosition.current.y < minCameraHeight) {
      targetPosition.current.y = minCameraHeight
    }
    
    // Smoothly interpolate camera position (lerp)
    currentPosition.current.lerp(targetPosition.current, lerpFactor)
    camera.position.copy(currentPosition.current)
    
    // Make camera look at player (with slight offset above ground)
    // Look direction derived from yaw/pitch.
    const cosPitch = Math.cos(pitch)
    const dir = new THREE.Vector3(
      Math.sin(yaw) * cosPitch,
      Math.sin(pitch),
      Math.cos(yaw) * cosPitch
    )
    const lookAtPosition = camera.position.clone().add(dir.multiplyScalar(10))
    camera.lookAt(lookAtPosition)
  })
  
  // This component doesn't render anything
  // It just controls the camera that's already in the Canvas
  return null
}

export default CameraController
