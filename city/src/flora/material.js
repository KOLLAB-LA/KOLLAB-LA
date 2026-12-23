// Small changes to three's standard material that leaves and petals need. Used by the city and by tools/flora.
import * as THREE from 'three';

export const wind = { value: 0 };
// sway = how far (m) the top of the plant moves; tall = plant height (m); flat = leaves keep the light of the whole crown on both sides
export function foliage(m, { sway = 0.04, tall = 5, flat = true, size = 1024 } = {}) {
  m.alphaToCoverage = false;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 wp = vec3(0.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix[3].xyz;
        #endif
        float k = clamp(position.y / ${tall.toFixed(2)}, 0.0, 1.2); k *= k * ${sway.toFixed(3)};
        float a = uWind * 1.15 + wp.x * 0.37 + wp.z * 0.23;
        transformed.x += k * (sin(a) + 0.45 * sin(a * 2.7 + position.y * 1.3 + position.x * 2.1));
        transformed.z += k * 0.7 * cos(a * 0.83 + position.x * 1.7); }`);
    // cut-out pictures get thinner when they are far away; this keeps the crown full
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#ifdef USE_MAP
        { vec2 dx = dFdx(vMapUv * ${size.toFixed(1)}), dy = dFdy(vMapUv * ${size.toFixed(1)}); diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))) * 0.28; }
      #endif
      #include <alphatest_fragment>`);
    if (flat) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'));
  };
  m.customProgramCacheKey = () => `flora-${sway}-${tall}-${flat}-${size}`;
  return m;
}
