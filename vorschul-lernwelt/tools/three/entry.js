// Einstiegspunkt für das Vendor-Bündel: three.js + die Addons, die die 3D-Welt nutzt.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
// Glanz: Leuchtschein um helle Stellen (EffectComposer → RenderPass → UnrealBloomPass → OutputPass)
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
const addons = {
  RoomEnvironment, RoundedBoxGeometry, mergeGeometries, mergeVertices, toCreasedNormals, SimplexNoise, Sky,
  EffectComposer, RenderPass, UnrealBloomPass, OutputPass,
};
window.THREE = Object.assign({}, THREE, { addons });
