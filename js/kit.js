/* kit.js: maths helpers, the brick pieces, and the one plastic shader they all share.
   World units: 1 = one stud. A plate is .4 high, a brick is three plates (1.2). */
const { PI, sin, cos, abs, floor, ceil, round, min, max, sqrt, hypot, atan2, sign, exp } = Math, TAU = PI * 2;
const PLATE = .4, BRICK = 1.2, HALF = 48, SIDE = 96;
let here = 'valley'; const away = () => here !== 'valley', inPan = () => here === 'pan', inSea = () => here === 'bowl'; // which land is awake
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v) };
const damp = (a, b, k, dt) => b + (a - b) * exp(-k * dt);
// moves o[k] to a target with weight, so speed never jumps
const spring = (o, k, to, w, dt) => { const n = k + 'V', v = (o[n] || 0) + ((to - o[k]) * w * w - 2 * w * (o[n] || 0)) * dt; o[n] = v; o[k] += v * dt };
const turnTo = (a, b) => { const d = (b - a) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d };
function seeded(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const rnd = seeded(20), any = Math.random, pick = (a, r = any) => a[floor(r() * a.length)], span = (a, b, r = any) => a + (b - a) * r();
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = matchMedia('(pointer: coarse)').matches && min(screen.width, screen.height) < 820;

// value noise, 0..1
const NOISE = Array.from({ length: 4096 }, () => rnd());
function noise(x, y) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => NOISE[(p & 63) + ((q & 63) << 6)];
  return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b);
}
const cloudy = (x, y) => noise(x, y) * .6 + noise(x * 2.1 + 9, y * 2.1 + 4) * .28 + noise(x * 4.3 + 31, y * 4.3) * .12;

/* ---------- values every brick reads ---------- */
const U = {
  uTime: { value: 0 }, uF: { value: null }, uG: { value: null }, uLamp: { value: null }, uNight: { value: 0 }, uLampOn: { value: 0 },
  uSpot: { value: new THREE.Vector4(0, 0, 5, 0) }, uSpotC: { value: new THREE.Color('#fff') }, uSun: { value: new THREE.Vector4(0, 0, 6, 0) },
  uWave: { value: null }, uSea: { value: new THREE.Vector4(0, 0, .16, 0) }, uLevel: { value: 0 }, uIce: { value: 0 }, uSpill: { value: .5 }, uChop: { value: 1 },
  uSunMap: { value: null }, uTop: { value: null }, uNoise: { value: null }, uFine: { value: 1 }, uShade: { value: .2 }, uSpark: { value: .8 }, uSeason: { value: new THREE.Vector4(0, 0, 1, 0) }, // autumn, winter, spring, summer
};
{ // soft noise that repeats, for cloud shadows and glitter
  const n = 128, d = new Uint8Array(n * n), tile = (x, y, p, q) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (r, s) => NOISE[((r % p) + (s % p) * 61 + q) & 4095]; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b) };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[y * n + x] = 255 * clamp(tile(x / 32, y / 32, 4, 7) * .5 + tile(x / 16, y / 16, 8, 99) * .3 + tile(x / 8, y / 8, 16, 411) * .2);
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uNoise.value = t;
}

