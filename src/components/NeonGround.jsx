import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const makeGridTexture = () => {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Base
  ctx.fillStyle = '#050814'
  ctx.fillRect(0, 0, size, size)

  // Subtle vignette/gradient
  const grd = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.15, size * 0.5, size * 0.5, size * 0.75)
  grd.addColorStop(0, 'rgba(0, 209, 255, 0.08)')
  grd.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grd
  ctx.fillRect(0, 0, size, size)

  // Minor grid lines
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(0, 209, 255, 0.10)'
  const minor = 32
  for (let x = 0; x <= size; x += minor) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, size)
    ctx.stroke()
  }
  for (let y = 0; y <= size; y += minor) {
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(size, y + 0.5)
    ctx.stroke()
  }

  // Major grid lines
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(0, 209, 255, 0.22)'
  const major = 128
  for (let x = 0; x <= size; x += major) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, size)
    ctx.stroke()
  }
  for (let y = 0; y <= size; y += major) {
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(size, y + 0.5)
    ctx.stroke()
  }

  // Accents (diagonal streaks)
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(255, 77, 255, 0.08)'
  for (let i = -size; i <= size; i += 220) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + size, size)
    ctx.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/**
 * NeonGround
 *
 * Visual upgrade for the floor: a thin emissive grid overlay slightly above the GLB Ground.
 * This gives a designed look and produces bright pixels for Bloom.
 */
function NeonGround({ ground, heightOffset = 0.02 }) {
  const texture = useMemo(() => makeGridTexture(), [])
  const textureRef = useRef(texture)

  const box = useMemo(() => {
    if (!ground) return null
    const b = new THREE.Box3()
    b.setFromObject(ground)
    return b
  }, [ground])

  const planeInfo = useMemo(() => {
    if (!box || box.isEmpty()) return null
    const size = new THREE.Vector3()
    box.getSize(size)
    const center = new THREE.Vector3()
    box.getCenter(center)

    // Some GLBs have tiny bounds; enforce a reasonable minimum.
    const width = Math.max(10, size.x)
    const depth = Math.max(10, size.z)

    // Place on top of the ground bounds to avoid clipping.
    const y = box.max.y + heightOffset

    // Texture repeat scaling: 1 tile per ~6 units.
    const repeatX = width / 6
    const repeatY = depth / 6

    return { width, depth, centerX: center.x, centerZ: center.z, y, repeatX, repeatY }
  }, [box, heightOffset])

  useEffect(() => {
    if (!planeInfo) return
    textureRef.current.repeat.set(planeInfo.repeatX, planeInfo.repeatY)
    textureRef.current.offset.set(0, 0)
  }, [planeInfo])

  useFrame((_, delta) => {
    // Subtle motion to make it feel alive.
    if (!textureRef.current) return
    textureRef.current.offset.y -= delta * 0.015
  })

  useEffect(() => {
    return () => {
      texture.dispose?.()
    }
  }, [texture])

  if (!planeInfo) return null

  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position={[planeInfo.centerX, planeInfo.y, planeInfo.centerZ]}
      receiveShadow
    >
      <planeGeometry args={[planeInfo.width, planeInfo.depth, 1, 1]} />
      <meshStandardMaterial
        map={texture}
        emissive={'#00d1ff'}
        emissiveMap={texture}
        emissiveIntensity={1.15}
        roughness={0.65}
        metalness={0.15}
      />
    </mesh>
  )
}

export default NeonGround
