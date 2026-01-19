import React, { useMemo } from 'react'
import { Billboard, Text } from '@react-three/drei'
import * as THREE from 'three'

const DEFAULT_COLORS = {
  Event_1: '#00d1ff',
  Event_2: '#ffd400',
  Event_3: '#ff4dff',
  Event_4: '#66ff66',
}

/**
 * EventPortals
 *
 * Neon panels near each Event_# anchor to make them clearly visible,
 * and to provide bright emissive pixels for Bloom.
 */
function EventPortals({ event1, event2, event3, event4 }) {
  const items = useMemo(() => {
    const tmpBox = new THREE.Box3()
    const tmpCenter = new THREE.Vector3()

    const getCenter = (obj) => {
      if (!obj) return null
      obj.updateWorldMatrix(true, true)
      tmpBox.setFromObject(obj)
      if (tmpBox.isEmpty()) {
        obj.getWorldPosition(tmpCenter)
        return tmpCenter.clone()
      }
      tmpBox.getCenter(tmpCenter)
      return tmpCenter.clone()
    }

    return [
      { key: 'Event_1', obj: event1, label: 'Coders Hunt' },
      { key: 'Event_2', obj: event2, label: 'BidWars' },
      { key: 'Event_3', obj: event3, label: 'CP Event' },
      { key: 'Event_4', obj: event4, label: 'Borderland' },
    ]
      .map((it) => {
        const center = getCenter(it.obj)
        if (!center) return null
        center.y += 1.25
        return {
          ...it,
          center,
          color: DEFAULT_COLORS[it.key] || '#00d1ff',
        }
      })
      .filter(Boolean)
  }, [event1, event2, event3, event4])

  if (items.length === 0) return null

  return (
    <group>
      {items.map((it) => (
        <group key={it.key} position={it.center}>
          <pointLight color={it.color} intensity={0.9} distance={8} />

          <Billboard follow lockX lockZ>
            <mesh>
              <planeGeometry args={[2.1, 1.2]} />
              <meshStandardMaterial
                color={it.color}
                emissive={it.color}
                emissiveIntensity={3.0}
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>

            <mesh position={[0, 0, -0.02]}>
              <planeGeometry args={[2.35, 1.45]} />
              <meshStandardMaterial
                color={it.color}
                emissive={it.color}
                emissiveIntensity={2.0}
                transparent
                opacity={0.08}
                depthWrite={false}
              />
            </mesh>

            <Text
              position={[0, 0, 0.02]}
              fontSize={0.28}
              color={it.color}
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.02}
              outlineColor="#02040a"
            >
              {it.label}
            </Text>
          </Billboard>
        </group>
      ))}
    </group>
  )
}

export default EventPortals
