/**
 * The exact subset of `three` the hero field uses.
 *
 * Importing the whole module namespace (`await import('three')`) stops Rollup
 * from tree-shaking: every export in three.module.js becomes reachable. Named
 * re-exports keep the same dynamic-import boundary while letting the bundler
 * drop the renderer's unused neighbours.
 */
export {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
