/* post.js: the picture after the bricks are drawn. Glow, miniature blur, colour mood.
   level 2 = everything, 1 = plain drawing with soft shading, 0 = plain and fast. */
const post = { level: SMALL ? 1 : 2, blur: 1, glow: 1, look: 'clean', sat: 1, warm: 0, dark: 0 };
const LOOKS = { clean: [1, 0, 0, 1], warm: [1.08, .35, 0, 1], dream: [1.12, .12, .05, 2.1], mono: [0, 0, .1, 1] }; // colour, warmth, shade, glow
function makePost(R) {
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), quad = new THREE.Mesh(tri), room = new THREE.Scene, eye = new THREE.Camera; quad.frustumCulled = false; room.add(quad);
  const pass = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 px;\n' + f }), val = v => ({ value: v }), T = () => ({ t: val(null), px: val(new THREE.Vector2) });
  const bright = pass(T(), `void main(){ vec3 c = vec3( 0. ); for ( int i = 0; i < 4; i ++ ) { vec2 o = vec2( float( i % 2 ) * 2. - 1., float( i / 2 ) * 2. - 1. ); vec3 k = min( texture2D( t, v + o * px ).rgb, vec3( 6. ) ); float m = max( k.r, max( k.g, k.b ) ); c += k * smoothstep( 1.12, 2.1, m ) / ( 1. + m * .25 ); } gl_FragColor = vec4( c * .25, 1. ); }`);
  const down = pass(T(), `void main(){ vec3 c = texture2D( t, v ).rgb * 4.; c += texture2D( t, v + px ).rgb + texture2D( t, v - px ).rgb + texture2D( t, v + vec2( px.x, - px.y ) ).rgb + texture2D( t, v - vec2( px.x, - px.y ) ).rgb; gl_FragColor = vec4( c / 8., 1. ); }`);
  const up = pass({ ...T(), b: val(null), k: val(1) }, `uniform sampler2D b; uniform float k; void main(){ vec3 c = vec3( 0. ); c += texture2D( t, v + vec2( - px.x * 2., 0. ) ).rgb + texture2D( t, v + vec2( px.x * 2., 0. ) ).rgb + texture2D( t, v + vec2( 0., px.y * 2. ) ).rgb + texture2D( t, v - vec2( 0., px.y * 2. ) ).rgb; c += ( texture2D( t, v + px ).rgb + texture2D( t, v - px ).rgb + texture2D( t, v + vec2( px.x, - px.y ) ).rgb + texture2D( t, v - vec2( px.x, - px.y ) ).rgb ) * 2.; gl_FragColor = vec4( c / 12. * k + texture2D( b, v ).rgb, 1. ); }`);
  const last = pass({ ...T(), g: val(null), glow: val(.5), blur: val(1), mid: val(.52), sat: val(1), warm: val(0), dark: val(0), time: U.uTime }, `uniform sampler2D g; uniform float glow, blur, mid, sat, warm, dark, time;
    vec3 tone( vec3 c ) { vec3 k = vec3( .62 ); return mix( c, k + ( 1. - k ) * tanh( max( c - k, 0. ) / ( 1. - k ) ), step( k, c ) ); }
    vec3 srgb( vec3 c ) { c = max( c, vec3( 0. ) ); return mix( 1.055 * pow( c, vec3( 1. / 2.4 ) ) - .055, c * 12.92, step( c, vec3( .0031308 ) ) ); }
    void main(){
      float r = smoothstep( .2, .56, abs( v.y - mid ) ) * blur; vec3 c = texture2D( t, v ).rgb;
      if ( r > .03 ) { float w = 1.; vec2 s = px * r * 4.4; for ( int i = 0; i < 12; i ++ ) { float a = float( i ) * 2.39996, q = sqrt( ( float( i ) + .5 ) / 12. ); c += min( texture2D( t, v + vec2( cos( a ), sin( a ) ) * q * s ).rgb, vec3( 4. ) ); w += 1.; } c /= w; }
      c += texture2D( g, v ).rgb * glow; float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = max( mix( vec3( l ), c, sat ), vec3( 0. ) ); c *= mix( vec3( 1. ), vec3( 1.13, 1.02, .82 ), warm );
      vec2 q = v - .5; c *= 1. - dot( q, q ) * ( .34 + dark ); c = srgb( tone( c ) ); c += ( fract( sin( dot( gl_FragCoord.xy + fract( time ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5 ) / 255.; gl_FragColor = vec4( c, 1. );
    }`);
  // main counts as a screen for the library (isXRRenderTarget), so the bricks need no second set of programs when the glow goes on or off
  let main = null, mips = [], w = 0, h = 0; const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const free = () => { main?.dispose(); for (const m of mips) m.dispose(); main = null; mips = [] };
  post.size = () => { const s = R.getDrawingBufferSize(new THREE.Vector2); if (s.x === w && s.y === h && main) return; w = s.x; h = s.y; free(); main = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: 4 }); main.isXRRenderTarget = true; main.texture.colorSpace = THREE.SRGBColorSpace; for (let i = 1, a = w, b = h; i < 6; i++) { a = max(2, a >> 1); b = max(2, b >> 1); mips.push(new THREE.WebGLRenderTarget(a, b, opt)) } };
  const run = (m, src, to) => { m.uniforms.t.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); quad.material = m; R.setRenderTarget(to); R.render(room, eye) };
  post.draw = (scene, camera) => {
    if (post.level < 2) { sky.lin.value = 0; R.toneMappingExposure = 1; R.setRenderTarget(null); R.render(scene, camera); return } post.size(); sky.lin.value = 1; R.toneMappingExposure = -1; R.setRenderTarget(main); R.render(scene, camera); const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    run(bright, main, mips[0]); for (let i = 1; i < 5; i++) run(down, mips[i - 1], mips[i]); for (let i = 3; i >= 0; i--) { up.uniforms.b.value = ups[i] = mips[i].texture; up.uniforms.k.value = 1; run(up, i === 3 ? mips[4] : tmp[i + 1], tmp[i] ||= new THREE.WebGLRenderTarget(mips[i].width, mips[i].height, opt)); }
    const L = LOOKS[post.look], u = last.uniforms; u.g.value = tmp[0].texture; u.glow.value = lerp(.16, .34, sky.night) * L[3] * post.glow; u.blur.value = post.blur; u.sat.value = L[0] * lerp(1.06, 1.02, sky.night) * (1 - sky.gloom * .22); u.warm.value = L[1] + sky.gold * .25; u.dark.value = L[2]; run(last, main, null); R.shadowMap.autoUpdate = auto;
  };
  post.parts = [bright, down, up, last].map(m => new THREE.Mesh(tri, m)); const tmp = [], ups = []; const size0 = post.size; post.size = () => { const a = w, b = h; size0(); if (a !== w || b !== h) { for (const t of tmp) t?.dispose(); tmp.length = 0 } };
  // some devices cannot draw into this kind of picture: fall back to the plain way
  const gl = R.getContext(); if (!R.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { post.level = min(post.level, 1); post.never = true }
}
/* ---------- the programs of the graphics card ----------
   Making one can take a second on some computers. So nobody waits for a single one: the big ones start before the land is built, the rest right after,
   and the browser makes them side by side while the title and its bar stay alive. The library wants to know the values of each program at once, and
   that would wait for it. Until they are ready it is told that there are none, and afterwards it may look again. In between nothing may ask the
   card a question: every answer waits until all the work before it is done. */
