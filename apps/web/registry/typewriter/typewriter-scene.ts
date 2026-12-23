import {
  DataTexture,
  Group,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  ImageLoader,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  NeutralToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  RGBAFormat,
  SRGBColorSpace,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  SpotLight,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import type { Material, MeshStandardMaterial, Object3D, Texture } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HorizontalBlurShader } from "three/addons/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/addons/shaders/VerticalBlurShader.js";

import { typewriterEnvironment } from "./typewriter-environment";
import {
  BAR_PIVOTS,
  BARS,
  CAMERA,
  CARRIAGE,
  FRAME,
  KEY,
  KEY_LIGHT,
  LEVER,
  PLATEN,
  PX_PER_METRE,
  VIBRATOR,
} from "./typewriter-frame";
import { typewriterModel } from "./typewriter-model";
import { createPaper, PAPER_FONT_FAMILY } from "./typewriter-paper";
import type { Paper } from "./typewriter-paper";
import type { Cell, Pose, Sheet } from "./typewriter-rig";
import { typewriterTypeface } from "./typewriter-typeface";

const EXPOSURE = 0.595;
const DIFFUSE_IBL = 0.45;
const STUDIO = {
  angle: 0.34,
  color: 0xff_ff_ff,
  environment: 1,
  far: 2.6,
  intensity: 19,
  mapSize: 2048,
  near: 1.1,
  radius: 12,
};
const MAX_PIXEL_RATIO = 2;
const BRIM = 130;
const LAMP = {
  color: 0xff_a0_40,
  distance: 0.16,
  intensity: 0.03,
  out: 0.034,
  up: 0.02,
};

const CONTACT_CENTRE = { x: 0, z: 0.02 };
const CONTACT_WIDTH = 0.42;
const CONTACT_DEPTH = 0.36;
const CONTACT_HEIGHT = 0.05;
const CONTACT_RESOLUTION = 512;
const CONTACT_BLUR = 1.9;
const CONTACT_DARKNESS = 1.6;
const CONTACT_OPACITY = 0.62;
const CONTACT_SLIDE = { x: 0.007, z: 0.002 };

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const KEY_PREFIX = "Key_";
const BAR_PREFIX = "Bar_";

export interface TypewriterScene {
  dispose: () => void;
  drawSheet: (sheet: Sheet) => void;
  print: (line: number, cell: number, blow: Cell) => void;
  render: (pose: Pose) => void;
  setLamp: (lit: boolean) => void;
  setSize: (width: number, window: FrameWindow | null) => void;
}

export interface FrameWindow {
  h: number;
  w: number;
  x: number;
  y: number;
}

interface Options {
  onContextLost: () => void;
}

const byName = (root: Object3D, name: string) => {
  const node = root.getObjectByName(name);
  if (!node) {
    throw new Error(`The typewriter model has no "${name}" node.`);
  }
  return node;
};

const meshesOf = (node: Object3D) => {
  const found: Mesh[] = [];
  node.traverse((part) => {
    if (part instanceof Mesh) {
      found.push(part);
    }
  });
  return found;
};

const materialsOf = (root: Object3D) => {
  const found = new Set<Material>();
  for (const mesh of meshesOf(root)) {
    const list: Material[] = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    for (const material of list) {
      found.add(material);
    }
  }
  return found;
};

const IBL_DIFFUSE_CHUNK = `
#include <lights_fragment_maps>
iblIrradiance *= diffuseIbl;
`;

const PCF_TAPS =
  /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/u;
const SOFT_PCF = `shadow = 0.0;
for ( int i = 0; i < 16; i ++ ) {
  shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
}
shadow /= 16.0;`;
const SOFT_SHADOWS = ShaderChunk.shadowmap_pars_fragment.replace(
  PCF_TAPS,
  SOFT_PCF
);

const patchMaterial = (material: Material, diffuseIbl: { value: number }) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.diffuseIbl = diffuseIbl;
    shader.fragmentShader = `uniform float diffuseIbl;\n${shader.fragmentShader
      .replace("#include <lights_fragment_maps>", IBL_DIFFUSE_CHUNK)
      .replace("#include <shadowmap_pars_fragment>", SOFT_SHADOWS)}`;
  };
  material.customProgramCacheKey = () => `typewriter-${material.name}`;
};

