import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * ClickToMoveController
 *
 * Right-click sets a ground destination for the player.
 * This avoids conflicting with left-click pointer-lock for mouse look.
 *
 * Props:
 * - ground: Object3D to raycast against (recommended)
 * - moveTargetRef: ref whose .current is either null or a THREE.Vector3 destination
 * - lookRef: optional ref; if provided we don't care whether it's locked (right-click still works)
 */
function ClickToMoveController({ ground, moveTargetRef }) {
  const { camera, gl } = useThree()

  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const mouse = useMemo(() => new THREE.Vector2(), [])
  const tmpPoint = useMemo(() => new THREE.Vector3(), [])
  const fallbackPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])

  useEffect(() => {
    const el = gl.domElement

    const onContextMenu = (e) => {
      // Prevent the browser context menu so right-click feels like an action.
      e.preventDefault()
    }

    const onMouseDown = (e) => {
      // Right mouse button only.
      if (e.button !== 2) return

      const rect = el.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)

      raycaster.setFromCamera(mouse, camera)

      if (ground) {
        const hits = raycaster.intersectObject(ground, true)
        if (hits && hits.length > 0) {
          moveTargetRef.current = hits[0].point.clone()
          return
        }
      }

      // Fallback: intersect an infinite plane at y=0.
      if (raycaster.ray.intersectPlane(fallbackPlane, tmpPoint)) {
        moveTargetRef.current = tmpPoint.clone()
      }
    }

    el.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('mousedown', onMouseDown)

    return () => {
      el.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('mousedown', onMouseDown)
    }
  }, [camera, gl, ground, moveTargetRef, mouse, raycaster, tmpPoint, fallbackPlane])

  return null
}

export default ClickToMoveController