const pot = { all: [], side: null, to: null };
function mixIn(R, f) { // f makes the library ask for programs
  const gl = R.getContext(), ask = gl.getProgramParameter, old = new Set(R.info.programs), join = [], drop = [], mine = { getProgramParameter: (p, k) => k === gl.ACTIVE_UNIFORMS || k === gl.ACTIVE_ATTRIBUTES ? 0 : ask.call(gl, p, k), linkProgram: p => { join.push(p) }, deleteShader: s => { drop.push(s) } }; Object.assign(gl, mine); try { f() } finally { for (const k in mine) delete gl[k] }
  for (const p of join) gl.linkProgram(p); for (const s of drop) gl.deleteShader(s); // first all the texts, then all the joining: one after the other each text would wait for the program before it
  for (const p of R.info.programs) if (!old.has(p)) pot.all.push(p);
}
function darkSide(scene) { // the same pieces as the sun sees them
  const S = new THREE.Scene, seen = new Set; scene.traverse(o => { if (o.isLight) S.add(o.clone()); const m = o.material, d = o.customDepthMaterial; if (!m || !o.castShadow || !d) return;
    const k = [d.uuid, o.isInstancedMesh, !!o.instanceColor].join(); if (seen.has(k)) return; seen.add(k); d.side = m.shadowSide ?? [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side]; d.map = m.map || null; S.children.push(Object.create(o, { material: { value: d }, children: { value: [] } }));
  }); return S;
}
/* The library's light, made cheaper for the graphics card. The picture stays the same:
   - a lamp that is off or too far away is not worked out at all, and neither is the sun on a side that looks away from it;
   - the soft edge of a shadow took sixteen single looks into the shadow map. The card can mix four neighbours in one look, so four are enough. */
