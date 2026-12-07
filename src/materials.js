import {
  DataTexture,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  UnsignedByteType,
  MeshPhysicalMaterial,
  NoColorSpace,
} from 'three';

const SPECS = {
  glossy: {
    roughness: 0.035,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.05,
    normalScale: 0,
  },
  matte: {
    roughness: 1,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 0,
    envMapIntensity: 0.22,
    normalScale: 0,
  },
  shagreen: {
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.75,
    map: 'shagreen',
    normalScale: 0.32,
  },
  matte_shagreen: {
    roughness: 1,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 0,
    envMapIntensity: 0.2,
    map: 'matte_shagreen',
    normalScale: 0.48,
  },
  muar: {
    roughness: 0.55,
    metalness: 0.04,
    clearcoat: 0.16,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.55,
    map: 'muar',
    normalScale: 0.28,
  },
};

let cache;

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(size, paint) {
  const data = new Uint8Array(size * size * 4);
  paint(data, size);
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function shagreenNormal(size = 96) {
  const rand = mulberry32(0x5a17c0de);
  const height = new Float32Array(size * size);
  const blobs = 120;
  for (let n = 0; n < blobs; n += 1) {
    const cx = Math.floor(rand() * size);
    const cy = Math.floor(rand() * size);
    const sigma = 1.35 + rand() * 2.15;
    const amp = 0.28 + rand() * 0.8;
    const radius = Math.ceil(sigma * 3);
    for (let y = -radius; y <= radius; y += 1) {
      for (let x = -radius; x <= radius; x += 1) {
        const d2 = x * x + y * y;
        const px = (cx + x + size) % size;
        const py = (cy + y + size) % size;
        height[py * size + px] += amp * Math.exp(-d2 / (2 * sigma * sigma));
      }
    }
  }

  return makeTexture(size, (data) => {
    const bump = 2.15;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const left = height[y * size + (x + size - 1) % size];
        const right = height[y * size + (x + 1) % size];
        const down = height[((y + size - 1) % size) * size + x];
        const up = height[((y + 1) % size) * size + x];
        let nx = (left - right) * bump;
        let ny = (down - up) * bump;
        let nz = 1;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv;
        ny *= inv;
        nz *= inv;
        const offset = (y * size + x) * 4;
        data[offset] = Math.round((nx * 0.5 + 0.5) * 255);
        data[offset + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[offset + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[offset + 3] = 255;
      }
    }
  });
}

function flatNormal() {
  return makeTexture(1, (data) => {
    data[0] = 128;
    data[1] = 128;
    data[2] = 255;
    data[3] = 255;
  });
}

function variant(base, repeatX, repeatY) {
  const texture = base.clone();
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;
  return texture;
}

function maps() {
  if (cache) return cache;
  const base = shagreenNormal(96);
  cache = {
    flat: flatNormal(),
    shagreen: variant(base, 16, 16),
    matte_shagreen: variant(base, 14, 14),
    muar: variant(base, 3.2, 22),
  };
  return cache;
}

export function hasTexture(id) {
  return Object.prototype.hasOwnProperty.call(SPECS, id);
}

export function createPaintMaterial() {
  return new MeshPhysicalMaterial({
    color: '#f1f1ea',
    roughness: SPECS.glossy.roughness,
    metalness: 0,
    clearcoat: SPECS.glossy.clearcoat,
    clearcoatRoughness: SPECS.glossy.clearcoatRoughness,
    envMapIntensity: SPECS.glossy.envMapIntensity,
  });
}

export function applyTexture(material, id) {
  const spec = SPECS[id] || SPECS.glossy;
  const set = maps();
  material.roughness = spec.roughness;
  material.metalness = spec.metalness;
  material.clearcoat = spec.clearcoat;
  material.clearcoatRoughness = spec.clearcoatRoughness;
  material.envMapIntensity = spec.envMapIntensity;
  material.normalMap = spec.map ? set[spec.map] : set.flat;
  material.normalScale.set(spec.normalScale, spec.normalScale);
  material.needsUpdate = true;
}