const fadeAtBrim = (material: Material, brim: { value: Vector2 }) => {
  const patched = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    patched(shader, renderer);
    shader.uniforms.brim = brim;
    shader.fragmentShader = `uniform vec2 brim;\n${shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a *= smoothstep( 0.0, brim.y, brim.x - gl_FragCoord.y );\n#include <opaque_fragment>"
    )}`;
  };
};

const createContactShadow = (renderer: WebGLRenderer, scene: Scene) => {
  const target = new WebGLRenderTarget(CONTACT_RESOLUTION, CONTACT_RESOLUTION);
  const blurTarget = new WebGLRenderTarget(
    CONTACT_RESOLUTION,
    CONTACT_RESOLUTION
  );
  target.texture.generateMipmaps = false;
  blurTarget.texture.generateMipmaps = false;

  const geometry = new PlaneGeometry(CONTACT_WIDTH, CONTACT_DEPTH).rotateX(
    Math.PI / 2
  );
  const material = new MeshBasicMaterial({
    depthWrite: false,
    map: target.texture,
    opacity: CONTACT_OPACITY,
    toneMapped: false,
    transparent: true,
  });
  const ground = new Mesh(geometry, material);
  ground.name = "ContactShadow";
  ground.scale.y = -1;
  ground.position.set(
    CONTACT_CENTRE.x + CONTACT_SLIDE.x,
    0.0004,
    CONTACT_CENTRE.z + CONTACT_SLIDE.z
  );
  ground.renderOrder = -1;
  scene.add(ground);

  const camera = new OrthographicCamera(
    -CONTACT_WIDTH / 2,
    CONTACT_WIDTH / 2,
    CONTACT_DEPTH / 2,
    -CONTACT_DEPTH / 2,
    0,
    CONTACT_HEIGHT
  );
  camera.position.set(CONTACT_CENTRE.x, 0, CONTACT_CENTRE.z);
  camera.rotation.x = Math.PI / 2;

  const depth = new MeshDepthMaterial();
  depth.depthTest = false;
  depth.depthWrite = false;
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.darkness = { value: CONTACT_DARKNESS };
    shader.fragmentShader = `uniform float darkness;\n${shader.fragmentShader.replace(
      "gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );",
      "gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );"
    )}`;
  };

  const horizontal = new ShaderMaterial(HorizontalBlurShader);
  const vertical = new ShaderMaterial(VerticalBlurShader);
  horizontal.depthTest = false;
  vertical.depthTest = false;
  const blurPlane = new Mesh(geometry, horizontal);
  blurPlane.position.set(
    CONTACT_CENTRE.x,
    CONTACT_HEIGHT / 2,
    CONTACT_CENTRE.z
  );
  const blurScene = new Scene();
  blurScene.add(blurPlane);

  const blur = (amount: number) => {
    blurPlane.material = horizontal;
    horizontal.uniforms.tDiffuse.value = target.texture;
    horizontal.uniforms.h.value = amount / 256;
    renderer.setRenderTarget(blurTarget);
    renderer.render(blurScene, camera);
    blurPlane.material = vertical;
    vertical.uniforms.tDiffuse.value = blurTarget.texture;
    vertical.uniforms.v.value = amount / 256;
    renderer.setRenderTarget(target);
    renderer.render(blurScene, camera);
  };

  const draw = () => {
    ground.visible = false;
    scene.overrideMaterial = depth;
    const clear = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    blur(CONTACT_BLUR);
    blur(CONTACT_BLUR * 0.4);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(clear);
    ground.visible = true;
  };

  const dispose = () => {
    target.dispose();
    blurTarget.dispose();
    geometry.dispose();
    material.dispose();
    depth.dispose();
    horizontal.dispose();
    vertical.dispose();
  };

  return { dispose, draw };
};

const RGBE_SHIFT = 136;

const loadEnvironment = async (url: string) => {
  const image = await new ImageLoader().loadAsync(url);
  const width = image.naturalWidth;
  const height = image.naturalHeight / 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height * 2;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("The typewriter's environment could not be decoded.");
  }
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height * 2);
  const texels = new Uint16Array(width * height * 4);
  const exponents = width * height * 4;
  const one = DataUtils.toHalfFloat(1);
  for (let index = 0; index < width * height; index += 1) {
    const at = index * 4;
    const exponent = data[exponents + at];
    const scale = exponent === 0 ? 0 : 2 ** (exponent - RGBE_SHIFT);
    texels[at] = DataUtils.toHalfFloat(data[at] * scale);
    texels[at + 1] = DataUtils.toHalfFloat(data[at + 1] * scale);
    texels[at + 2] = DataUtils.toHalfFloat(data[at + 2] * scale);
    texels[at + 3] = one;
  }
  const texture = new DataTexture(
    texels,
    width,
    height,
    RGBAFormat,
    HalfFloatType
  );
  texture.colorSpace = LinearSRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.flipY = true;
  texture.mapping = EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
};