function tune(R) {
  const C = THREE.ShaderChunk, swap = (k, a, b) => { if (C[k].includes(a)) C[k] = C[k].replace(a, b); else console.warn('Not found in the library:', k) };
  swap('tonemapping_pars_fragment', 'vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 c ) { if ( toneMappingExposure < 0. ) return c; c *= toneMappingExposure; vec3 k = vec3( .62 ); return mix( c, k + ( 1. - k ) * tanh( max( c - k, 0. ) / ( 1. - k ) ), step( k, c ) ); }'); // bright toy colours: only the brightest part is rolled off, so white bricks keep their shape
  C.colorspace_fragment = '#ifdef TONE_MAPPING\nif ( toneMappingExposure > 0. )\n#endif\ngl_FragColor = linearToOutputTexel( gl_FragColor );'; // below zero the colours stay as they are, for the glow. So both ways of drawing share their programs
  const hit = 'RE_Direct( directLight, geometry, material, reflectedLight );', P = C.lights_fragment_begin.split(hit); if (P.length === 4) C.lights_fragment_begin = P[0] + 'if ( directLight.visible ) ' + hit + P[1] + hit + P[2] + 'if ( directLight.color != vec3( 0. ) ) ' + hit + ' }' + P[3]; swap('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, geometry, directLight );', 'getDirectionalLightInfo( directionalLight, geometry, directLight ); if ( dot( geometry.normal, directLight.direction ) > 0. ) {');
  if (!R.capabilities.isWebGL2) { Object.assign(SHADE, { colorWrite: true, depthPacking: THREE.RGBADepthPacking }); for (const m of [TOYSHADE, CROWDSHADE]) m.setValues(SHADE); return }
  swap('lights_fragment_begin', 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )', 'sunShade( directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ] )');
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform highp sampler2DShadow uSunMap;
float sunShade( vec2 size, float bias, vec4 c ) {
  c.xyz /= c.w; c.z += bias; if ( c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. ) return 1.;
  vec2 g = c.xy * size + .5, k = floor( g ), f = g - k, wa = 2. - f, wb = 1. + f, a = ( k - 1.5 + 1. / wa ) / size, b = ( k + .5 + f / wb ) / size;
  return ( wa.x * wa.y * textureLod( uSunMap, vec3( a, c.z ), 0. ) + wb.x * wa.y * textureLod( uSunMap, vec3( b.x, a.y, c.z ), 0. ) + wa.x * wb.y * textureLod( uSunMap, vec3( a.x, b.y, c.z ), 0. ) + wb.x * wb.y * textureLod( uSunMap, vec3( b, c.z ), 0. ) ) / 9.;
}
#endif`;
}
function early(R) { // the big programs, asked for with stand-ins that have the same lights, mist and reflections as the land will have
  pot.side = R.getContext().getExtension('KHR_parallel_shader_compile'); if (!pot.side || !R.capabilities.isWebGL2) { pot.side = null; return } pot.to = new THREE.WebGLRenderTarget(1, 1);
  const S = new THREE.Scene, eye = new THREE.PerspectiveCamera, none = new THREE.BufferGeometry, sun = new THREE.DirectionalLight, two = THREE.DoubleSide, clay = o => new THREE.MeshStandardMaterial(o), toy = o => { const m = plastic('TOY', o); PLASTICS.pop(); return m }; sun.castShadow = true; S.fog = new THREE.Fog('#ffffff'); S.environment = { isTexture: true, mapping: THREE.CubeUVReflectionMapping, image: { height: 1024 } }; S.add(sun, new THREE.HemisphereLight, new THREE.PointLight, new THREE.PointLight);
  const many = (m, tint, dark) => { const o = new THREE.InstancedMesh(none, m, 1); if (tint) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); if (dark) { o.castShadow = true; o.customDepthMaterial = dark } S.add(o) }, one = (m, dark) => { const o = new THREE.Mesh(none, m); o.castShadow = !!dark; S.add(o) };
  for (const k of ['BOX', 'ROUND', 'SOLO', 'PART']) many(kitMat(k), 1, kitShade(k)); for (const k of ['BLOOM', 'WATER', 'FALL']) many(kitMat(k), 1); many(CROWD, 1, CROWDSHADE); many(seaMat()); one(TOY, 1); one(toy({ side: two })); one(toy({ transparent: true })); one(clay()); one(clay({ side: two })); one(clay({ map: new THREE.Texture }), 1);
  mixIn(R, () => { R.compile(S, eye); R.setRenderTarget(pot.to); R.compile(darkSide(S), eye); R.setRenderTarget(null) });
}
function cook(R, scene, camera, tell, done) { // everything the land really uses. Most of it has been made by now
  sky.shine(); if (!pot.side) return done(); const gl = R.getContext(), small = new THREE.Scene, end = new THREE.Scene, dark = darkSide(scene), list = new Set, t0 = performance.now(); post.parts.forEach((p, i) => (i < 3 ? small : end).add(p));
  mixIn(R, () => { R.compile(scene, camera); R.compile(end, camera); R.setRenderTarget(pot.to); R.compile(dark, camera); R.compile(small, camera); R.setRenderTarget(null) }); for (const s of [scene, dark, small, end]) s.traverse(o => { if (o.material) list.add(o.material) });
  let left = pot.all; const look = () => { left = left.filter(p => !gl.getProgramParameter(p.program, pot.side.COMPLETION_STATUS_KHR)); tell(1 - left.length / pot.all.length); if (left.length && performance.now() - t0 < 30000) return setTimeout(look, 40); const kind = pot.all[0]?.getUniforms().constructor; for (const p of pot.all) { let u; p.getUniforms = () => u ||= new kind(gl, p.program); if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) console.error('A picture program could not be made:', gl.getProgramInfoLog(p.program)) } for (const m of list) R.properties.get(m).currentProgram = undefined; pot.to.dispose(); done() }; look();
}
/* The first picture needs some fifty small programs on the graphics card. Made in one go they freeze the page for seconds,
   so they are made one material at a time, in small pictures nobody sees, while the title and its bar stay alive. */
