import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/**
 * Pointer-lock mouse look for R3F.
 *
 * - Click the canvas to lock pointer
 * - Mouse movement updates `lookRef.current.yaw/pitch`
 *
 * Props:
 * - lookRef: React ref with shape { yaw:number, pitch:number, isLocked:boolean }
 */
function MouseLookController({ lookRef }) {
  const { gl } = useThree()

  useEffect(() => {
    const element = gl.domElement
    if (!element) return

    // Ensure it can receive clicks.
    element.tabIndex = 0
    element.style.outline = 'none'

    const ensureLookRef = () => {
      if (!lookRef) return null
      if (!lookRef.current) {
        lookRef.current = { yaw: 0, pitch: -0.25, isLocked: false }
      }
      if (typeof lookRef.current.yaw !== 'number') lookRef.current.yaw = 0
      if (typeof lookRef.current.pitch !== 'number') lookRef.current.pitch = -0.25
      if (typeof lookRef.current.isLocked !== 'boolean') lookRef.current.isLocked = false
      return lookRef.current
    }

    const state = ensureLookRef()

    const onClick = () => {
      // Only request if not already locked.
      if (document.pointerLockElement !== element) {
        element.requestPointerLock?.()
        element.focus?.()
      }
    }

    const onPointerLockChange = () => {
      const refState = ensureLookRef()
      if (!refState) return
      refState.isLocked = document.pointerLockElement === element
    }

    const sensitivity = 0.002
    const minPitch = -1.1
    const maxPitch = 0.6

    const onMouseMove = (event) => {
      const refState = ensureLookRef()
      if (!refState) return
      if (!refState.isLocked) return

      // movementX/Y are deltas while pointer-locked.
      refState.yaw -= event.movementX * sensitivity
      refState.pitch -= event.movementY * sensitivity
      refState.pitch = clamp(refState.pitch, minPitch, maxPitch)
    }

    element.addEventListener('click', onClick)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('mousemove', onMouseMove)

    return () => {
      element.removeEventListener('click', onClick)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      document.removeEventListener('mousemove', onMouseMove)
    }
  }, [gl, lookRef])

  return null
}

export default MouseLookController