const VARY = 'varying vec3 vW, vNw, vL, vS; varying vec4 vFx; varying float vIce, vWave;\n';
const VERT_HEAD = `
#ifdef USE_INSTANCING
attribute vec4 aFx; // when it lands, glow, sway, kind of brick
#else
attribute float aGlow;
#endif
#ifdef K_BLOOM
attribute float aCore;
#endif
uniform float uTime, uLevel, uIce, uSpill, uChop; uniform sampler2D uF, uG, uWave; uniform vec4 uSeason, uSea;
float swell( vec2 p ) { return sin( p.x * .21 + p.y * .08 + uTime * 1.1 ) * .6 + sin( p.y * .26 - p.x * .11 + uTime * .9 ) * .45 + sin( ( p.x + p.y ) * .47 + uTime * 1.9 ) * .18; }
float seaH( vec2 p, vec4 w ) { return ( ( w.r - .50196 ) * 7.97 + swell( p ) * uSea.z * w.a ) * ( 1. - smoothstep( .3, .55, w.g ) ); }
` + VARY;
const VERT_PLACE = `
vec4 wp = vec4( transformed, 1.0 );
vNw = normal; vS = vec3( 1. ); vL = position; vIce = 0.; vWave = 0.;
#ifdef USE_INSTANCING
  mat3 im = mat3( instanceMatrix );
  vS = vec3( length( im[0] ), length( im[1] ), length( im[2] ) );
  vL = ( position - vec3( 0., .5, 0. ) ) * vS;
  vNw = im * ( normal / ( vS * vS ) );
  vec3 org = instanceMatrix[3].xyz; vec2 og = org.xz + modelMatrix[3].xz;
  wp = instanceMatrix * wp;
  vFx = aFx;
  #if defined( K_SEA )
    vec2 su = og / 96. + .5; vec4 w0 = texture2D( uWave, su ); float px1 = 1. / 96.;
    float hh = seaH( og, w0 ), dx = seaH( og + vec2( 1., 0. ), texture2D( uWave, su + vec2( px1, 0. ) ) ) - seaH( og - vec2( 1., 0. ), texture2D( uWave, su - vec2( px1, 0. ) ) ), dz = seaH( og + vec2( 0., 1. ), texture2D( uWave, su + vec2( 0., px1 ) ) ) - seaH( og - vec2( 0., 1. ), texture2D( uWave, su - vec2( 0., px1 ) ) );
    vIce = smoothstep( .3, .55, w0.g ); vWave = hh; wp.y += hh + uLevel; vFx.z = w0.b;
    vNw = normalize( vec3( normal.x, normal.y, normal.z ) + vec3( -dx, 0., -dz ) * .5 * step( .5, normal.y ) );
  #elif defined( K_WATER )
    float frost = smoothstep( .2, .6, texture2D( uF, og / 96. + .5 ).r );
    vIce = mix( uIce, frost, aFx.z );
    vWave = aFx.z > .5 ? sin( aFx.x * 1.6 - uTime * 5.2 ) : ( sin( org.x * .55 + uTime * 1.25 ) + sin( org.z * .7 - uTime * 1.6 + org.x * .22 ) ) * .5;
    wp.xyz = org + ( wp.xyz - org ) * smoothstep( 1.2, 1.7, uTime - length( org.xz ) * .012 );
    wp.y += vWave * .11 * uChop * ( 1. - vIce ) + ( 1. - aFx.z ) * uLevel;
  #elif defined( K_FALL )
    float k = fract( aFx.x + uTime * aFx.w );
    float on = step( fract( aFx.x * 7.31 ), mix( 1., uSpill, aFx.z ) );
    float s = on * smoothstep( 1.6, 2.2, uTime ) * smoothstep( 0., .06, k ) * ( 1. - aFx.z * smoothstep( .7, 1., k ) );
    wp.xyz = org + ( wp.xyz - org ) * s;
    wp.y -= ( k * .35 + k * k * .65 ) * aFx.y - uLevel * aFx.z;
    vWave = fract( aFx.x * 3.7 );
  #elif defined( K_BLOOM )
    float b = texture2D( uF, og / 96. + .5 ).a;
    float s = smoothstep( aFx.x, aFx.x + .22, b ) * smoothstep( 2.2, 3., uTime );
    wp.xyz = org + ( wp.xyz - org ) * ( s + sin( s * 3.1416 ) * .35 );
    vFx.w = 0.; vS.y = aCore;
  #else
    float age = uTime - aFx.x;
    if ( age < .6 ) { // falls into place
      float t = clamp( age / .6, 0., 1. );
      wp.xyz = org + ( wp.xyz - org ) * smoothstep( 0., .1, t );
      wp.y += ( 1. - t * t ) * 15.;
    } else if ( age < .78 ) { // and clicks
      wp.y = org.y + ( wp.y - org.y ) * ( 1. - .2 * sin( ( age - .6 ) / .18 * 3.1416 ) );
    }
    if ( aFx.z > 0. ) { // leaves move with the wind, and get thin in winter
      vWave = fract( sin( dot( floor( org.xz * .4 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
      if ( aFx.w < 4.5 ) wp.xyz = org + ( wp.xyz - org ) * ( 1. - .4 * uSeason.y );
      float g = texture2D( uG, og / 96. + .5 ).r, a = aFx.z * ( .035 + g * .34 );
      wp.x += sin( uTime * ( 1.3 + g * 5. ) + org.x * .33 + org.z * .21 ) * a + g * aFx.z * .35;
      wp.z += cos( uTime * ( 1.1 + g * 4. ) + org.z * .4 ) * a * .6;
    }
  #endif
#else
  vFx = vec4( 0., aGlow, 0., 3. );
#endif
vNw = mat3( modelMatrix ) * vNw;
vW = ( modelMatrix * wp ).xyz;
vec4 mvPosition = modelViewMatrix * wp;
gl_Position = projectionMatrix * mvPosition;
`;
const FRAG_HEAD = `
uniform float uTime, uNight, uLampOn, uIce, uFine, uShade, uSpark, uLevel; uniform sampler2D uF, uG, uLamp, uTop, uNoise; uniform vec4 uSpot, uSun, uSeason, uSea; uniform vec3 uSpotC;
` + VARY + `
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 345.45 ) ); p += dot( p, p + 34.345 ); return fract( p.x * p.y ); }
float topAt( vec2 p ) { return texture2D( uTop, p / 96. + .5 ).r * 64. - 12.; }
float dim( vec2 p, float y, float k ) { return clamp( ( topAt( p ) - y ) * k, 0., 1. ); }
`;
const FRAG_COLOR = `
vec3 nW = normalize( vNw ), glow = vec3( 0. ), bent = nW;
float px = max( length( dFdx( vW ) ), length( dFdy( vW ) ) ), close = clamp( .11 / px - .5, 0., 1. ), rough = roughness, upF = smoothstep( .35, .8, nW.y );
vec2 fuv = vW.xz / 96. + .5;
#define COL diffuseColor.rgb
#if defined( K_BOX )
{ vec3 al = abs( vL ), hs = vS * .5, ed = hs - al + abs( nW ) * 9.;
  float d = min( ed.x, min( ed.y, ed.z ) );
  if ( vFx.w > .5 && vFx.w < 2.5 && nW.y < .5 ) { // the ground is a tall box, drawn here as rows of bricks
    float v = vW.y / 1.2, row = floor( v ), u = ( abs( nW.x ) > .5 ? vW.z : vW.x ) * .5 + mod( row, 2. ) * .5;
    if ( vFx.w > 1.5 && vL.y < hs.y - .41 ) COL = mix( vec3( .33, .165, .085 ), vec3( .42, .23, .12 ), h21( vec2( row, floor( u ) ) + floor( vW.xz * .1 ) ) );
    else COL *= .88 + .24 * h21( vec2( row, floor( u ) ) );
    if ( vL.y < hs.y - .41 ) d = min( d, min( abs( fract( v + .5 ) - .5 ) * 1.2, abs( fract( u + .5 ) - .5 ) * 2. ) );
  }
  COL *= mix( .93, mix( .42, 1., smoothstep( 0., .055, d ) ), close );
  if ( nW.y > .5 && ( vFx.w < 2.5 || vFx.w > 4.5 ) ) { float r = length( fract( vW.xz ) - .5 ); COL *= mix( .93, mix( .66, 1., smoothstep( .28, .47, r ) ), close ); }
  vec3 q = max( al - ( hs - .075 ), 0. );
  bent = normalize( mix( nW, normalize( sign( vL ) * q + nW * 1e-4 ), close ) ); }
#elif defined( K_ROUND ) || defined( K_WATER ) || defined( K_FALL )
{ float R = vS.x * .5, rr = length( vL.xz ), bv = min( .08, R * .34 );
  vec3 dir = vec3( vL.xz / max( rr, 1e-3 ), 0. ).xzy;
  if ( nW.y > .5 ) bent = normalize( vec3( 0., 1., 0. ) + dir * smoothstep( bv, 0., R - rr ) * .9 );
  else bent = normalize( dir + vec3( 0., smoothstep( bv, 0., vS.y * .5 - vL.y ) * .9, 0. ) );
  bent = normalize( mix( nW, bent, close ) );
  #ifdef K_ROUND
    if ( nW.y < .5 ) COL *= mix( 1., .72, smoothstep( .1, 0., vL.y + vS.y * .5 ) * close );
  #endif
}
#elif defined( K_PART )
  COL *= mix( .95, mix( .5, 1., smoothstep( 0., .06, min( vS.z * .5 - abs( vL.z ) + abs( nW.y ) * 0., 9. ) ) ), close );
#elif defined( K_BLOOM )
  if ( vS.y > .5 ) COL = vec3( 1., .62, .06 );
#endif
#if defined( K_SEA )
  float dp = vFx.y + uLevel, fres = pow( 1. - abs( dot( normalize( cameraPosition - vW ), normalize( vNw ) ) ), 2.2 );
  COL = mix( vec3( .10, .66, .74 ), vec3( .015, .21, .50 ), smoothstep( .4, 7., dp ) ) * ( .92 + .16 * h21( floor( vW.xz ) ) ) + smoothstep( .15, 1.6, vWave ) * vec3( .10, .24, .22 ) - smoothstep( .1, -1.4, vWave ) * vec3( .01, .05, .07 );
  COL = mix( COL, vec3( .70, .94, .97 ), ( 1. - smoothstep( .1, 1., dp + vWave * .3 ) ) * .55 ); COL = mix( COL, vec3( .93, .98, 1. ), clamp( vFx.z, 0., 1. ) * .85 );
  COL = mix( COL, mix( vec3( .60, .84, .95 ), vec3( .88, .96, 1. ), h21( floor( vW.xz * .5 ) ) ), vIce );
  float gl = texture2D( uNoise, vW.xz * .045 + uTime * vec2( .021, .013 ) ).r * texture2D( uNoise, vW.xz * .071 - uTime * vec2( .017, -.02 ) ).r;
  glow += upF * ( 1. - vIce * .7 ) * uSpark * smoothstep( .33, .46, gl + max( 0., vWave ) * .03 ) * vec3( .85, .93, 1. );
  rough = mix( .11, .22, vIce ); diffuseColor.a = clamp( mix( .56, .93, fres ) + vIce * .4 + clamp( vFx.z, 0., 1. ) * .3, 0., .97 );
#elif defined( K_WATER )
  float dp = vFx.y;
  vec3 deep = mix( vec3( .10, .58, .82 ), vec3( .012, .17, .50 ), smoothstep( .1, 2.6, dp ) );
  COL = deep * ( 1. + vWave * .22 ) * ( .9 + .2 * h21( floor( vW.xz ) ) ) + smoothstep( .72, 1., vWave ) * vec3( .20, .26, .26 );
  COL = mix( COL, vec3( .62, .90, .96 ), ( 1. - smoothstep( 0., .5, dp + vWave * .14 ) ) * .6 ); // foam at the shore
  COL = mix( COL, mix( vec3( .60, .84, .95 ), vec3( .86, .95, 1. ), h21( floor( vW.xz * .5 ) ) ), vIce );
  float gl = texture2D( uNoise, vW.xz * .045 + uTime * vec2( .021, .013 ) ).r * texture2D( uNoise, vW.xz * .071 - uTime * vec2( .017, -.02 ) ).r;
  glow += upF * ( 1. - vIce * .7 ) * uSpark * smoothstep( .33, .46, gl ) * vec3( .85, .93, 1. );
  rough = mix( .13, .2, vIce );
#elif defined( K_FALL )
  COL = mix( vec3( .20, .62, .86 ), vec3( .92, .98, 1. ), vWave ); rough = .2;
#elif !defined( K_TOY )
  if ( abs( vFx.w - 3. ) > .5 ) {
    vec4 F = texture2D( uF, fuv );
    if ( vFx.w > 1.5 && vFx.w < 2.5 && ( nW.y > .5 || vL.y > vS.y * .5 - .41 ) ) {
      COL *= mix( vec3( 1.25, .98, .55 ), vec3( .74, 1.02, .72 ), F.b ) * mix( vec3( 1. ), vec3( .94, 1.1, .8 ), uSeason.z );
      COL = mix( COL, COL * vec3( 1.7, .95, .5 ), uSeason.x * .75 ); COL = mix( COL, vec3( dot( COL, vec3( .34 ) ) ) * vec3( 1.02, 1.1, 1.05 ), uSeason.y * .55 );
    }
    if ( vFx.z > 0. ) {
      COL *= mix( vec3( 1.16, 1., .72 ), vec3( .88, 1.05, .9 ), F.b );
      if ( vFx.w < 4.5 ) { // leaves turn in autumn and are gone in winter
        vec3 au = vWave < .5 ? mix( vec3( .93, .58, .06 ), vec3( .90, .33, .03 ), vWave * 2. ) : mix( vec3( .90, .33, .03 ), vec3( .66, .07, .03 ), vWave * 2. - 1. );
        COL = mix( COL, au * ( .72 + .6 * dot( COL, vec3( .34 ) ) ), uSeason.x * .9 ); COL = mix( COL, vec3( .30, .20, .14 ), uSeason.y * .8 );
      }
    }
    vec4 dy = texture2D( uG, fuv ); if ( dy.b > .02 ) { // colour powder
      vec3 pw = .56 + .44 * cos( 6.2832 * ( dy.a + h21( floor( vW.xz * .5 ) ) * .16 + vec3( 0., .33, .67 ) ) ); COL = mix( COL, pw * ( .55 + 1.05 * dot( COL, vec3( .34 ) ) ), smoothstep( .0, .5, dy.b ) * ( .55 + .4 * h21( floor( vW.xz ) + 3. ) ) * ( .35 + .65 * upF ) );
    }
    float sn = upF * smoothstep( .10, .46, F.r + ( h21( floor( vW.xz * 2. ) + floor( vW.y ) ) - .5 ) * .26 * step( .01, F.r ) );
    float wt = F.g * ( 1. - sn );
    COL *= 1. - .36 * wt; rough = mix( rough, .09, wt * upF );
    COL = mix( COL, vec3( .84, .90, 1. ), sn ); rough = mix( rough, .6, sn );
  }
#endif
{
  #ifndef K_FALL
    if ( uFine > .5 && vW.y > -8. ) { // corners and the ground next to walls get less light
      vec2 p = vW.xz + nW.xz * .8; float y = vW.y + .15, o = dim( p + vec2( 1.1, .3 ), y, .5 ) + dim( p + vec2( -.3, 1.1 ), y, .5 ) + dim( p - vec2( 1.1, .3 ), y, .5 ) + dim( p - vec2( -.3, 1.1 ), y, .5 );
      o += dim( p + vec2( 2.4, -1.6 ), y, .28 ) + dim( p + vec2( 1.6, 2.4 ), y, .28 ) + dim( p - vec2( 2.4, -1.6 ), y, .28 ) + dim( p - vec2( 1.6, 2.4 ), y, .28 );
      COL *= 1. - o * mix( .065, .1, upF ) * smoothstep( 3., 4.4, uTime );
    }
    float cs = texture2D( uNoise, vW.xz * .0105 + uTime * vec2( .0042, .0019 ) ).r; COL *= 1. - uShade * smoothstep( .47, .63, cs );
  #endif
  vec4 La = texture2D( uLamp, fuv );
  float low = smoothstep( 8.5, 2.2, vW.y );
  glow += COL * ( La.rgb * uLampOn * .92 + vec3( 1., .62, .28 ) * La.a * uNight * .5 ) * low;
  float sd = distance( vW.xz, uSun.xy );
  
  #ifdef K_TOY
  sd = max( sd, uSun.z * .62 );
  #endif
  glow += COL * vec3( 1., .66, .24 ) * uSun.w * smoothstep( uSun.z, uSun.z * .2, sd );
  #ifndef K_SEA
    if ( uSea.y > 0. && vW.y < uSea.x && vW.y > -11.2 && length( vW.xz ) < 45.25 + .472 * vW.y ) { // under the sea and inside the bowl: bluer with every plate, and light nets on the floor
      float dd = uSea.x - vW.y, c1 = texture2D( uNoise, vW.xz * .055 + uTime * vec2( .03, .012 ) ).r, c2 = texture2D( uNoise, vW.xz * .072 - uTime * vec2( .018, .027 ) ).r;
      COL *= mix( vec3( 1. ), vec3( .42, .86, .96 ), 1. - exp( -dd * .5 ) ); COL = mix( COL, vec3( .015, .19, .34 ), ( 1. - exp( -dd * .075 ) ) * .82 );
      glow += COL * smoothstep( .10, .0, abs( c1 - c2 ) ) * exp( -dd * .13 ) * 1.5 * ( 1. - uNight * .85 ) * ( .25 + .75 * upF );
    }
  #endif
  #if !defined( K_WATER ) && !defined( K_FALL ) && !defined( K_SEA )
    if ( vFx.y > 0. && vFx.y <= 1. ) COL = mix( COL, vec3( 1., .60, .20 ), uNight * vFx.y );
    glow += vFx.y > 1. ? COL * ( vFx.y - 1. ) : vFx.y < 0. ? COL * -vFx.y * uLampOn * 2.6 : COL * vFx.y * uNight * 2.;
  #endif
  #ifndef K_TOY
    vec2 sv = vW.xz - uSpot.xy; float ra = length( sv );
    float ring = 1. - smoothstep( .05, .09 + px * 1.2, abs( ra - uSpot.z ) );
    ring *= .35 + .65 * step( 0., sin( atan( sv.y, sv.x ) * 14. + uTime * 2.4 ) );
    ring = ( ring + smoothstep( uSpot.z, uSpot.z - .6, ra ) * .10 ) * uSpot.w * smoothstep( .3, .7, nW.y );
    COL = mix( COL, uSpotC, ring * .75 ); glow += uSpotC * ring * .5;
  #endif
}
`;

