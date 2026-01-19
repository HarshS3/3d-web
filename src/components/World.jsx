import React, { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

/**
 * World Component - Loads and renders the entire GLB world
 * 
 * This component loads the GLB file once and provides access to:
 * - Ground mesh
 * - Event_1, Event_2, Event_3, Event_4 meshes
 * - Player_Armature with Player mesh child
 * - Animations array
 * 
 * Props:
 * - onSceneLoaded: Callback with scene data (objects + animations)
 */
function World({ onSceneLoaded }) {
  // Load the GLB file from the public folder
  // This returns: scene, nodes, materials, animations
  const { scene, nodes, animations } = useGLTF('/cubics-world-with-player.glb')

  // Optional replacement ground model (e.g. Pokemon tournament arena)
  const { scene: tournamentSceneRaw } = useGLTF('/ground.glb')

  // Clone so we can safely transform without mutating the cached GLTF scene.
  const tournamentScene = useMemo(() => {
    if (!tournamentSceneRaw) return null
    const cloned = tournamentSceneRaw.clone(true)
    cloned.traverse((obj) => {
      // Ensure everything can render/receive lighting like the main world.
      if (obj.isMesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
    return cloned
  }, [tournamentSceneRaw])
  
  // Preload the model for better performance
  React.useEffect(() => {
    useGLTF.preload('/cubics-world-with-player.glb')
    useGLTF.preload('/ground.glb')
  }, [])
  
  // Extract references to important objects from the loaded scene
  const sceneData = useMemo(() => {
    const findByExactOrIncludes = (root, name) => {
      if (!root) return null
      // Prefer GLTF nodes map when available.
      if (nodes && nodes[name]) return nodes[name]
      let found = null
      root.traverse((obj) => {
        if (found) return
        if (obj.name === name) found = obj
      })
      if (found) return found
      root.traverse((obj) => {
        if (found) return
        if (typeof obj.name === 'string' && obj.name.includes(name)) found = obj
      })
      return found
    }

    const findByRegex = (root, regex) => {
      if (!root) return null
      let found = null
      root.traverse((obj) => {
        if (found) return
        if (typeof obj.name === 'string' && regex.test(obj.name)) found = obj
      })
      return found
    }

    const playerArmature = findByExactOrIncludes(scene, 'Player_Armature')
    const worldGround = findByExactOrIncludes(scene, 'Ground')

    const findBestFloorMesh = (root) => {
      if (!root) return null

      // 1) Prefer named floor/ground meshes.
      const preferred = findByExactOrIncludes(root, 'Ground') || findByExactOrIncludes(root, 'Floor')
      if (preferred) return preferred

      // 2) Heuristic: choose mesh with biggest XZ footprint that isn't extremely tall.
      const tmpBox = new THREE.Box3()
      const tmpSize = new THREE.Vector3()
      let best = null
      let bestScore = -Infinity

      root.traverse((obj) => {
        if (!obj?.isMesh) return
        tmpBox.setFromObject(obj)
        if (tmpBox.isEmpty()) return
        tmpBox.getSize(tmpSize)

        const footprint = tmpSize.x * tmpSize.z
        const height = tmpSize.y
        const maxXZ = Math.max(tmpSize.x, tmpSize.z)

        // Penalize walls/very tall meshes.
        const tallPenalty = height > maxXZ * 0.35 ? 0.25 : 1.0

        // Prefer flatter + large footprint.
        const score = footprint * tallPenalty / Math.max(0.001, height)

        if (score > bestScore) {
          bestScore = score
          best = obj
        }
      })

      return best
    }

    // Prefer an external ground.glb if present; otherwise fall back to world ground.
    const tournamentFloor = findBestFloorMesh(tournamentScene)
    const ground = tournamentFloor || worldGround

    // Events sometimes come through with slightly different names; match flexibly.
    const event1 = findByExactOrIncludes(scene, 'Event_1') || findByRegex(scene, /^Event\s*[_-]?\s*1$/i)
    const event2 = findByExactOrIncludes(scene, 'Event_2') || findByRegex(scene, /^Event\s*[_-]?\s*2$/i)
    const event3 = findByExactOrIncludes(scene, 'Event_3') || findByRegex(scene, /^Event\s*[_-]?\s*3$/i)
    const event4 = findByExactOrIncludes(scene, 'Event_4') || findByRegex(scene, /^Event\s*[_-]?\s*4$/i)
    
    return {
      playerArmature,
      ground,
      event1,
      event2,
      event3,
      event4,
      worldGround,
      scene,
      tournamentScene,
      animations // Include animations in scene data
    }
  }, [scene, tournamentScene, nodes, animations])

  // If we have an external ground model, hide the baked-in ground from the world GLB,
  // and align/scale the external ground to match the original Ground placement.
  React.useEffect(() => {
    if (!sceneData?.tournamentScene || !sceneData?.worldGround) return

    sceneData.worldGround.visible = false

    const worldBox = new THREE.Box3().setFromObject(sceneData.worldGround)
    const tournamentBox0 = new THREE.Box3().setFromObject(sceneData.tournamentScene)
    if (worldBox.isEmpty() || tournamentBox0.isEmpty()) return

    const worldSize = new THREE.Vector3()
    const worldCenter = new THREE.Vector3()
    worldBox.getSize(worldSize)
    worldBox.getCenter(worldCenter)

    const tSize0 = new THREE.Vector3()
    const tCenter0 = new THREE.Vector3()
    tournamentBox0.getSize(tSize0)
    tournamentBox0.getCenter(tCenter0)

    // Uniform scale so XZ footprint roughly matches the original world Ground.
    const sx = tSize0.x > 0.0001 ? worldSize.x / tSize0.x : 1
    const sz = tSize0.z > 0.0001 ? worldSize.z / tSize0.z : 1
    const s = Number.isFinite(sx) && Number.isFinite(sz) ? Math.min(sx, sz) : 1

    sceneData.tournamentScene.scale.setScalar(s)

    // Recompute bounds after scaling.
    sceneData.tournamentScene.updateWorldMatrix(true, true)
    const tournamentBox = new THREE.Box3().setFromObject(sceneData.tournamentScene)
    if (tournamentBox.isEmpty()) return

    const tCenter = new THREE.Vector3()
    tournamentBox.getCenter(tCenter)

    // Move XZ center to match world ground center.
    sceneData.tournamentScene.position.x += worldCenter.x - tCenter.x
    sceneData.tournamentScene.position.z += worldCenter.z - tCenter.z

    // Lift/lower so tournament floor sits where the old ground surface was.
    sceneData.tournamentScene.updateWorldMatrix(true, true)
    const tournamentBox2 = new THREE.Box3().setFromObject(sceneData.tournamentScene)
    const yDelta = worldBox.max.y - tournamentBox2.min.y
    sceneData.tournamentScene.position.y += yDelta
  }, [sceneData])
  
  // Notify parent when scene is loaded
  React.useEffect(() => {
    if (onSceneLoaded && sceneData.playerArmature) {
      onSceneLoaded(sceneData)
    }
  }, [onSceneLoaded, sceneData])
  
  // Render both scenes (replacement ground + world). Keep the rest of the world intact.
  return (
    <group>
      {tournamentScene && <primitive object={tournamentScene} />}
      <primitive object={scene} />
    </group>
  )
}

export default World
