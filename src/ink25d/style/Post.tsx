/**
 * Cinematic post pass – this is what makes the 3D+2D layers read as ONE painted film frame:
 *  depth-aware bokeh DOF (uses the real depth buffer, so 2D sprites in 3D blur by distance),
 *  HDR bloom for gold orbs / windows, whip-pan motion blur, chromatic fringe,
 *  grade (tint/contrast/lift), vignette, animated film grain, cinemascope letterbox.
 */
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';

export interface Grade {
  tint: [number, number, number];
  lift: [number, number, number];
  contrast: number;
  exposure: number;
  vignette: number;
  bloom: number;
  grain: number;
  /** 1 = untouched, <1 desaturates (reference mean S≈0.21 – see docs/ANALYSIS.md) */
  saturation: number;
}
export const DEFAULT_GRADE: Grade = {tint: [0.93, 0.95, 1.06], lift: [0.012, 0.012, 0.03], contrast: 1.08, exposure: 1.0, vignette: 0.55, bloom: 0.55, grain: 0.07, saturation: 1};

const VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 uRes; uniform float uNear; uniform float uFar; uniform float uFocus; uniform float uAperture;
uniform float uWhip; uniform float uFrame; uniform float uBar; uniform float uVig; uniform float uContrast;
uniform float uExposure; uniform float uBloom; uniform float uGrain; uniform float uFade;
uniform vec3 uTint; uniform vec3 uLift; uniform float uSat;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float lin(float d){ float z = d*2.0-1.0; return (2.0*uNear*uFar)/(uFar+uNear - z*(uFar-uNear)); }
vec2 cocAt(vec2 uv){
  float d = lin(texture2D(tDepth, uv).x);
  float c = uAperture * abs(d - uFocus) / max(d, 0.05);
  c = min(c, 46.0) * (uRes.y / 1080.0);
  return vec2(c, d);
}

void main(){
  vec2 px = 1.0 / uRes;
  vec2 cd = cocAt(vUv);
  float R = cd.x; float D = cd.y;
  vec3 col = texture2D(tColor, vUv).rgb;

  if (R > 0.7) {
    vec3 acc = col; float wsum = 1.0;
    float rot = hash(vUv * uRes + uFrame) * 6.2831;
    const int N = 44;
    for (int i = 0; i < N; i++) {
      float fi = float(i) + 0.5;
      float r = sqrt(fi / float(N)) * R;
      float a = fi * 2.399963 + rot;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
      vec2 sc = cocAt(uv);
      vec3 s = texture2D(tColor, uv).rgb;
      float w = 1.0;
      // sharp, closer samples must not bleed onto a blurrier background pixel
      if (sc.y < D - 0.08 * D) w = clamp(sc.x / max(r, 1.0), 0.0, 1.0);
      float l = dot(s, vec3(0.299, 0.587, 0.114));
      w *= 1.0 + l * l * 2.5; // bokeh highlight weighting
      acc += s * w; wsum += w;
    }
    col = acc / wsum;
  } else if (R > 0.0) {
    // soft blend into the blurred regime
  }

  // whip-pan blur + chromatic split
  if (uWhip > 0.01) {
    vec3 wacc = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      float o = (float(i) / 15.0 - 0.5) * uWhip * 0.22;
      float ca = uWhip * 0.012;
      wacc += vec3(texture2D(tColor, vUv + vec2(o + ca, 0.0)).r, texture2D(tColor, vUv + vec2(o, 0.0)).g, texture2D(tColor, vUv + vec2(o - ca, 0.0)).b);
    }
    wacc /= 16.0;
    col = mix(col, wacc, clamp(uWhip * 1.6, 0.0, 1.0));
  }

  // bloom (cheap two-ring)
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 14; i++) {
    float a = float(i) * 0.4488;
    float rr = (i < 7 ? 14.0 : 34.0) * (uRes.y / 1080.0);
    vec3 s = texture2D(tColor, vUv + vec2(cos(a), sin(a)) * rr * px).rgb;
    glow += max(s - vec3(0.95), 0.0);
  }
  col += glow / 14.0 * uBloom * 2.2 * vec3(1.0, 0.86, 0.6);

  // tone map (extended reinhard) -> display gamma
  col *= uExposure;
  col = col * (1.0 + col / 9.0) / (1.0 + col);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col = (col - 0.5) * uContrast + 0.5;
  col = col * uTint + uLift;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, uSat);

  // chromatic fringe at edges
  float dd = distance(vUv, vec2(0.5));
  col *= 1.0 - uVig * smoothstep(0.32, 0.92, dd * 1.25);
  col += (hash(vUv * uRes + uFrame * 1.7) - 0.5) * uGrain;
  col *= (1.0 - uFade);

  float bar = step(0.5 - uBar, abs(vUv.y - 0.5));
  col *= 1.0 - bar;
  gl_FragColor = vec4(col, 1.0);
}
`;

export interface PostProps {
  focus: number;
  aperture: number;
  whip: number;
  frame: number;
  fade: number;
  bar: number;
  grade: Grade;
}

export const Post: React.FC<PostProps> = ({focus, aperture, whip, frame, fade, bar, grade}) => {
  const {gl, size, camera} = useThree();
  const w = Math.round(size.width);
  const h = Math.round(size.height);

  const rig = useMemo(() => {
    const depthTexture = new THREE.DepthTexture(w, h);
    depthTexture.type = THREE.UnsignedIntType;
    const rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4, depthTexture, depthBuffer: true});
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: {value: rt.texture}, tDepth: {value: depthTexture},
        uRes: {value: new THREE.Vector2(w, h)}, uNear: {value: 0.1}, uFar: {value: 80},
        uFocus: {value: 5}, uAperture: {value: 0}, uWhip: {value: 0}, uFrame: {value: 0}, uBar: {value: 0.063},
        uVig: {value: 0.5}, uContrast: {value: 1}, uExposure: {value: 1}, uBloom: {value: 0.5}, uGrain: {value: 0.06}, uFade: {value: 0},
        uSat: {value: 1}, uTint: {value: new THREE.Vector3(1, 1, 1)}, uLift: {value: new THREE.Vector3(0, 0, 0)},
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return {rt, mat, scene, cam};
  }, [w, h]);

  useLayoutEffect(() => () => { rig.rt.dispose(); rig.rt.depthTexture?.dispose(); rig.mat.dispose(); }, [rig]);

  const u = rig.mat.uniforms;
  u.uFocus.value = focus; u.uAperture.value = aperture; u.uWhip.value = whip; u.uFrame.value = frame; u.uBar.value = bar; u.uFade.value = fade;
  u.uVig.value = grade.vignette; u.uContrast.value = grade.contrast; u.uExposure.value = grade.exposure; u.uBloom.value = grade.bloom; u.uGrain.value = grade.grain;
  u.uSat.value = grade.saturation; u.uTint.value.set(...grade.tint); u.uLift.value.set(...grade.lift);

  useFrame(({scene}) => {
    const cam = camera as THREE.PerspectiveCamera;
    u.uNear.value = cam.near; u.uFar.value = cam.far;
    const prevTM = gl.toneMapping;
    gl.toneMapping = THREE.NoToneMapping;
    gl.setRenderTarget(rig.rt);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.clear();
    gl.render(rig.scene, rig.cam);
    gl.toneMapping = prevTM;
  }, 1);

  return null;
};