/* One material factory. kind: BOX, ROUND, PART, BLOOM, WATER, FALL (instanced) or TOY (a merged model). */
const PLASTICS = [];
function plastic(kind, o = {}) {
  const toy = kind === 'TOY', m = new THREE.MeshStandardMaterial({ roughness: .34, metalness: 0, envMapIntensity: .6, vertexColors: toy, ...o });
  m.defines = { ...m.defines, ['K_' + kind]: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <project_vertex>', VERT_PLACE).replace('#include <worldpos_vertex>', 'vec4 worldPosition = modelMatrix * wp;');
    s.fragmentShader = FRAG_HEAD + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <normal_fragment_maps>', toy || kind === 'PART' || kind === 'BLOOM' ? '' : 'normal = normalize( ( viewMatrix * vec4( bent, 0. ) ).xyz );')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;');
  };
  m.shadowSide = THREE.FrontSide; // bricks have no bottom face
  m.customProgramCacheKey = () => kind;
  PLASTICS.push(m); return m;
}
// the same movement, for the shadow. Only the depth counts there, so no colours are written
const SHADE = { colorWrite: false }, TOYSHADE = new THREE.MeshDepthMaterial(SHADE); THREE.Mesh.prototype.customDepthMaterial = TOYSHADE; THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { s.uniforms.uSunMap = U.uSunMap };
function shadowOf(kind) {
  const m = new THREE.MeshDepthMaterial(SHADE);
  m.defines = { ...m.defines, ['K_' + kind]: 1 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <project_vertex>', VERT_PLACE) };
  m.customProgramCacheKey = () => 'shadow' + kind; return m;
}

/* ---------- piece shapes, one unit big, standing on y = 0 ---------- */
function shape(tris, normals, extra) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k], 1)); return g;
}
function weld(g) { // corners that are the same are shared by their triangles, so the graphics card works each one out once and not up to six times
  if (g.index) return g; const K = Object.keys(g.attributes), A = K.map(k => g.attributes[k]), n = A[0].count, W = A.reduce((s, a) => s + a.itemSize, 0), D = new Int32Array(n * W), from = new Uint32Array(n), I = new Uint32Array(n); let o = 0, u = 0, size = 4; for (const a of A) { const z = a.itemSize, v = a.array; for (let i = 0; i < n; i++) for (let j = 0; j < z; j++) D[i * W + o + j] = round(v[i * z + j] * 2e4); o += z }
  while (size < n * 2) size *= 2; const T = new Int32Array(size).fill(-1); for (let i = 0; i < n; i++) { const p = i * W; let h = 0; for (let j = 0; j < W; j++) h = Math.imul(h ^ D[p + j], 0x9E3779B1) ^ h >>> 13; for (h = (h ^ h >>> 16) & size - 1; ; h = h + 1 & size - 1) { const q = T[h]; if (q < 0) { T[h] = u; from[u] = i; I[i] = u++; break } const r = from[q] * W; let j = 0; while (j < W && D[r + j] === D[p + j]) j++; if (j === W) { I[i] = q; break } } }
  K.forEach((k, m) => { const a = A[m], z = a.itemSize, v = new Float32Array(u * z); for (let i = 0; i < u; i++) for (let j = 0; j < z; j++) v[i * z + j] = a.array[from[i] * z + j]; g.setAttribute(k, new THREE.BufferAttribute(v, z)) }); g.setIndex(new THREE.BufferAttribute(u < 65536 ? new Uint16Array(I) : I, 1)); return g;
}
const wear = (g, s) => { for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); g.setIndex(s.index); return g }, shed = g => { for (const k in g.attributes) if (k !== 'aFx') g.deleteAttribute(k); g.setIndex(null); g.dispose() }; // many meshes share one shape: put it on, and take it off again before the rest is freed
function facets(polys) { // flat faces from corner lists, wound to face outwards from the middle
  const P = [], Q = []; for (const f of polys) {
    const [a, b, c] = f, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = hypot(...n); n = n.map(e => e / l);
    const m = f.reduce((s, p) => [s[0] + p[0] / f.length, s[1] + (p[1] - .4) / f.length, s[2] + p[2] / f.length], [0, 0, 0]), out = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >= 0; if (!out) n = n.map(e => -e);
    for (let i = 1; i < f.length - 1; i++) for (const p of out ? [f[0], f[i], f[i + 1]] : [f[0], f[i + 1], f[i]]) { P.push(...p); Q.push(...n) }
  } return shape(P, Q);
}
function drum(seg, top = 1) { // round brick; top is its upper width
  const P = [], Q = [], put = (x, y, z, a, b, c) => { P.push(x, y, z); Q.push(a, b, c) }, r = .5, t = .5 * top;
  for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, b = (i + 1) / seg * TAU, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), k = r - t;
    put(ca * r, 0, sa * r, ca, k, sa); put(ca * t, 1, sa * t, ca, k, sa); put(cb * r, 0, sb * r, cb, k, sb);
    if (t > .001) { put(cb * r, 0, sb * r, cb, k, sb); put(ca * t, 1, sa * t, ca, k, sa); put(cb * t, 1, sb * t, cb, k, sb); if (i && i < seg - 1) { put(t, 1, 0, 0, 1, 0); put(cb * t, 1, sb * t, 0, 1, 0); put(ca * t, 1, sa * t, 0, 1, 0) } }
  } return shape(P, Q);
}
const HF = .5;
const SHAPES = {
  box: facets([[[-HF, 1, -HF], [HF, 1, -HF], [HF, 1, HF], [-HF, 1, HF]], [[-HF, 0, HF], [HF, 0, HF], [HF, 1, HF], [-HF, 1, HF]], [[-HF, 0, -HF], [HF, 0, -HF], [HF, 1, -HF], [-HF, 1, -HF]], [[HF, 0, -HF], [HF, 0, HF], [HF, 1, HF], [HF, 1, -HF]], [[-HF, 0, -HF], [-HF, 0, HF], [-HF, 1, HF], [-HF, 1, -HF]]]),
  stud: drum(SMALL ? 8 : 12), cyl: drum(SMALL ? 14 : 22), cone: drum(SMALL ? 12 : 18, .12),
  // a roof tile: high side at -x, low lip at +x
  wedge: facets([[[-HF, 1, -HF], [-HF, 1, HF], [HF, .12, HF], [HF, .12, -HF]], [[HF, 0, -HF], [HF, 0, HF], [HF, .12, HF], [HF, .12, -HF]], [[-HF, 0, HF], [HF, 0, HF], [HF, .12, HF], [-HF, 1, HF]], [[-HF, 0, -HF], [HF, 0, -HF], [HF, .12, -HF], [-HF, 1, -HF]], [[-HF, 0, -HF], [-HF, 0, HF], [-HF, 1, HF], [-HF, 1, -HF]]]),
};
// The same round pieces with fewer sides, for far away. A change comes only where it moves an edge by less than half a dot, so nobody sees it: [how far, shape]
const LITE = { stud: [[.036, drum(9)], [.059, drum(7)], [.115, drum(5)]], water: [], bloom: [] }; if (SMALL) LITE.stud.shift();
for (const seg of SMALL ? [8, 6, 5] : [10, 8, 6, 5]) { // water: a round plate with its stud
  const P = [], Q = [], put = (x, y, z, a, b, c) => { P.push(x, y, z); Q.push(a, b, c) };
  for (const [r, y0, y1] of [[.49, 0, .66], [.28, .66, 1]]) for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, b = (i + 1) / seg * TAU, A = [cos(a), sin(a)], B = [cos(b), sin(b)];
    put(A[0] * r, y0, A[1] * r, A[0], 0, A[1]); put(A[0] * r, y1, A[1] * r, A[0], 0, A[1]); put(B[0] * r, y0, B[1] * r, B[0], 0, B[1]);
    put(B[0] * r, y0, B[1] * r, B[0], 0, B[1]); put(A[0] * r, y1, A[1] * r, A[0], 0, A[1]); put(B[0] * r, y1, B[1] * r, B[0], 0, B[1]);
    if (i && i < seg - 1) { put(r, y1, 0, 0, 1, 0); put(B[0] * r, y1, B[1] * r, 0, 1, 0); put(A[0] * r, y1, A[1] * r, 0, 1, 0) }
  } if (SHAPES.water) LITE.water.push([{ 8: .08, 6: .14, 5: .2 }[seg], shape(P, Q)]); else SHAPES.water = shape(P, Q);
}
{ // flower: five petals round a yellow middle
  const F = [], G = [], C = [], tri = (l, n, c) => { for (const p of l) { F.push(...p); G.push(...n); C.push(c) } };
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = .36, p = (t, r, y) => [cos(t) * r, y, sin(t) * r]; tri([p(a, .05, .5), p(a + q, .4, .72), p(a - q, .4, .72)], [0, 1, 0], 0); tri([p(a + q, .4, .72), p(a, .5, .62), p(a - q, .4, .72)], [cos(a) * .4, .9, sin(a) * .4], 0) }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, p = (t, r, y) => [cos(t) * r, y, sin(t) * r]; tri([[0, 1, 0], p(b, .15, .92), p(a, .15, .92)], [0, 1, 0], 1); tri([p(a, .15, .92), p(b, .15, .92), p(b, .17, .5)], [cos(a), .4, sin(a)], 1); tri([p(a, .15, .92), p(b, .17, .5), p(a, .17, .5)], [cos(a), .4, sin(a)], 1) }
  SHAPES.bloom = shape(F, G, { aCore: C }); F.length = G.length = C.length = 0;
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = .4, p = (t, r, y) => [cos(t) * r, y, sin(t) * r]; tri([p(a, .05, .5), p(a + q, .46, .68), p(a - q, .46, .68)], [0, 1, 0], 0) } for (let i = 0; i < 2; i++) { const p = (t, r, y) => [cos(t) * r, y, sin(t) * r], a = i * PI; tri([p(a, .17, .9), p(a + PI, .17, .9), p(a + PI / 2, .17, .9)], [0, 1, 0], 1) }
  LITE.bloom.push([.072, shape(F, G, { aCore: C })]); for (const k in SHAPES) weld(SHAPES[k]); for (const k in LITE) for (const e of LITE[k]) weld(e[1]);
}
const FORMS = new Set; // meshes that change to a lighter shape far away
function lite(m, type, a, b) { // a, b: two corners of the space the mesh fills
  const L = LITE[type]; if (!L) return; const fx = m.geometry.attributes.aFx, f = m.userData.forms = { m, a, b, type, n: 0, at: L.map(e => e[0]), G: [m.geometry, ...L.map(e => wear(new THREE.BufferGeometry, e[1]).setAttribute('aFx', fx))] }; FORMS.add(f);
}
function lighten(eye, dots) { // dots: how much of the picture one unit fills, seen from one unit away
  for (const f of FORMS) { const e = f.m.matrixWorld.elements, a = f.a, b = f.b, x = eye.x - e[12], y = eye.y - e[13], z = eye.z - e[14], d = hypot(max(a[0] - x, 0, x - b[0]), max(a[1] - y, 0, y - b[1]), max(a[2] - z, 0, z - b[2])) / dots; let n = 0; while (n < f.at.length && d > f.at[n]) n++; if (n !== f.n) { f.n = n; f.m.geometry = f.G[n] } }
}
function unmake(m) { const f = m.userData.forms; for (const g of f ? f.G : [m.geometry]) shed(g); FORMS.delete(f); m.dispose() } // the shapes are shared, so only the mesh's own part is freed

