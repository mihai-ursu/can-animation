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
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { canPose, type GalleryMotion } from "@/lib/can-path";
import { canVariants, type CanVariant } from "@/lib/can-variants";
import { CanModel } from "./can-model";

export type CansProps =
  | {
      kind: "gallery";
      motion: RefObject<GalleryMotion>;
      setRedraw: (draw: (() => void) | null) => void;
      onSelect: (variant: CanVariant) => void;
      onHover: (variant: CanVariant, event: PointerEvent | null) => void;
    }
  | { kind: "detail"; variant: CanVariant };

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

export function Cans(props: CansProps) {
  const { gl, scene, invalidate } = useThree();
  const detail = props.kind === "detail" ? props.variant : null;
  const setRedraw = props.kind === "gallery" ? props.setRedraw : null;
  const variants = useMemo(() => detail ? [detail] : canVariants, [detail]);
  const { modelPaths, labelPaths } = useMemo(() => ({
    modelPaths: [...new Set(variants.map(({ modelUrl }) => modelUrl))],
    labelPaths: [...new Set(variants.flatMap(({ labelPath }) => labelPath ? [labelPath] : []))],
  }), [variants]);
  const models = useLoader(GLTFLoader, modelPaths, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const labelTextures = useLoader(TextureLoader, labelPaths);
  const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const holders = useRef<Group>(null);
  const depthOfField = useRef<DepthOfFieldEffect>(null);
  const animationUpdated = useRef(false);
  const { cans, labelMaterials } = useMemo(() => {
    const labelMaterials = new Map<string, MeshStandardMaterial>();
    const cans = variants.map(({ modelUrl, labelPath }) => {
      const { scene: model, materials } = models[modelPaths.indexOf(modelUrl)];
      const sleeve = materials.Texture;
      const key = JSON.stringify([modelUrl, labelPath]);
      let label = labelMaterials.get(key);
      if (!label && sleeve instanceof MeshStandardMaterial && sleeve.map) {
        label = sleeve.clone();
        const map = sleeve.map.clone();
        if (labelPath) {
          // Keep the GLB's UV transform, orientation, and color space.
          map.source = labelTextures[labelPaths.indexOf(labelPath)].source;
        }
        map.anisotropy = anisotropy;
        map.needsUpdate = true;
        label.map = map;
        // The printed sleeve scatters light more diffusely than the exposed metal.
        label.metalness = 0.42;
        label.roughness = 0.34;
        labelMaterials.set(key, label);
      }

      const can = model.clone();
      if (label) {
        const material = label;
        can.traverse((part) => {
          if (part instanceof Mesh && part.material === sleeve) part.material = material;
        });
      }
      const bounds = new Box3().setFromObject(model);
      can.position.sub(bounds.getCenter(new Vector3()));
      const pivot = new Group();
      pivot.add(can);
      pivot.scale.setScalar(1 / bounds.getSize(new Vector3()).y);
      return pivot;
    });
    return { cans, labelMaterials };
  }, [anisotropy, labelPaths, labelTextures, modelPaths, models, variants]);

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
    setRedraw?.(requestFrame);
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextrestored", requestFrame);
    requestFrame();
    return () => {
      setRedraw?.(null);
      canvas.removeEventListener("webglcontextrestored", requestFrame);
      removeLights();
    };
  }, [gl, scene, setRedraw, requestFrame]);

  useFrame(({ camera, size, viewport }) => {
    if (animationUpdated.current) {
      animationUpdated.current = false;
      // Keep the demand loop alive across Anime.js ticks. An idle frame lets it stop.
      invalidate();
    }

    if (!holders.current) return;
    if (props.kind === "detail") {
      const can = holders.current.children[0];
      can.scale.setScalar(0.82 * Math.min(viewport.height, viewport.width * 1.55));
      can.rotation.set(0.16, -0.07, 0);
      return;
    }

    let frontCan: Object3D | undefined;
    for (const [index, holder] of holders.current.children.entries()) {
      const pose = canPose(index, cans.length, props.motion.current, size.width < size.height);
      const z = -5 * (1 - pose.depth);
      // The track uses screen coordinates, so map them onto the view plane at each can's depth.
      const { width, height } = viewport.getCurrentViewport(camera, [0, 0, z]);
      holder.position.set(
        (pose.x - 0.5) * width,
        (0.5 - pose.y) * height,
        z,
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
        {cans.map((can, index) => (
          <CanModel
            key={variants[index].slug}
            model={can}
            requestFrame={requestFrame}
            onSelect={props.kind === "gallery" ? () => props.onSelect(variants[index]) : undefined}
            onHover={props.kind === "gallery" ? (event) => props.onHover(variants[index], event) : undefined}
          />
        ))}
      </group>
      <EffectComposer multisampling={0}>
        {props.kind === "gallery" && (
          <DepthOfField
            ref={setDepthOfField}
            target={[0, 0, 0]}
            focusRange={5.5}
            bokehScale={4}
            resolutionScale={0.5}
          />
        )}
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}