let typeface: FontFace | null = null;
let typefaceUsers = 0;
const holdTypeface = () => {
  typeface ??= new FontFace(PAPER_FONT_FAMILY, `url(${typewriterTypeface})`);
  const face = typeface;
  document.fonts.add(face);
  typefaceUsers += 1;
  return {
    loaded: face.load(),
    release: () => {
      typefaceUsers -= 1;
      if (typefaceUsers === 0) {
        document.fonts.delete(face);
      }
    },
  };
};

const disposeTree = (root: Object3D) => {
  const textures = new Set<Texture>();
  for (const mesh of meshesOf(root)) {
    mesh.geometry.dispose();
    const list: Material[] = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    for (const material of list) {
      for (const value of Object.values(material)) {
        if (value && typeof value === "object" && "isTexture" in value) {
          textures.add(value as Texture);
        }
      }
      material.dispose();
    }
  }
  for (const texture of textures) {
    texture.dispose();
  }
};

const pivotAt = (
  node: Object3D,
  origin: readonly number[],
  quaternion?: Quaternion
) => {
  const pivot = new Group();
  pivot.name = `${node.name}Pivot`;
  pivot.position.set(origin[0], origin[1], origin[2]);
  if (quaternion) {
    pivot.quaternion.copy(quaternion);
  }
  node.parent?.add(pivot);
  pivot.updateMatrixWorld(true);
  pivot.attach(node);
  return pivot;
};

interface KeyNode {
  down: Vector3;
  node: Object3D;
  rest: Vector3;
}

interface BarNode {
  angle: number;
  node: Object3D;
  rest: Quaternion;
}