/* ---------- the building kit: collects pieces, then makes one mesh per shape ---------- */
const KITMAT = {}, KITSHADE = {}, kitMat = k => KITMAT[k] ||= plastic(k, k === 'BLOOM' ? { side: THREE.DoubleSide, roughness: .5 } : {}), kitShade = k => KITSHADE[k] ||= shadowOf(k);
const cell = (x, z) => (floor(z) + HALF) * SIDE + floor(x) + HALF, inside = (x, z) => x >= -HALF && x < HALF && z >= -HALF && z < HALF;
const TOP = new Float32Array(SIDE * SIDE).fill(-9), TOPC = new Array(SIDE * SIDE).fill(''); // highest thing over each stud and its colour: for flying, soft shading and the map
const topPix = new Uint8Array(SIDE * SIDE); { const t = new THREE.DataTexture(topPix, SIDE, SIDE, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; U.uTop.value = t }
let topOld = true; const topChanged = () => { topOld = true }; function freshTop() { if (!topOld) return false; topOld = false; for (let i = 0; i < topPix.length; i++) topPix[i] = clamp((TOP[i] + 12) / 64) * 255; U.uTop.value.needsUpdate = true; return true }
const SQUARE = { stud: 32, box: 48, bloom: 48, water: 48 }; // how wide the squares of big sets are, in studs
class Kit {
  constructor() { this.p = { box: [], stud: [], cyl: [], cone: [], wedge: [], bloom: [], water: [], fall: [] }; this.under = new Set(); this.sets = {}; this.set = ''; this.born = 0; this.tops = {} }
  add(type, x, y, z, sx, sy, sz, c, o = {}) {
    const p = { x, y, z, sx, sy, sz, c, ry: o.ry || 0, rz: o.rz || 0, t: o.t ?? this.when(y), glow: o.glow || 0, sway: o.sway || 0, k: o.k ?? 0, set: this.set, v: o.v ?? (rnd() - .5) * .1 }; this.p[type].push(p);
    if (type !== 'stud' && type !== 'bloom' && type !== 'water' && type !== 'fall' && !o.thin) for (let ex = (abs(sin(p.ry)) > .5 ? sz : sx) / 2, ez = (abs(sin(p.ry)) > .5 ? sx : sz) / 2, i = floor(x - ex + .01); i < x + ex - .01; i++) for (let j = floor(z - ez + .01); j < z + ez - .01; j++) if (inside(i, j)) { const n = cell(i, j), q = this.tops[this.set] ||= new Map; if ((q.get(n)?.[0] ?? -99) < y + sy) q.set(n, [y + sy, c]) } return p;
  }
  when(y) { return this.born > 1e8 ? 1e9 : this.born + y * .07 + rnd() * .22 }
  // a brick on the stud grid: corner cell, height in plates
  brick(cx, py, cz, w, hp, d, c, o = {}) {
    const y = py * PLATE; o = { t: this.when(y), v: (rnd() - .5) * .1, k: o.studs === false ? 4 : 0, ...o }; const p = this.add('box', cx + w / 2, y, cz + d / 2, w, hp * PLATE, d, c, o); if (o.studs === false) return p;
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) this.add('stud', cx + i + .5, y + hp * PLATE, cz + j + .5, .6, .2, .6, c, o).on = `${cx + i},${cz + j},${py + hp}`;
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) this.under.add(`${cx + i},${cz + j},${py}|${this.set}`); return p;
  }
  // greedy bricks over a map of cells: "x,z" -> colour
  layer(cells, py, hp, o = {}) {
    const done = new Set, sizes = o.sizes || [[4, 2], [2, 4], [3, 2], [2, 3], [2, 2], [4, 1], [1, 4], [3, 1], [1, 3], [2, 1], [1, 2], [1, 1]], keys = [...cells.keys()].map(k => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    for (const [x, z] of keys) {
      if (done.has(x + ',' + z)) continue; const v = cells.get(x + ',' + z), list = rnd() < .4 ? sizes.slice(floor(rnd() * 4)) : sizes; let b = [1, 1];
      for (const [w, d] of list) { let ok = 1; for (let i = 0; i < w && ok; i++) for (let j = 0; j < d; j++) { const k = (x + i) + ',' + (z + j); if (done.has(k) || cells.get(k) !== v) { ok = 0; break } } if (ok) { b = [w, d]; break } }
      for (let i = 0; i < b[0]; i++) for (let j = 0; j < b[1]; j++) done.add((x + i) + ',' + (z + j));
      const q = { t: this.when(py * PLATE), v: (rnd() - .5) * .1, k: o.studs === false ? 4 : 0, ...o }, low = o.deep ? o.deep(x, z, b[0], b[1]) : py; if (o.time) q.t = o.time(x, z);
      this.brick(x, low, z, b[0], py + hp - low, b[1], v, { ...q, studs: false });
      if (o.studs !== false) for (let i = 0; i < b[0]; i++) for (let j = 0; j < b[1]; j++) { const on = `${x + i},${z + j},${py + hp}`; this.add('stud', x + i + .5, (py + hp) * PLATE, z + j + .5, .6, .2, .6, v, q).on = on }
      for (let i = 0; i < b[0]; i++) for (let j = 0; j < b[1]; j++) this.under.add(`${x + i},${z + j},${low}|${this.set}`);
    }
  }
  // Big sets are split into squares: a square outside the picture is not drawn at all, and a far one gets the lighter shape. whole: keep it in one piece
  make(scene, whole) {
    const mats = { box: 'BOX', stud: 'ROUND', cyl: 'ROUND', cone: 'SOLO', wedge: 'PART', bloom: 'BLOOM', water: 'WATER', fall: 'FALL' }, geo = { ...SHAPES, fall: SHAPES.stud }, M = new THREE.Matrix4, Q = new THREE.Quaternion, E = new THREE.Euler, c = new THREE.Color, V = new THREE.Vector3, S = new THREE.Vector3; this.mesh = {}; this.l = {};
    this.p.stud = this.p.stud.filter(s => !s.on || !(this.under.has(s.on + '|' + s.set) || this.under.has(s.on + '|')));
    for (const t in this.p) {
      const all = this.p[t], T = new Map, w = SQUARE[t]; if (!all.length) continue; if (t === 'cyl' && all.some(p => p.sx > 13)) { T.set(t, all.filter(p => p.sx <= 13)); T.set(t + ' puff', all.filter(p => p.sx > 13)) } else if (whole || !w || all.length < 600) T.set(t, all); else for (const p of all) { const k = max(abs(p.x), abs(p.z)) < HALF ? `${t} ${floor((p.x + HALF) / w)} ${floor((p.z + HALF) / w)}` : `${t} out ${p.x > 0} ${p.z > 0}`; T.has(k) ? T.get(k).push(p) : T.set(k, [p]) }
      for (const [key, L] of T) {
        const n = L.length; if (!n) continue; const g = wear(new THREE.BufferGeometry, geo[t]), fx = new Float32Array(n * 4), m = new THREE.InstancedMesh(g, kitMat(mats[t]), n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        L.forEach((p, i) => {
          M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.ry, p.rz)), S.set(p.sx, p.sy, p.sz)); m.setMatrixAt(i, M);
          m.setColorAt(i, c.set(p.c).multiplyScalar(1 + p.v)); fx.set([p.t, p.glow, p.sway, p.k], i * 4); p.i = i; p.type = key;
          if (p.set) ((this.sets[p.set] ||= {})[key] ||= []).push(i); const r = hypot(p.sx, p.sz) / 2 + (p.rz ? p.sy : 0), up = p.rz ? p.sx : 0; lo[0] = min(lo[0], p.x - r); hi[0] = max(hi[0], p.x + r); lo[1] = min(lo[1], p.y - up); hi[1] = max(hi[1], p.y + p.sy + up); lo[2] = min(lo[2], p.z - r); hi[2] = max(hi[2], p.z + r);
        });
        g.setAttribute('aFx', new THREE.InstancedBufferAttribute(fx, 4)); m.receiveShadow = true; m.userData.fine = t === 'stud' || t === 'bloom'; lite(m, t, lo, hi);
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1] + 15) / 2, (lo[2] + hi[2]) / 2), hypot(hi[0] - lo[0], hi[1] + 15 - lo[1], hi[2] - lo[2]) / 2 + 2); m.frustumCulled = t !== 'fall'; // pieces land from 15 above
        m.castShadow = t === 'box' || key === 'cyl' || t === 'cone' || t === 'wedge'; if (m.castShadow) m.customDepthMaterial = kitShade(mats[t]); m.matrixAutoUpdate = false; scene.add(m); this.mesh[key] = m; this.l[key] = L;
      }
    } this.raise('');
  }
  raise(set) { for (const [n, [y, c]] of this.tops[set] || []) if (y >= TOP[n]) { TOP[n] = y; TOPC[n] = c } topChanged() }
  drop(scene) { for (const t in this.mesh) { scene.remove(this.mesh[t]); unmake(this.mesh[t]) } }
  hide(pieces) { const M = new Set; for (const p of pieces) { const m = this.mesh[p.type]; if (!m || p.i == null) continue; m.geometry.attributes.aFx.setX(p.i, 1e9); M.add(m) } for (const m of M) m.geometry.attributes.aFx.needsUpdate = true }
  // pieces of a hidden set fly in one after another, starting at time t
  show(set, t, gap = .022) {
    const s = this.sets[set]; let last = 0; for (const k in s) {
      const a = this.mesh[k].geometry.attributes.aFx, L = this.l[k]; for (const i of s[k]) { const d = L[i].order ?? 0; a.setX(i, t + d); last = max(last, d) } a.needsUpdate = true
    } this.raise(set); return last;
  }
  // give every piece of a set its place in the queue: bottom to top
  queue(set, time) {
    const all = []; for (const k in this.p) for (const p of this.p[k]) if (p.set === set) all.push(p); let lo = 1e9, hi = -1e9; for (const p of all) { lo = min(lo, p.y); hi = max(hi, p.y) }
    for (const p of all) p.order = (p.y - lo) / max(hi - lo, .1) * time + rnd() * .18;
  }
}