function warmUp(scene, draw, tell, done) {
  const G = new Map, all = [], full = gfx.ratio, soon = f => { let n = 0; const go = () => n++ || f(); requestAnimationFrame(go); setTimeout(go, 250) }; scene.traverse(o => {
    const m = o.material; if (!m) return; all.push(o); o.layers.set(9); const own = m.isShaderMaterial, k = [own ? m.uuid : m.type + m.customProgramCacheKey(), m.side, m.transparent, m.depthWrite, m.blending, m.vertexColors, !!m.map, o.type, o.castShadow, o.receiveShadow, o.customDepthMaterial?.uuid, !!o.instanceColor, Object.keys(o.geometry.attributes)].join(); if (!G.has(k) || !G.get(k).count && o.count) G.set(k, o);
  }); const L = [...G.values()]; let i = 0; post.warm = true; gfx.ratio = .25; gfx.size();
  const one = o => { const up = [], cull = o.frustumCulled, n = o.count; if (n === 0) o.count = 1; for (let p = o; p; p = p.parent) { up.push([p, p.visible]); p.visible = true } o.frustumCulled = false; o.layers.set(0); try { draw(1e-6) } finally { o.layers.set(9); o.frustumCulled = cull; if (n === 0) o.count = 0; for (const [p, v] of up) p.visible = v } };
  const next = () => { const t = performance.now(); do one(L[i++]); while (i < L.length && performance.now() - t < 28); tell?.(i / L.length); soon(i < L.length ? next : () => { for (const o of all) o.layers.set(0); post.warm = false; gfx.ratio = full; gfx.size(); done() }) }; draw(1e-6); soon(next);
}
