import React, { useMemo } from 'react'
import * as THREE from 'three'

// SpotLight with a target that actually lives in the scene graph
export default function Spot({ target = [0, 1, 0], children, ...props }) {
  const targetObj = useMemo(() => new THREE.Object3D(), [])
  return (
    <group>
      <primitive object={targetObj} position={target} />
      <spotLight target={targetObj} {...props}>
        {children}
      </spotLight>
    </group>
  )
}