/* ---------- models painted in blocks: hidden blocks are dropped, the rest become bricks ---------- */
class Blocks {
  constructor() { this.m = new Map }
  at(x, y, z) { return this.m.get(x + ',' + y + ',' + z) }
  put(x, y, z, c) { c === null ? this.m.delete(x + ',' + y + ',' + z) : this.m.set(x + ',' + y + ',' + z, c); return this }
  box(x, y, z, w, hh, d, c) { for (let i = 0; i < w; i++) for (let k = 0; k < hh; k++) for (let j = 0; j < d; j++) this.put(x + i, y + k, z + j, typeof c === 'function' ? c(x + i, y + k, z + j) : c); return this }
  disc(r, y, c, cx = 0, cz = 0) { for (let i = floor(cx - r); i <= cx + r; i++) for (let j = floor(cz - r); j <= cz + r; j++) { const u = i + .5 - cx, v = j + .5 - cz; if (hypot(u, v) <= r) this.put(i, y, j, typeof c === 'function' ? c(u, v, y) : c) } return this }
  build(K, ox, py, oz, hp = 3, o = {}) {
    const by = {}, low = min(...[...this.m.keys()].map(k => +k.split(',')[1]));
    for (const [k, c] of this.m) {
      const [x, y, z] = k.split(',').map(Number), f = (a, b, d) => this.m.has((x + a) + ',' + (y + b) + ',' + (z + d));
      if ((y === low || f(0, -1, 0)) && f(0, 1, 0) && f(1, 0, 0) && f(-1, 0, 0) && f(0, 0, 1) && f(0, 0, -1)) continue; (by[y] ||= new Map).set((x + ox) + ',' + (z + oz), c);
    } for (const y in by) K.layer(by[y], py + y * hp, hp, { ...o, ...(o.at ? o.at(+y) : {}) });
  }
}

