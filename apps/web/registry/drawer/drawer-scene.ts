import {
  DataTexture,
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
  RGBAFormat,
  SRGBColorSpace,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  SpotLight,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import type { Material, MeshStandardMaterial, Object3D, Texture } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HorizontalBlurShader } from "three/addons/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/addons/shaders/VerticalBlurShader.js";

import { drawerEnvironment } from "./drawer-environment";
import { CAMERA, FLAG, FRAME, KEY, KEY_LIGHT, KEYS } from "./drawer-frame";
import { drawerModel } from "./drawer-model";
import type { FrameWindow, Pose } from "./drawer-rig";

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
const SURFACES: Record<
  string,
  { diffuse?: number; environment?: number; overhead?: number }
> = {
  Brass: { environment: 0.8 },
  Cast: { environment: 0.6 },
  Copper: { environment: 0.8 },
  Dark: { diffuse: 0.05, environment: 0.12 },
  Enamel: { diffuse: 0.6, environment: 0.95, overhead: 0.28 },
  Glass: { environment: 0.12 },
  Silver: { diffuse: 0.3, environment: 0.38 },
};
const MAX_PIXEL_RATIO = 2;

const CONTACT_CENTRE = { x: 0, z: 0.08 };
const CONTACT_WIDTH = 0.42;
const CONTACT_DEPTH = 0.56;
const CONTACT_HEIGHT = 0.05;
const CONTACT_RESOLUTION = 512;
const CONTACT_BLUR = 1.9;
const CONTACT_DARKNESS = 1.6;
const CONTACT_OPACITY = 0.8;
const CONTACT_SLIDE = { x: 0.007, z: 0.002 };

export interface DrawerScene {
  dispose: () => void;
  render: (pose: Pose) => void;
  setSize: (width: number, window: FrameWindow | null) => void;
}

interface Options {
  onContextLost: () => void;
}

const byName = (root: Object3D, name: string) => {
  const node = root.getObjectByName(name);
  if (!node) {
    throw new Error(`The register model has no "${name}" node.`);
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
float overheadShade = mix( 1.0, overheadIbl, smoothstep( 0.45, 0.95, inverseTransformDirection( normal, viewMatrix ).y ) );
radiance *= overheadShade;
#ifdef USE_CLEARCOAT
  clearcoatRadiance *= overheadShade;
#endif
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

const patchMaterial = (
  material: Material,
  { diffuse, overhead }: { diffuse: number; overhead: number }
) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.diffuseIbl = { value: diffuse };
    shader.uniforms.overheadIbl = { value: overhead };
    shader.fragmentShader = `uniform float diffuseIbl;\nuniform float overheadIbl;\n${shader.fragmentShader
      .replace("#include <lights_fragment_maps>", IBL_DIFFUSE_CHUNK)
      .replace("#include <shadowmap_pars_fragment>", SOFT_SHADOWS)}`;
  };
  material.customProgramCacheKey = () => `drawer-${material.name}`;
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
    throw new Error("The register's environment could not be decoded.");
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

export const createDrawerScene = async (
  canvas: HTMLCanvasElement,
  { onContextLost }: Options
): Promise<DrawerScene> => {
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

  const pmrem = new PMREMGenerator(renderer);
  let model: Object3D | null = null;
  let environment: Texture | null = null;
  let contact: ReturnType<typeof createContactShadow> | null = null;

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
    contact?.dispose();
    environment?.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
  const abandon = () => {
    release();
    if (!lost) {
      renderer.forceContextLoss();
    }
  };

  try {
    const [gltf, equirect] = await Promise.all([
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(drawerModel),
      loadEnvironment(drawerEnvironment),
    ]);
    model = gltf.scene;
    environment = pmrem.fromEquirectangular(equirect).texture;
    equirect.dispose();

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

    const root = model;
    const keys = KEYS.map((_, place) => {
      const node = byName(root, `Key_${place}`);
      return { node, rest: node.position.clone() };
    });
    const keyAxis = new Vector3(...KEY.axis);
    const flag = byName(root, "Flag");
    const flagUp = flag.position.clone();
    const flagAxis = new Vector3(...FLAG.axis);
    const drawer = byName(root, "Drawer");
    const drawerShut = drawer.position.z;

    for (const mesh of meshesOf(root)) {
      const glass = (mesh.material as Material).name === "Glass";
      mesh.castShadow = !glass;
      mesh.receiveShadow = !glass;
    }
    for (const material of materialsOf(root)) {
      if (material.name === "Glass") {
        (material as MeshStandardMaterial).color.set(0x00_00_00);
      }
      const {
        diffuse = DIFFUSE_IBL,
        environment: reflection = 1,
        overhead = 1,
      } = SURFACES[material.name] ?? {};
      (material as MeshStandardMaterial).envMapIntensity = reflection;
      patchMaterial(material, { diffuse, overhead });
    }

    contact = createContactShadow(renderer, scene);
    const ground = contact;
    let shadowed: number | null = null;

    return {
      dispose: () => {
        if (!lost) {
          abandon();
        }
      },
      render: (pose) => {
        if (lost) {
          return;
        }
        for (const [place, { node, rest }] of keys.entries()) {
          node.position
            .copy(rest)
            .addScaledVector(keyAxis, pose.keys[place] * KEY.travel);
        }
        flag.position
          .copy(flagUp)
          .addScaledVector(flagAxis, (1 - pose.flag) * FLAG.drop);
        drawer.position.z = drawerShut + pose.drawer;
        if (shadowed !== pose.drawer) {
          shadowed = pose.drawer;
          ground.draw();
        }
        renderer.render(scene, camera);
      },
      setSize: (width, crop) => {
        if (crop) {
          camera.setViewOffset(
            FRAME.width,
            FRAME.height,
            crop.x,
            crop.y,
            crop.w,
            crop.h
          );
        } else {
          camera.clearViewOffset();
        }
        const { h, w } = crop ?? { h: FRAME.height, w: FRAME.width };
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
        );
        renderer.setSize(width, (width * h) / w, false);
      },
    };
  } catch (error) {
    abandon();
    throw error;
  }
};
