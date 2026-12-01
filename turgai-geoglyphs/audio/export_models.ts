// Export the five schematic geoglyph models (true scale, metres, Y up, mound height 2 m, no exaggeration) to OBJ.
import * as THREE from 'three';
import {OBJExporter} from 'three/examples/jsm/exporters/OBJExporter.js';
import {writeFileSync} from 'fs';
import {GLYPHS} from '../src/lib/glyphs';
const moundGeo = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
for (const k of Object.keys(GLYPHS)) {
  const g = GLYPHS[k];
  const scene = new THREE.Group();
  g.mounds.forEach((m, i) => {
    const mesh = new THREE.Mesh(moundGeo);
    mesh.name = `mound_${i + 1}`;
    mesh.position.set(m.x, 0, m.z);
    mesh.scale.set(m.r, 2, m.r);
    scene.add(mesh);
  });
  (g.rampart || []).forEach((arm, j) => {
    const curve = new THREE.CatmullRomCurve3(arm.map((p) => new THREE.Vector3(p.x, 0, p.z)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 2.6, 12, false));
    mesh.name = `ray_${j + 1}`;
    mesh.scale.set(1, 0.38, 1);
    scene.add(mesh);
  });
  scene.updateMatrixWorld(true);
  writeFileSync(`models/${k}.obj`, `# ${g.name} — schematic model, metres. Mounds: ${g.mounds.length}. See sources.md\n` + new OBJExporter().parse(scene));
  console.log(k, g.mounds.length);
}
