import * as THREE from 'three'

// Shared depth-of-field focus point, written by the camera director each frame
export const focusTarget = new THREE.Vector3(0, 1.3, 0.1)