export const createTypewriterScene = async (
  canvas: HTMLCanvasElement,
  { onContextLost }: Options
): Promise<TypewriterScene> => {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas,
    powerPreference: "high-performance",
    premultipliedAlpha: true,
  });
  renderer.setClearColor(0x00_00_00, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  let lost = false;
  let release = () => {};
  const handleLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    release();
    onContextLost();
  };
  canvas.addEventListener("webglcontextlost", handleLost);

  const type = holdTypeface();
  const pmrem = new PMREMGenerator(renderer);
  let model: Object3D | null = null;
  let environment: Texture | null = null;
  let contact: ReturnType<typeof createContactShadow> | null = null;
  let paper: Paper | null = null;

  const scene = new Scene();
  let released = false;
  release = () => {
    if (released) {
      return;
    }
    released = true;
    canvas.removeEventListener("webglcontextlost", handleLost);
    if (model) {
      disposeTree(model);
    }
    paper?.dispose();
    contact?.dispose();
    environment?.dispose();
    pmrem.dispose();
    renderer.dispose();
    type.release();
  };
  const abandon = () => {
    release();
    if (!lost) {
      renderer.forceContextLoss();
    }
  };

  try {
    const [gltf, equirect] = await Promise.all([
      new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync(typewriterModel),
      loadEnvironment(typewriterEnvironment),
      type.loaded,
    ]);
    model = gltf.scene;
    environment = pmrem.fromEquirectangular(equirect).texture;
    equirect.dispose();
  } catch (error) {
    abandon();
    throw error;
  }

  try {
    scene.environment = environment;
    scene.environmentIntensity = STUDIO.environment;
    scene.add(model);

    const camera = new PerspectiveCamera(
      CAMERA.fov,
      FRAME.width / FRAME.height,
      0.2,
      4
    );
    camera.position.set(...CAMERA.position);
    camera.lookAt(new Vector3(...CAMERA.target));

    const key = new SpotLight(
      STUDIO.color,
      STUDIO.intensity,
      0,
      STUDIO.angle,
      0.4,
      2
    );
    key.position.set(...KEY_LIGHT.position);
    key.target.position.set(...KEY_LIGHT.target);
    key.castShadow = true;
    key.shadow.mapSize.set(STUDIO.mapSize, STUDIO.mapSize);
    key.shadow.camera.near = STUDIO.near;
    key.shadow.camera.far = STUDIO.far;
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.0004;
    key.shadow.radius = STUDIO.radius;
    scene.add(key, key.target);
    const lamp = new PointLight(LAMP.color, 0, LAMP.distance, 2);
    lamp.position.set(
      0,
      PLATEN.axis[1] + LAMP.up,
      PLATEN.axis[2] + PLATEN.radius + LAMP.out
    );
    scene.add(lamp);
    let cropped: FrameWindow | null = null;

    model.updateMatrixWorld(true);
    const keys = new Map<string, KeyNode>();
    const bars = new Map<number, BarNode>();
    const barNodes: Object3D[] = [];
    model.traverse((node) => {
      if (node.name.startsWith(KEY_PREFIX) || node.name === "Space") {
        keys.set(node.name, {
          down: new Vector3(0, -1, 0).applyQuaternion(node.quaternion),
          node,
          rest: node.position.clone(),
        });
      } else if (node.name.startsWith(BAR_PREFIX)) {
        barNodes.push(node);
      }
    });
    for (const node of barNodes) {
      const code = Number(node.name.slice(BAR_PREFIX.length));
      const pivot = BAR_PIVOTS[code];
      if (pivot) {
        const rest = node.quaternion.clone();
        bars.set(code, {
          angle: BARS[code] ?? 0,
          node: pivotAt(node, pivot, rest),
          rest,
        });
      }
    }
    const vibrator = byName(model, "Vibrator");
    const vibratorRest = vibrator.position.y;
    const carriage = byName(model, "Carriage");
    const platen = pivotAt(byName(model, "Platen"), PLATEN.axis);
    const platenRest = platen.quaternion.clone();
    const lever = pivotAt(byName(model, "ReturnLever"), LEVER.hinge);
    const leverRest = lever.quaternion.clone();

    for (const mesh of meshesOf(model)) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    const diffuseIbl = { value: DIFFUSE_IBL };
    for (const material of materialsOf(model)) {
      patchMaterial(material, diffuseIbl);
      if (material.name === "Chrome") {
        (material as MeshStandardMaterial).envMapIntensity = 1;
      }
    }

    paper = createPaper();
    const brim = { value: new Vector2(1, 1) };
    patchMaterial(paper.mesh.material, diffuseIbl);
    fadeAtBrim(paper.mesh.material, brim);
    carriage.add(paper.mesh);
    const sheet = paper;

    contact = createContactShadow(renderer, scene);
    contact.draw();

    const turn = new Quaternion();
    const render = (pose: Pose) => {
      if (lost) {
        return;
      }
      for (const [name, each] of keys) {
        const travel = pose.keys.get(name) ?? 0;
        each.node.position
          .copy(each.rest)
          .addScaledVector(
            each.down,
            travel * (name === "Space" ? KEY.space : KEY.travel)
          );
      }
      for (const [code, each] of bars) {
        const swing = pose.bars.get(code) ?? 0;
        each.node.quaternion
          .copy(each.rest)
          .multiply(turn.setFromAxisAngle(X_AXIS, each.angle * swing));
      }
      vibrator.position.y = vibratorRest + pose.ribbon * VIBRATOR.lift;
      carriage.position.x = pose.carriage;
      platen.quaternion
        .copy(platenRest)
        .multiply(turn.setFromAxisAngle(X_AXIS, -pose.roll / PLATEN.radius));
      lever.quaternion
        .copy(leverRest)
        .multiply(turn.setFromAxisAngle(Y_AXIS, pose.lever * LEVER.throw));
      sheet.setFront(pose.front);
      if (cropped) {
        camera.setViewOffset(
          FRAME.width,
          FRAME.height,
          cropped.x + (pose.view - CARRIAGE.start) * PX_PER_METRE,
          cropped.y,
          cropped.w,
          cropped.h
        );
      }
      renderer.render(scene, camera);
    };

    return {
      dispose: () => {
        if (!lost) {
          abandon();
        }
      },
      drawSheet: (next) => sheet.draw(next),
      print: (line, cell, blow) => sheet.print(line, cell, blow),
      render,
      setLamp: (lit) => {
        lamp.intensity = lit ? LAMP.intensity : 0;
      },
      setSize: (width, crop) => {
        cropped = crop;
        if (!cropped) {
          camera.clearViewOffset();
        }
        const { h, w } = cropped ?? { h: FRAME.height, w: FRAME.width };
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
        );
        renderer.setSize(width, (width * h) / w, false);
        brim.value.set(
          renderer.domElement.height,
          cropped ? 1 : (BRIM / h) * renderer.domElement.height
        );
      },
    };
  } catch (error) {
    abandon();
    throw error;
  }
};
