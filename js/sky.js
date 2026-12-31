/* sky.js: light, day and night, brick clouds and the sea of clouds under the saucer */
const sky = { day: .34, night: 0, gold: 0, flash: 0, gloom: 0, veil: 0, lin: { value: 0 }, dir: new THREE.Vector3(.5, .8, .4), span: 52, focus: new THREE.Vector3 };
const HUES = { // top, middle, horizon, sun, sky light, ground light
  grey: ['#52627e', '#8292ab', '#aab7c9', '#dfe6f2', '#a9b8cf', '#6f7a66'],
  noon: ['#2b86dc', '#66b6ef', '#c3e6f9', '#fff1d8', '#bfe0ff', '#8fae6a'], gold: ['#4d74c8', '#f0a0a0', '#ffd6a0', '#ffb066', '#ffc9b0', '#8a7a70'], night: ['#0b1034', '#1c2560', '#3b4288', '#a9bcff', '#5f74d0', '#30345f'],
};
for (const k in HUES) HUES[k] = HUES[k].map(c => new THREE.Color(c));
const mixHue = (() => { const c = new THREE.Color; return (i, out = c) => out.copy(HUES.noon[i]).lerp(HUES.gold[i], sky.gold).lerp(HUES.grey[i], sky.gloom * .85).lerp(HUES.night[i], sky.night) })();

