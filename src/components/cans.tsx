import { useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  DepthOfField,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { type DepthOfFieldEffect, MaskFunction, ToneMappingMode } from "postprocessing";
import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import {
  Box3,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PMREMGenerator,
  type Scene,
  TextureLoader,
  Vector3,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import sodaUrl from "@/assets/models/soda.glb";
import { canPose, type GalleryMotion } from "@/lib/can-path";
import { CanModel } from "./can-model";

// Set a slot to a URL such as "/labels/cherry.webp" to replace its embedded label.
const canLabels: (string | null)[] = [null, null, null, null];
const labelPaths = [...new Set(canLabels.filter((path) => path !== null))];

export type CansProps = {
  motion: RefObject<GalleryMotion>;
  redrawRef: RefObject<(() => void) | null>;
};

function lightStudio(gl: WebGLRenderer, scene: Scene) {
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(gl);
  const environment = generator.fromScene(room, 0.035);
  scene.environment = environment.texture;
  scene.environmentRotation.y = 0.8;
  scene.environmentIntensity = 0.8;
  room.dispose();
  generator.dispose();
  return () => {
    scene.environment = null;
    environment.dispose();
  };
}

export function Cans({ motion, redrawRef }: CansProps) {
  const { gl, scene, invalidate } = useThree();
  const { scene: model, materials } = useLoader(GLTFLoader, sodaUrl);
  const labelTextures = useLoader(TextureLoader, labelPaths);
  const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const holders = useRef<Group>(null);
  const depthOfField = useRef<DepthOfFieldEffect>(null);
  const animationUpdated = useRef(false);
  const { cans, labelMaterials } = useMemo(() => {
    const sleeve = materials.Texture;
    const labelMaterials = new Map<string | null, MeshStandardMaterial>();
    if (sleeve instanceof MeshStandardMaterial && sleeve.map) {
      for (const path of new Set(canLabels)) {
        const material = sleeve.clone();
        const map = sleeve.map.clone();
        if (path !== null) {
          // Keep the GLB's UV transform, orientation, and color space.
          map.source = labelTextures[labelPaths.indexOf(path)].source;
        }
        map.anisotropy = anisotropy;
        map.needsUpdate = true;
        material.map = map;
        // The printed sleeve scatters light more diffusely than the exposed metal.
        material.metalness = 0.42;
        material.roughness = 0.34;
        labelMaterials.set(path, material);
      }
    }

    const bounds = new Box3().setFromObject(model);
    const center = bounds.getCenter(new Vector3());
    const height = bounds.getSize(new Vector3()).y;
    const cans = canLabels.map((path) => {
      const can = model.clone();
      const label = labelMaterials.get(path);
      if (label) {
        can.traverse((part) => {
          if (part instanceof Mesh && part.material === sleeve) part.material = label;
        });
      }
      can.position.sub(center);
      const pivot = new Group();
      pivot.add(can);
      pivot.scale.setScalar(1 / height);
      return pivot;
    });
    return { cans, labelMaterials };
  }, [anisotropy, labelTextures, materials, model]);

  useEffect(() => {
    return () => {
      for (const material of labelMaterials.values()) {
        material.map?.dispose();
        material.dispose();
      }
    };
  }, [labelMaterials]);

  const requestFrame = useCallback(() => {
    animationUpdated.current = true;
    invalidate();
  }, [invalidate]);

  const setDepthOfField = useCallback((effect: DepthOfFieldEffect | null) => {
    depthOfField.current = effect;
    // Include the canvas alpha in the blur mask so the SVG backdrop shows through.
    if (effect) effect.maskFunction = MaskFunction.MULTIPLY;
  }, []);

  useEffect(() => {
    const removeLights = lightStudio(gl, scene);
    redrawRef.current = requestFrame;
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextrestored", requestFrame);
    requestFrame();
    return () => {
      redrawRef.current = null;
      canvas.removeEventListener("webglcontextrestored", requestFrame);
      removeLights();
    };
  }, [gl, scene, redrawRef, requestFrame]);

  useFrame(({ size, viewport }) => {
    if (animationUpdated.current) {
      animationUpdated.current = false;
      // Keep the demand loop alive across Anime.js ticks. An idle frame lets it stop.
      invalidate();
    }

    if (!holders.current) return;
    let frontCan: Object3D | undefined;
    for (const [index, holder] of holders.current.children.entries()) {
      const pose = canPose(index, motion.current, size.width < size.height);
      holder.position.set(
        (pose.x - 0.5) * viewport.width,
        (0.5 - pose.y) * viewport.height,
        -5 * (1 - pose.depth),
      );
      holder.scale.setScalar(pose.height * Math.min(viewport.height, viewport.width * 1.55));
      holder.rotation.set(pose.pitch, pose.yaw, (-pose.tilt * Math.PI) / 180, "ZXY");
      if (!frontCan || holder.position.z > frontCan.position.z) frontCan = holder;
    }

    const focusTarget = depthOfField.current?.target;
    if (frontCan && focusTarget) {
      // Center the focus range across the visible label and rim.
      const { x, y, z } = frontCan.position;
      focusTarget.set(x, y, z + frontCan.scale.z * 0.15);
    }
  });

  return (
    <>
      <directionalLight position={[-4, 4, 5]} intensity={1.25} />
      <directionalLight position={[4, 1, 3]} intensity={0.45} />
      <group ref={holders}>
        {cans.map((can) => (
          <CanModel key={can.uuid} model={can} requestFrame={requestFrame} />
        ))}
      </group>
      <EffectComposer multisampling={0}>
        <DepthOfField
          ref={setDepthOfField}
          target={[0, 0, 0]}
          focusRange={5.5}
          bokehScale={4}
          resolutionScale={0.5}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}
