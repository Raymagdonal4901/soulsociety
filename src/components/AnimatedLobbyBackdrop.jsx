import React, { useEffect, useRef, useState } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

// Gentle, realistic WebGL sky & sakura shader:
// - Keeps all shrine architecture, side buildings, roofs, torii, and courtyard paving 100% rigid & razor-sharp
// - Softly sways sakura blossom clusters along branches with slow, organic multi-wave wind
// - Smoothly drifts soft twilight clouds across the upper sky behind trees, roofs, and moon
const FRAGMENT_SHADER = `
  precision mediump float;
  uniform sampler2D u_tex;
  uniform float u_time;
  varying vec2 v_uv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float cloudFbm(vec2 p) {
    float v = 0.0;
    v += 0.52 * valueNoise(p);
    v += 0.28 * valueNoise(p * 2.03 + vec2(5.2, 1.3));
    v += 0.14 * valueNoise(p * 4.07 + vec2(1.7, 9.2));
    v += 0.06 * valueNoise(p * 8.11 + vec2(8.3, 2.8));
    return v;
  }

  // Strictly isolates open indigo/lavender twilight sky & clouds while excluding dark slate roofs & moon
  float isSkyTone(vec3 c) {
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    float blueLevel = smoothstep(0.35, 0.43, c.b);
    float blueOverRed = smoothstep(0.11, 0.18, c.b - c.r);
    float blueOverGreen = smoothstep(0.10, 0.17, c.b - c.g);
    float notMoon = 1.0 - smoothstep(0.70, 0.85, lum);
    return blueLevel * blueOverRed * blueOverGreen * notMoon;
  }

  // Strictly isolates pink/rose sakura flower petals (never matches wood, slate roofs, stone, or red torii)
  float isSakuraTone(vec3 c) {
    float pinkRed = smoothstep(0.45, 0.56, c.r);
    float pinkBlue = smoothstep(0.30, 0.40, c.b);
    float pinkGreen = smoothstep(0.22, 0.30, c.g);
    float redOverGreen = smoothstep(0.07, 0.16, c.r - c.g);
    float blueBalance = smoothstep(-0.02, 0.06, c.b - c.g * 0.88);
    return pinkRed * pinkBlue * pinkGreen * redOverGreen * blueBalance;
  }

  void main() {
    vec2 uv = v_uv;
    vec4 base = texture2D(u_tex, uv);

    // ------------------------------------------------------------------
    // 1. ULTRA-SMOOTH, GENTLE SAKURA BLOSSOM SWAY ON BRANCHES
    // ------------------------------------------------------------------
    float pinkness = isSakuraTone(base.rgb);
    float branchHeightMask = 1.0 - smoothstep(0.76, 0.88, uv.y);

    // Protect inner shrine entrance & foreground flags/steps just in case
    float shrineInteriorMask = 1.0 - (
      smoothstep(0.36, 0.41, uv.x)
      * (1.0 - smoothstep(0.59, 0.64, uv.x))
      * smoothstep(0.48, 0.56, uv.y)
    );
    float activeFlowerArea = branchHeightMask * shrineInteriorMask;

    // Slow, calm breeze with natural soft swell (gentle & fluid, zero jitter)
    float slowSwell = sin(u_time * 0.65 + uv.x * 2.2 + uv.y * 2.6) * 0.65
                    + sin(u_time * 1.15 - uv.x * 3.8 + uv.y * 4.2) * 0.35;
    float softBreathX = sin(u_time * 1.45 + uv.x * 13.0 + uv.y * 10.0) * 0.55
                      + cos(u_time * 0.95 - uv.x * 19.0 + uv.y * 14.0) * 0.45;
    float softBreathY = cos(u_time * 1.25 + uv.x * 11.0 - uv.y * 12.0) * 0.60
                      + sin(u_time * 0.85 + uv.x * 16.0) * 0.40;

    // Subtle displacement (~2.5-3.5px) for natural realism
    vec2 flowerOffset = vec2(
      (slowSwell * 0.0022 + softBreathX * 0.0014) * activeFlowerArea,
      (cos(u_time * 0.78 + uv.x * 4.5) * 0.0009 + softBreathY * 0.0011) * activeFlowerArea
    );

    vec2 displacedUv = clamp(uv - flowerOffset, vec2(0.001), vec2(0.999));
    vec4 warpedSample = texture2D(u_tex, displacedUv);

    // Only animate sakura pixels & blossom edges against sky; buildings/roofs/plaza stay 100% locked
    float sampleIsSakura = isSakuraTone(warpedSample.rgb);
    float baseIsSky = isSkyTone(base.rgb);
    float insideCluster = pinkness * sampleIsSakura;
    float petalAgainstSky = baseIsSky * sampleIsSakura * 0.85;
    float flowerBlend = clamp(max(insideCluster, petalAgainstSky) * activeFlowerArea, 0.0, 1.0);

    vec4 color = mix(base, warpedSample, flowerBlend);

    // ------------------------------------------------------------------
    // 2. SLOW, SILKY DRIFTING CLOUDS IN THE UPPER TWILIGHT SKY
    // ------------------------------------------------------------------
    float skyBand = 1.0 - smoothstep(0.35, 0.46, uv.y);
    float moonDist = length((uv - vec2(0.622, 0.088)) * vec2(1.77, 1.0));
    float moonProtect = smoothstep(0.06, 0.12, moonDist);
    float skyMask = isSkyTone(color.rgb) * skyBand * moonProtect * (1.0 - pinkness) * (1.0 - petalAgainstSky);

    if (skyMask > 0.01) {
      // Very gentle billowing of existing painted clouds (strictly inside sky pixels)
      vec2 cloudShift = vec2(
        sin(u_time * 0.24 + uv.y * 5.0) * 0.0032,
        cos(u_time * 0.18 + uv.x * 3.5) * 0.0010
      );
      vec2 cloudSampleUv = clamp(uv - cloudShift, vec2(0.001), vec2(0.999));
      vec4 shiftedSky = texture2D(u_tex, cloudSampleUv);
      float shiftedIsSky = isSkyTone(shiftedSky.rgb);
      color.rgb = mix(color.rgb, shiftedSky.rgb, skyMask * shiftedIsSky * 0.55);

      // Smoothly drifting upper & mid cloud wisps gliding slowly left-to-right
      float wisp1 = cloudFbm(vec2(uv.x * 3.2 - u_time * 0.0085, uv.y * 6.2 + 1.4));
      float wisp2 = cloudFbm(vec2(uv.x * 5.1 - u_time * 0.0135 + 3.7, uv.y * 8.8 + 4.1));

      float cloudSoft1 = smoothstep(0.45, 0.72, wisp1);
      float cloudCore1 = smoothstep(0.56, 0.78, wisp1);
      float cloudSoft2 = smoothstep(0.48, 0.74, wisp2);

      // Soft vertical fade so clouds glide naturally across the sky without harsh boundaries
      float skyAltitude = smoothstep(0.01, 0.08, uv.y) * (1.0 - smoothstep(0.25, 0.41, uv.y));

      vec3 cloudMidTone = vec3(0.36, 0.38, 0.65);
      vec3 cloudLightTone = vec3(0.52, 0.54, 0.82);

      color.rgb = mix(color.rgb, cloudMidTone, cloudSoft1 * skyAltitude * skyMask * 0.34);
      color.rgb = mix(color.rgb, cloudLightTone, cloudCore1 * skyAltitude * skyMask * 0.26);
      color.rgb = mix(color.rgb, cloudLightTone, cloudSoft2 * skyAltitude * skyMask * 0.20);
    }

    // ------------------------------------------------------------------
    // 3. SUBTLE WARM LANTERN BREATHING
    // ------------------------------------------------------------------
    float lanternGlow = smoothstep(0.76, 0.96, color.r)
                      * smoothstep(0.48, 0.85, color.g)
                      * (1.0 - smoothstep(0.44, 0.72, color.b));
    float shimmer = 0.96 + 0.05 * sin(u_time * 2.2 + uv.x * 15.0);
    color.rgb *= mix(1.0, shimmer, lanternGlow);

    gl_FragColor = color;
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AnimatedLobbyBackdrop({ src, fallbackSrc, alt = 'Seireitei Courtyard' }) {
  const canvasRef = useRef(null);
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !src) return undefined;

    let cancelled = false;
    let rafId = null;

    const triggerFallback = () => {
      queueMicrotask(() => {
        if (!cancelled) setUseStaticFallback(true);
      });
    };

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) {
      triggerFallback();
      return undefined;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      triggerFallback();
      return undefined;
    }

    const program = gl.createProgram();
    if (!program) {
      triggerFallback();
      return undefined;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      triggerFallback();
      return undefined;
    }

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const texLoc = gl.getUniformLocation(program, 'u_tex');

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const img = new Image();
    if (src.startsWith('http')) {
      img.crossOrigin = 'anonymous';
    }

    let triedFallback = false;
    img.onload = () => {
      if (cancelled) return;
      const natW = img.naturalWidth || 1280;
      const natH = img.naturalHeight || 720;
      const scale = Math.min(1, 2048 / natW);
      canvas.width = Math.round(natW * scale);
      canvas.height = Math.round(natH * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      const startTs = performance.now();
      const render = (now) => {
        if (cancelled) return;
        rafId = requestAnimationFrame(render);
        const elapsedSec = (now - startTs) * 0.001;

        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(texLoc, 0);
        gl.uniform1f(timeLoc, elapsedSec);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      rafId = requestAnimationFrame(render);
    };

    img.onerror = () => {
      if (cancelled) return;
      if (!triedFallback && fallbackSrc) {
        triedFallback = true;
        img.src = fallbackSrc;
      } else {
        setUseStaticFallback(true);
      }
    };

    img.src = src;

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [src, fallbackSrc]);

  if (useStaticFallback) {
    return (
      <img
        src={src}
        alt={alt}
        onError={(e) => {
          if (fallbackSrc && !e.currentTarget.dataset.fallbackTried) {
            e.currentTarget.dataset.fallbackTried = '1';
            e.currentTarget.src = fallbackSrc;
          }
        }}
        className="w-full h-full object-cover object-center filter brightness-95 contrast-105"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      className="w-full h-full object-cover object-center filter brightness-95 contrast-105"
    />
  );
}