function makeSky(scene, renderer) {
  const srgb = () => ({ value: new THREE.Vector3 }), u = { a: srgb(), b: srgb(), c: srgb(), sun: { value: new THREE.Vector3 }, moon: { value: new THREE.Vector3 }, night: U.uNight, gold: { value: 0 }, time: U.uTime, lin: sky.lin };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position * 100., 1. ); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 a, b, c, sun, moon; uniform float night, gold, time, lin; varying vec3 d;
      float h( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      void main() {
        vec3 n = normalize( d ); float y = n.y; vec3 k = mix( c, b, smoothstep( -.02, .22, y ) ); k = mix( k, a, smoothstep( .15, .8, y ) );
        float s = max( dot( n, sun ), 0. ); k += ( vec3( 1., .86, .6 ) * pow( s, 24. ) * .35 + vec3( 1., .75, .45 ) * pow( s, 5. ) * .18 * gold ) * ( 1. - night ); k = mix( k, vec3( 1., .97, .85 ), smoothstep( .9986, .9990, s ) * ( 1. - night ) );
        float m = dot( n, moon ); vec3 mu = normalize( cross( moon, vec3( 0., 1., 0. ) ) ), mv = cross( mu, moon ); vec2 q = vec2( dot( n, mu ), dot( n, mv ) ) * 11.; float disc = smoothstep( .9965, .9968, m );
        vec2 g = fract( q * 2.6 ) - .5; float st = smoothstep( .34, .30, length( g ) ); vec3 mc = mix( vec3( .93, .92, .84 ), vec3( 1., 1., .95 ), st ) - .10 * step( .62, h( vec3( floor( q * 1.3 ), 3. ) ) );
        k = mix( k, mc, disc * night ); k += vec3( .55, .6, .9 ) * pow( max( m, 0. ), 60. ) * .35 * night;
        vec3 p = n * 90., id = floor( p ), f = fract( p ) - .5; float t = h( id ); k += step( .985, t ) * smoothstep( .22, .0, length( f ) ) * ( .6 + .4 * sin( time * 2. + t * 900. ) ) * night * smoothstep( .02, .3, y ) * ( 1. - disc );
        gl_FragColor = vec4( lin > .5 ? pow( max( k, vec3( 0. ) ), vec3( 2.2 ) ) : k, 1. );
      }` })); dome.frustumCulled = false; dome.renderOrder = 1; scene.add(dome); sky.u = u; sky.dome = dome;
  sky.sun = new THREE.DirectionalLight('#fff', 3); const S = sky.sun.shadow; sky.sun.castShadow = true; S.mapSize.setScalar(SMALL ? 1024 : 2048); S.bias = -.0006; S.normalBias = .045; S.camera.near = 1; S.camera.far = 220; S.radius = 2.2; scene.add(sky.sun, sky.sun.target);
  if (renderer.capabilities.isWebGL2) { const n = S.mapSize.x, d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare; S.map = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d }); U.uSunMap.value = d }
  sky.hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(sky.hemi); scene.fog = new THREE.Fog('#fff', 95, 290);
  { // soft studio reflections for the plastic
    const s = new THREE.Scene, g = new THREE.SphereGeometry(10, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; k.set(y > 0 ? '#cfe6ff' : '#b9b08e').lerp(new THREE.Color(y > 0 ? '#4d93dc' : '#4c5a3c'), min(1, abs(y) * 1.3)); k.toArray(c, i * 3) } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [x, y, z, w, d, v] of [[5, 6, 3, 3, 3, 9], [-6, 4, -2, 2, 4, 4], [0, 8, -4, 5, 1, 5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v * .95), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
    const shine = () => { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .03).texture; pm.dispose() }; sky.shine = shine;
    renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(shine)); // a phone may take the graphics memory away while you use another app
  }
  // brick clouds overhead
  sky.mat = plastic('TOY', { roughness: .7, envMapIntensity: .4 }); sky.clouds = []; const r = seeded(5);
  for (let i = 0; i < 9; i++) {
    const t = new Toy, n = 4 + floor(r() * 3), L = 5 + r() * 5; for (let row = 0; row < 3; row++) for (let j = 0; j < n - row; j++) { const f = n - row < 2 ? 0 : j / (n - row - 1) * 2 - 1, w = 4.4 - row * .8 + r() * 1.6, hh = 2, d = 4.6 - row * 1.1 + r() * 1.4, x = f * L * (1 - row * .32) + (r() - .5), z = (r() - .5) * 1.6, y = row * 1.75 + (1 - f * f) * .5; t.box(w, hh, d, x, y, z, (j + row) & 1 ? '#ffffff' : '#eef4ff', { b: .34 }); for (const a of [-1.1, .1, 1.3]) t.cyl(.42, .42, .34, x + a, y + hh, z + (r() - .5) * 1.6, '#ffffff', { seg: 10 }) }
    const m = t.mesh(sky.mat, false); m.position.set(-130 + i * 30 + r() * 10, 27 + r() * 15, i < 7 ? -64 - r() * 50 : 135 + r() * 30); m.userData.v = .9 + r() * .9; m.receiveShadow = false; lands.valley.g.add(m); sky.clouds.push(m);
  }
  setDay(0);
}
function cloudSea() { // painted into the building kit, before it is made
  K.born = -99; const r = seeded(3); for (let i = 0; i < 230; i++) { const a = i * 2.39996, d = 64 + sqrt(i / 230) * 190, w = 13 + r() * 17 + d * .03, x = cos(a) * d, z = sin(a) * d, y = -27 + r() * 4 - ease(110, 240, d) * 2, hh = 6 + r() * 4, c = r() < .5 ? '#ffffff' : '#edf4ff'; K.add('cyl', x, y, z, w, hh, w, c, { k: 3, v: 0 }); if (d < 170) for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + r(), q = w * .28; K.add('stud', x + cos(b) * q, y + hh, z + sin(b) * q, 2.4, .8, 2.4, c, { k: 3, v: 0 }) } }
  for (let i = 0; i < 60; i++) { const a = r() * TAU, d = r() * 60, w = 15 + r() * 10; K.add('cyl', cos(a) * d, -34 + r() * 3, sin(a) * d, w, 6, w, '#e6eefb', { k: 3, v: 0 }) }
}
function setDay(dt) {
  const s = sky, a = (s.day - .25) * TAU, up = sin(a); s.night = max(ease(.1, -.16, up), s.veil); s.real = ease(.1, -.16, up); s.gold = ease(.52, .1, up) * ease(-.2, .02, up); U.uNight.value = s.night;
  const u = s.u; mixHue(0).getRGB(TMP, THREE.SRGBColorSpace); u.a.value.set(TMP.r, TMP.g, TMP.b); mixHue(1).getRGB(TMP, THREE.SRGBColorSpace); u.b.value.set(TMP.r, TMP.g, TMP.b); const low = mixHue(2); low.getRGB(TMP, THREE.SRGBColorSpace); u.c.value.set(TMP.r, TMP.g, TMP.b); u.gold.value = s.gold; FOG.copy(low);
  u.sun.value.set(cos(a) * .85, up * .8 + .02, .42).normalize(); u.moon.value.set(-cos(a) * .7, -up * .62 + .12, -.62).normalize();
  // the light swaps from sun to moon while it is dim
  const sunny = up > -.02, h = sunny ? up : -up, d = sunny ? 1 : -1; s.dir.set(cos(a) * .8 * d, .42 + .62 * clamp(h), .5 * (sunny ? 1 : .7)).normalize();
  mixHue(3, s.sun.color); s.sun.intensity = (sunny ? lerp(.2, 2.75, ease(0, .3, up)) * (1 - s.gloom * .66) * (1 - s.veil * .78) : lerp(.15, 1.05, ease(.0, .3, -up)) * (1 - s.gloom * .4)) + s.flash * 3; U.uShade.value = (1 - s.night) * (1 - s.gloom) * .24; U.uSpark.value = lerp(.75, .16, s.night) * (1 - s.gloom * .8); if (s.mat) s.mat.color.setRGB(1, 1, 1).lerp(DULL, s.gloom * .75); mixHue(4, s.hemi.color); mixHue(5, s.hemi.groundColor); s.hemi.intensity = lerp(1.02, .66, s.night) + s.flash * 1.6;
  const e = lerp(1, .34, s.night); for (const m of PLASTICS) { m.userData.e ??= m.envMapIntensity; m.envMapIntensity = m.userData.e * e } for (const m of PLAIN) { m.userData.e ??= m.envMapIntensity; m.envMapIntensity = m.userData.e * e }
  for (const c of s.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 140) c.position.x = -140; const g = c.parent.position, d = hypot(c.position.x + g.x - camPos.x, c.position.y - camPos.y, c.position.z + g.z - camPos.z), k = max(.01, ease(12, 34, d) * (shop.k ? 1 - ease(0, .8, shop.k) * (1 - ease(60, 74, hypot(c.position.x - shop.cx, c.position.z - shop.cz))) : 1)); if (abs(c.scale.x - k) > .004) c.scale.setScalar(k) } // clouds make way for the camera
}
const TMP = { r: 0, g: 0, b: 0 }, FOG = new THREE.Color, DULL = new THREE.Color('#7f8cab');
// the shadow follows what we look at, in whole texels so edges stay still
const lx = new THREE.Vector3, ly = new THREE.Vector3, lc = new THREE.Vector3;
function aimSun(p, w) {
  const S = sky.sun.shadow, C = S.camera; if (C.right !== w) { C.left = C.bottom = -w; C.right = C.top = w; C.updateProjectionMatrix() } const t = 2 * w / S.mapSize.x; lx.set(0, 1, 0).cross(sky.dir).normalize(); ly.copy(sky.dir).cross(lx); const a = round(p.dot(lx) / t) * t, b = round(p.dot(ly) / t) * t, c = p.dot(sky.dir);
  lc.set(0, 0, 0).addScaledVector(lx, a).addScaledVector(ly, b).addScaledVector(sky.dir, c); sky.sun.target.position.copy(lc); sky.sun.position.copy(lc).addScaledVector(sky.dir, 100); sky.sun.target.updateMatrixWorld();
}
