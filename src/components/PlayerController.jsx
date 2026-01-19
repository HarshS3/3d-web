import React, { useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations } from '@react-three/drei'
import * as THREE from 'three'

/**
 * PlayerController Component - Third-person player movement and animations
 * 
 * This component handles:
 * 1. WASD keyboard input
 * 2. Moves the Player_Armature (NOT the mesh directly)
 * 3. Switches between Walk and Idle animations
 * 
 * Movement:
 * - W/S: Forward/backward (XZ plane only)
 * - A/D: Rotate left/right (Y-axis rotation)
 * 
 * Props:
 * - playerArmature: Reference to Player_Armature object from GLB
 * - animations: Animation clip array from GLB
 * - lookRef: Ref with { yaw, pitch, isLocked } (optional)
 * - ground: Ground Object3D/mesh used for raycast height (optional)
 * - moveTargetRef: Ref to a THREE.Vector3 destination for click-to-move (optional)
 */
function PlayerController({ playerArmature, animations, lookRef, ground, moveTargetRef, feetOffset = 0.0 }) {
  // Setup animations using useAnimations hook
  // This creates animation actions from the GLB animations
  const { actions, mixer } = useAnimations(animations, playerArmature)
  
  // Movement state
  const [moveState, setMoveState] = useState({
    forward: false,
    backward: false,
    left: false,
    right: false
  })
  
  // Movement speed (units per second)
  const moveSpeed = 3

  const raycasterRef = useRef(new THREE.Raycaster())
  const rayOriginRef = useRef(new THREE.Vector3())
  const downRef = useRef(new THREE.Vector3(0, -1, 0))
  
  // Current rotation (in radians)
  const rotationRef = useRef(0)

  const activeAnimRef = useRef(null)
  
  // If no armature, don't render anything
  if (!playerArmature) return null
  
  // Keyboard event handlers
  useEffect(() => {
    const handleKeyDown = (event) => {
      switch (event.key.toLowerCase()) {
        case 'w':
          setMoveState(prev => ({ ...prev, forward: true }))
          break
        case 's':
          setMoveState(prev => ({ ...prev, backward: true }))
          break
        case 'a':
          setMoveState(prev => ({ ...prev, left: true }))
          break
        case 'd':
          setMoveState(prev => ({ ...prev, right: true }))
          break
      }
    }
    
    const handleKeyUp = (event) => {
      switch (event.key.toLowerCase()) {
        case 'w':
          setMoveState(prev => ({ ...prev, forward: false }))
          break
        case 's':
          setMoveState(prev => ({ ...prev, backward: false }))
          break
        case 'a':
          setMoveState(prev => ({ ...prev, left: false }))
          break
        case 'd':
          setMoveState(prev => ({ ...prev, right: false }))
          break
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])
  
  // Animation switching is handled in the frame loop so ref-driven movement (click-to-move)
  // still triggers Walk/Idle without extra React state.
  
  // Update animations and movement each frame
  useFrame((state, delta) => {
    if (!playerArmature) return
    
    // Update animation mixer (required for animations to play)
    if (mixer) {
      mixer.update(delta)
    }
    
    const yaw = typeof lookRef?.current?.yaw === 'number'
      ? lookRef.current.yaw
      : rotationRef.current

    // WASD movement relative to camera/mouse yaw:
    // forward/back along (sin(yaw), cos(yaw)), strafe along (cos(yaw), -sin(yaw))
    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
    // Right-hand strafe vector (so D moves right, A moves left)
    const right = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw))

    const moveDir = new THREE.Vector3(0, 0, 0)
    if (moveState.forward) moveDir.add(forward)
    if (moveState.backward) moveDir.sub(forward)
    if (moveState.right) moveDir.add(right)
    if (moveState.left) moveDir.sub(right)

    const keysMoving = moveDir.lengthSq() > 0

    // Click-to-move: when no WASD input is active, move toward destination.
    if (!keysMoving && moveTargetRef?.current) {
      const target = moveTargetRef.current
      const dx = target.x - playerArmature.position.x
      const dz = target.z - playerArmature.position.z
      const distSq = dx * dx + dz * dz

      // Close enough: stop.
      if (distSq <= 0.2 * 0.2) {
        moveTargetRef.current = null
      } else {
        moveDir.set(dx, 0, dz).normalize()
      }
    }

    const isMovingNow = moveDir.lengthSq() > 0

    // Switch animations based on actual movement.
    if (isMovingNow) {
      if (activeAnimRef.current !== 'walk' && actions?.Anim_Walk) {
        if (actions.Anim_Idle) actions.Anim_Idle.fadeOut(0.2)
        actions.Anim_Walk.reset().fadeIn(0.2).play()
        activeAnimRef.current = 'walk'
      }
    } else {
      if (activeAnimRef.current !== 'idle' && actions?.Anim_Idle) {
        if (actions.Anim_Walk) actions.Anim_Walk.fadeOut(0.2)
        actions.Anim_Idle.reset().fadeIn(0.2).play()
        activeAnimRef.current = 'idle'
      }
    }

    if (isMovingNow) {
      moveDir.normalize()
      playerArmature.position.addScaledVector(moveDir, moveSpeed * delta)

      // Face movement direction while moving.
      rotationRef.current = Math.atan2(moveDir.x, moveDir.z)
      playerArmature.rotation.y = rotationRef.current
    }
    
    // Clamp Y to ground using raycast if available; otherwise clamp to 0.
    let groundY = 0
    if (ground) {
      const raycaster = raycasterRef.current
      rayOriginRef.current.set(
        playerArmature.position.x,
        playerArmature.position.y + 10,
        playerArmature.position.z
      )
      raycaster.set(rayOriginRef.current, downRef.current)
      const hits = raycaster.intersectObject(ground, true)
      if (hits && hits.length > 0) {
        groundY = hits[0].point.y
      }
    }

    // Keep feet above the surface (useful for models whose origin isn't at the feet).
    const desiredY = groundY + (typeof feetOffset === 'number' ? feetOffset : 0) + 0.02
    playerArmature.position.y = desiredY

    // Keep mouse yaw consistent if something else reads it.
    if (lookRef?.current) {
      lookRef.current.yaw = yaw
    }
    
  })
  
  // This component doesn't render anything visible
  // It just controls the playerArmature object that's already in the scene
  return null
}

export default PlayerController
