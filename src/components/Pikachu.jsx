import React, { useMemo, useLayoutEffect, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Pikachu
 *
 * Loads /pikachu.glb and returns a group that can be moved/rotated.
 *
 * Props:
 * - playerRef: ref to receive the THREE.Group
 * - feetOffsetRef: ref to receive a "feet" offset (local) so the model sits on the ground
 * - onLoaded: optional callback ({ object, feetOffset })
 * - targetHeight: desired model height in world units (default: 0.85)
 * - scaleMultiplier: optional extra multiplier (default: 1)
 */
function Pikachu({ playerRef, feetOffsetRef, onLoaded, targetHeight = 0.5, scaleMultiplier = 1 }) {
  const { scene } = useGLTF('/pikachu.glb')

  // Clone so we can safely modify transforms/materials without affecting cache.
  const cloned = useMemo(() => scene.clone(true), [scene])

  // Avoid re-running initialization due to unstable callback identities.
  const onLoadedRef = useRef(onLoaded)
  useLayoutEffect(() => {
    onLoadedRef.current = onLoaded
  }, [onLoaded])

  useLayoutEffect(() => {
    // Make sure world matrices are valid.
    cloned.updateMatrixWorld(true)

    // Auto-scale to a sane height in world units (helps with random GLB import scales).
    // IMPORTANT: measure from an unscaled state to prevent scale oscillation.
    cloned.scale.setScalar(1)
    cloned.updateMatrixWorld(true)

    const rawBox = new THREE.Box3().setFromObject(cloned)
    const rawSize = new THREE.Vector3()
    rawBox.getSize(rawSize)
    if (rawSize.y > 0) {
      const scale = (targetHeight / rawSize.y) * (Number.isFinite(scaleMultiplier) ? scaleMultiplier : 1)
      cloned.scale.setScalar(scale)
      cloned.updateMatrixWorld(true)
    }

    // Compute local bounding box to find "feet".
    const box = new THREE.Box3().setFromObject(cloned)
    const localFeetOffset = -box.min.y

    if (feetOffsetRef) feetOffsetRef.current = localFeetOffset
    if (playerRef) playerRef.current = cloned

    if (onLoadedRef.current) onLoadedRef.current({ object: cloned, feetOffset: localFeetOffset })

    // Enable shadows (nice, optional)
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
  }, [cloned, feetOffsetRef, playerRef, targetHeight, scaleMultiplier])

  return <primitive object={cloned} />
}

useGLTF.preload('/pikachu.glb')

export default Pikachu
