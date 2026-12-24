// Two effects shared by everything in the garage, done inside the materials:
//  - lit:  lights come on from the back of the room to the front
//  - scan: the part of the car between lo and hi is cut away to show what is inside
import * as THREE from "three";
export const stage = { uLit: { value: -1e6 }, uDark: { value: 1 }, uLo: { value: 0 }, uHi: { value: 0 } };
export function staged(m, { scan = false } = {}) {
  if (m.userData.staged) return m; m.userData.staged = true;
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? "";
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); Object.assign(s.uniforms, stage);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vStage;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vStage = (modelMatrix * w).z; }");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vStage; uniform float uLit, uDark, uLo, uHi;")
      .replace("#include <opaque_fragment>", "outgoingLight *= mix(uDark, 1.0, smoothstep(uLit - 1.1, uLit + 1.1, vStage));\n#include <opaque_fragment>");
    if (scan) s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vStage > uLo && vStage < uHi) discard;");
  };
  m.customProgramCacheKey = () => `${key}|stage${scan}|${before.toString().length}`;
  return m;
}