/* ---------- small moving things: one merged mesh each, with soft edges ---------- */
const BEVEL = (() => {
  const id = (c, a) => c * 3 + a, I = [], C = i => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
  for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const q = []; for (let c = 0; c < 8; c++) if ((c >> a & 1) === s) q.push(c); I.push([q[0], q[1], q[3], a, a, a], [q[0], q[3], q[2], a, a, a]) }
  for (let e = 0; e < 3; e++) for (let c = 0; c < 8; c++) if (!(c >> e & 1)) { const o = c | 1 << e, a = (e + 1) % 3, b = (e + 2) % 3; I.push([c, o, o, a, a, b], [c, o, c, a, b, b]) }
  for (let c = 0; c < 8; c++) I.push([c, c, c, 0, 1, 2]);
  return { id, I, C };
})();
function softBox(w, hh, d, b = .1) {
  const H = [w / 2, hh / 2, d / 2], P = [], Q = [], { I, C } = BEVEL; b = min(b, ...H.map(e => e * .95));
  const v = (c, a) => { const s = C(c); return [0, 1, 2].map(k => s[k] * (k === a ? H[k] : H[k] - b)) }, n = (c, a) => [0, 1, 2].map(k => k === a ? C(c)[k] : 0);
  for (const t of I) {
    let l = [[t[0], t[3]], [t[1], t[4]], [t[2], t[5]]]; const [p, q, r] = l.map(e => v(...e)), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], x = [u[1] * w2[2] - u[2] * w2[1], u[2] * w2[0] - u[0] * w2[2], u[0] * w2[1] - u[1] * w2[0]];
    const N = l.map(e => n(...e)).reduce((s, e) => [s[0] + e[0], s[1] + e[1], s[2] + e[2]]); if (x[0] * N[0] + x[1] * N[1] + x[2] * N[2] < 0) l = [l[0], l[2], l[1]]; for (const e of l) { P.push(...v(...e)); Q.push(...n(...e)) }
  } return shape(P, Q);
}
const BALLS = {}, ballShape = s => BALLS[s] ||= new THREE.SphereGeometry(1, s, round(s * .7)).toNonIndexed();
class Toy {
  constructor() { this.P = []; this.N = []; this.C = []; this.G = [] }
  put(g, x, y, z, c, o = {}) {
    if (g.index) g = g.toNonIndexed(); const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ')), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), R = new THREE.Matrix3().getNormalMatrix(M);
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3, k = new THREE.Color(c); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(R).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(k.r, k.g, k.b); this.G.push(o.glow || 0) } return this;
  }
  box(w, hh, d, x, y, z, c, o = {}) { return this.put(softBox(w, hh, d, o.b ?? .09), x, y + (o.mid ? 0 : hh / 2), z, c, o) } // y is the bottom
  cyl(a, b, hh, x, y, z, c, o = {}) { return this.put(new THREE.CylinderGeometry(a, b, hh, o.seg || 14), x, y + (o.mid ? 0 : hh / 2), z, c, o) } // top and bottom radius
  ball(r, x, y, z, c, o = {}) { return this.put(ballShape(o.seg || 12), x, y, z, c, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }) }
  stud(x, y, z, c, s = 1) { return this.cyl(.3 * s, .3 * s, .2 * s, x, y, z, c, { seg: 12 }) }
  brick(w, hh, d, x, y, z, c, o = {}) { this.box(w, hh, d, x, y, z, c, o); for (let i = 0; i < w - .1; i++) for (let j = 0; j < d - .1; j++) this.stud(x - w / 2 + .5 + i, y + hh, z - d / 2 + .5 + j, c); return this }
  geo() { const g = shape(this.P, this.N, { aGlow: this.G }); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); return weld(g) }
  mesh(mat = TOY, cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m }
}
const TOY = plastic('TOY'), COPPER = plastic('TOY', { metalness: .92, roughness: .24, envMapIntensity: 1.25 });
// many copies of one toy, moved from code. own: the code that uses it sets how many are drawn
const CROWDSHADE = new THREE.MeshDepthMaterial(SHADE); THREE.InstancedMesh.prototype.customDepthMaterial = CROWDSHADE;
const CROWDS = new Set, NOWHERE = new THREE.Sphere(new THREE.Vector3, -1e9), fitCrowds = () => { for (const c of CROWDS) { const m = c.m; if (!m.parent) { CROWDS.delete(c); m.frustumCulled = false; continue } if (!c.own) { while (c.top && !c.on[c.top - 1]) c.top--; m.count = c.top } m.frustumCulled = !m.count } }; // an empty crowd is nowhere, so it is not sent to the card
class Crowd {
  constructor(scene, geo, n, mat, cast = true) {
    this.on = new Uint8Array(n); this.top = 0; CROWDS.add(this);
    const g = geo.clone(); if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); g.setAttribute('aFx', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map((v, i) => i % 4 === 0 ? -99 : i % 4 === 3 ? 3 : 0), 4));
    this.m = new THREE.InstancedMesh(g, mat || CROWD, n); this.m.frustumCulled = false; this.m.boundingSphere = NOWHERE; this.m.castShadow = cast; this.m.receiveShadow = true; this.n = n; this.M = new THREE.Matrix4; this.o = new THREE.Object3D; this.c = new THREE.Color; for (let i = 0; i < n; i++) { this.hide(i); this.m.setColorAt(i, this.c.set('#fff')) } scene.add(this.m);
  }
  put(i, x, y, z, s = 1, ry = 0, rx = 0, rz = 0, sy = s, sz = s) { const o = this.o; this.on[i] = s || sy || sz ? 1 : 0; if (i >= this.top) this.top = i + 1; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(s, sy, sz); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.instanceMatrix.needsUpdate = true }
  set(i, M) { this.on[i] = 1; if (i >= this.top) this.top = i + 1; this.m.setMatrixAt(i, M); this.m.instanceMatrix.needsUpdate = true }
  hide(i) { this.on[i] = 0; this.m.setMatrixAt(i, this.M.makeScale(0, 0, 0)); this.m.instanceMatrix.needsUpdate = true }
  paint(i, c) { this.m.setColorAt(i, this.c.set(c)); this.m.instanceColor.needsUpdate = true }
  glow(i, v) { this.m.geometry.attributes.aFx.setY(i, v); this.m.geometry.attributes.aFx.needsUpdate = true }
}
const CROWD = plastic('SOLO', { vertexColors: true });
