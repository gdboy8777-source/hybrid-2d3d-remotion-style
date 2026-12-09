import {useFrame, useThree} from '@react-three/fiber';
import {useLayoutEffect, useMemo} from 'react';
import {
  DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene,
  ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, NearestFilter, LinearFilter,
} from 'three';
import type {Grade} from '../theme';
import {OUTLINE_RES} from './materials';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 res; uniform float near; uniform float far;
uniform float focus; uniform float aperture; uniform float maxCoc;
uniform float time; uniform float bloom; uniform float grain; uniform float vig;
uniform float sat; uniform float expo; uniform vec3 tint; uniform vec3 lift;
uniform int taps;

float lin(float d){ float z = d*2.0-1.0; return (2.0*near*far)/(far+near - z*(far-near)); }
float cocAt(float z){ return min(maxCoc, aperture * abs(z - focus) / max(z, 0.01) * 60.0) * (res.y/1080.0); }
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }

void main(){
  vec2 px = 1.0/res;
  float z0 = lin(texture2D(tDepth, vUv).r);
  float c0 = cocAt(z0);
  vec3 acc = texture2D(tColor, vUv).rgb; float wsum = 1.0;
  if (c0 > 0.6) {
    acc = vec3(0.0); wsum = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= taps) break;
      float fi = float(i);
      float r = sqrt((fi + 0.5) / float(taps));
      float a = fi * 2.39996323;
      vec2 off = vec2(cos(a), sin(a)) * r * c0;
      vec2 uv = vUv + off * px;
      float zs = lin(texture2D(tDepth, uv).r);
      float cs = cocAt(zs);
      float dist = r * c0;
      float w = (zs > z0) ? 1.0 : clamp(cs / max(dist, 0.5), 0.0, 1.0);
      vec3 s = texture2D(tColor, uv).rgb;
      w *= 1.0 + 5.0 * max(luma(s) - 1.0, 0.0);      // bokeh highlights
      acc += s * w; wsum += w;
    }
    acc /= max(wsum, 0.0001);
  }
  // cheap two-ring bloom on the HDR target
  vec3 bl = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236;
    vec2 d = vec2(cos(a), sin(a));
    vec3 s1 = texture2D(tColor, vUv + d * px * 14.0 * (res.y/1080.0)).rgb;
    vec3 s2 = texture2D(tColor, vUv + d * px * 42.0 * (res.y/1080.0)).rgb;
    bl += max(s1 - 1.0, 0.0) * 0.55 + max(s2 - 0.95, 0.0) * 0.45;
  }
  vec3 c = acc + bl / 12.0 * bloom * 2.2;
  c *= expo;
  float l = luma(c); c = mix(vec3(l), c, sat);
  c *= tint;
  // v3: black lift must NOT touch the ink line (source ink is ~#000112, v2 lifted it to lum ~45 = 'blue pencil' look)
  c += lift * (1.0 - clamp(c, 0.0, 1.0)) * smoothstep(0.004, 0.05, luma(c));
  c = aces(c * 0.95);
  c *= 0.84;   // v3: source white-point: windows #acb0c8, heads #ababb9, nothing in the picture is pure white (v2 peaked at lum 228-255)
  vec2 q = vUv - 0.5; q.x *= res.x/res.y;
  c *= 1.0 - vig * smoothstep(0.30, 1.05, length(q) * 1.15);
  c += (hash(vUv * res + time) - 0.5) * grain;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export type PostProps = {
  focus: number;       // world distance of the focal plane
  aperture: number;    // 0 = everything sharp
  grade: Grade;
  frame: number;
  quality?: number;    // DOF taps (16..64)
};

/**
 * Takes over the render loop: scene -> HDR render-target (MSAA + depth) -> DOF + bloom + grade + vignette + grain.
 * This is the "2D-in-the-pipeline" half of the hybrid look.
 */
export const Post = ({focus, aperture, grade, frame, quality = 40}: PostProps) => {
  const {gl, scene, camera} = useThree();
  const rig = useMemo(() => {
    const depth = new DepthTexture(4, 4);
    depth.type = UnsignedIntType;
    depth.minFilter = depth.magFilter = NearestFilter;
    const rt = new WebGLRenderTarget(4, 4, {type: HalfFloatType, samples: 4, depthTexture: depth, minFilter: LinearFilter, magFilter: LinearFilter});
    const mat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: {value: rt.texture}, tDepth: {value: depth}, res: {value: new Vector2(1, 1)},
        near: {value: 0.1}, far: {value: 90}, focus: {value: 4}, aperture: {value: 0.5}, maxCoc: {value: 26},
        time: {value: 0}, bloom: {value: 0.5}, grain: {value: 0.04}, vig: {value: 0.5}, sat: {value: 0.8}, expo: {value: 1},
        tint: {value: new Vector3(1, 1, 1)}, lift: {value: new Vector3()}, taps: {value: 40},
      },
    });
    const qs = new Scene();
    qs.add(new Mesh(new PlaneGeometry(2, 2), mat));
    return {rt, mat, qs, qc: new OrthographicCamera(-1, 1, 1, -1, 0, 1)};
  }, []);

  useLayoutEffect(() => () => { rig.rt.dispose(); rig.mat.dispose(); }, [rig]);

  useFrame(() => {
    const v = new Vector2();
    gl.getDrawingBufferSize(v);
    if (rig.rt.width !== v.x || rig.rt.height !== v.y) rig.rt.setSize(v.x, v.y);
    const u = rig.mat.uniforms;
    u.res.value.copy(v); OUTLINE_RES.value.copy(v);
    const cam = camera as PerspectiveCamera;
    u.near.value = cam.near; u.far.value = cam.far;
    u.focus.value = focus; u.aperture.value = aperture; u.time.value = frame * 1.37;
    u.bloom.value = grade.bloom; u.grain.value = grade.grain; u.vig.value = grade.vig;
    u.sat.value = grade.sat; u.expo.value = grade.expo; u.taps.value = quality;
    u.tint.value.set(...grade.tint); u.lift.value.set(...grade.lift);
    gl.setRenderTarget(rig.rt);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.clear();
    gl.render(rig.qs, rig.qc);
  }, 1);
  return null;
};
