import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const SCALE = 2.2;

export type BodyPose = {
  hipY: number;
  hipP: number;
  hipR: number;
  hipYaw: number;
  spP: number;
  spR: number;
  spY: number;
  hdP: number;
  hdY: number;
  hdR: number;
  lAP: number;
  lAY: number;
  lAR: number;
  lF: number;
  rAP: number;
  rAY: number;
  rAR: number;
  rF: number;
  lT: number;
  lS: number;
  lTZ: number;
  rT: number;
  rS: number;
  rTZ: number;
  curl: number;
};

const qPup = new THREE.Quaternion();
const qExtra = new THREE.Quaternion();
const qFore = new THREE.Quaternion();
const v = new THREE.Vector3();
const v2 = new THREE.Vector3();
const e = new THREE.Euler();
const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
const Rm = new THREE.Matrix4();
const tmpM = new THREE.Matrix4();
const armQ = new THREE.Quaternion();
const parentQ = new THREE.Quaternion();
const relQ = new THREE.Quaternion();
const bindDir = new THREE.Vector3();
const localDir = new THREE.Vector3();
const swing = new THREE.Quaternion();
const axisX = new THREE.Vector3(1, 0, 0);
const handNudge = new THREE.Vector3();
const handQ = new THREE.Quaternion();

function toArm(out: THREE.Vector3) {
  const x = out.x;
  out.x = out.z;
  out.z = x;
  return out;
}

function toArmQuat(src: THREE.Quaternion, out: THREE.Quaternion) {
  Rm.makeRotationFromQuaternion(src);
  tmpM.copy(M).multiply(Rm).multiply(M);
  out.setFromRotationMatrix(tmpM);
  return out;
}

export class HumanPuppet {
  readonly root = new THREE.Group();
  private readonly armature: THREE.Object3D;
  private readonly bones = new Map<string, THREE.Bone>();
  private readonly restQ = new Map<string, THREE.Quaternion>();
  private readonly restPos = new Map<string, THREE.Vector3>();
  private readonly hipExtra = new THREE.Quaternion();
  private readonly spineQ = new THREE.Quaternion();
  private readonly plantL = new THREE.Vector3();
  private readonly plantR = new THREE.Vector3();

  constructor(source: THREE.Object3D) {
    const cloned = cloneSkinned(source);
    this.root.name = "kerf-human";
    this.root.position.y = -0.1;
    this.root.add(cloned);
    this.root.scale.setScalar(SCALE);
    this.armature = cloned.getObjectByName("Armature") ?? cloned;
    cloned.traverse((o) => {
      const bone = o as THREE.Bone;
      if (bone.isBone) {
        this.bones.set(bone.name, bone);
        this.restQ.set(bone.name, bone.quaternion.clone());
        this.restPos.set(bone.name, bone.position.clone());
      }
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const prev = mesh.material as THREE.MeshStandardMaterial;
      const map = prev?.map ?? null;
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      mesh.material = new THREE.MeshLambertMaterial({ map, color: 0xffffff });
    });
    this.capturePlant("mixamorigLeftFoot", this.plantL);
    this.capturePlant("mixamorigRightFoot", this.plantR);
  }

  private capturePlant(name: string, out: THREE.Vector3) {
    const bone = this.bones.get(name);
    if (!bone) return;
    this.root.updateWorldMatrix(true, true);
    this.armature.updateWorldMatrix(true, false);
    this.armature.getWorldQuaternion(armQ);
    bone.getWorldQuaternion(parentQ);
    relQ.copy(armQ).invert().multiply(parentQ);
    out.set(0, 1, 0).applyQuaternion(relQ).normalize();
  }

  apply(pose: BodyPose) {
    const hips = this.bones.get("mixamorigHips");
    if (!hips) return;
    e.set(pose.hipP, pose.hipYaw, pose.hipR, "XYZ");
    qPup.setFromEuler(e);
    toArmQuat(qPup, this.hipExtra);
    hips.quaternion.copy(this.hipExtra).multiply(this.restQ.get(hips.name)!);
    const rest = this.restPos.get(hips.name);
    if (rest) hips.position.y = rest.y + pose.hipY / SCALE;

    e.set(pose.spP, pose.spY, pose.spR, "XYZ");
    this.spineQ.setFromEuler(e);
    v.set(0, 1, 0).applyQuaternion(this.spineQ);
    toArm(v).applyQuaternion(this.hipExtra);
    this.point("mixamorigSpine1", v);

    this.arm("mixamorigLeftArm", "mixamorigLeftForeArm", pose.lAP, pose.lAY, pose.lAR, pose.lF);
    this.arm("mixamorigRightArm", "mixamorigRightForeArm", pose.rAP, pose.rAY, pose.rAR, pose.rF);
    this.leg("mixamorigLeftUpLeg", "mixamorigLeftLeg", pose.lT, pose.lS, pose.lTZ);
    this.leg("mixamorigRightUpLeg", "mixamorigRightLeg", pose.rT, pose.rS, pose.rTZ);

    v.copy(this.plantL).applyQuaternion(this.hipExtra);
    this.point("mixamorigLeftFoot", v);
    v.copy(this.plantR).applyQuaternion(this.hipExtra);
    this.point("mixamorigRightFoot", v);

    e.set(pose.hdP, pose.hdY, pose.hdR, "XYZ");
    qPup.setFromEuler(e);
    toArmQuat(qPup, qExtra);
    const head = this.bones.get("mixamorigHead");
    if (head) head.quaternion.copy(qExtra).multiply(this.restQ.get(head.name)!);
  }

  private arm(upper: string, fore: string, ap: number, ay: number, ar: number, bend: number) {
    e.set(ap, ay, ar, "XYZ");
    qPup.setFromEuler(e);
    v.set(0, -1, 0).applyQuaternion(qPup);
    this.intoBody(v, true);
    this.point(upper, v);
    e.set(-bend, 0, 0, "XYZ");
    qFore.setFromEuler(e);
    v2.set(0, -1, 0).applyQuaternion(qFore).applyQuaternion(qPup);
    this.intoBody(v2, true);
    this.point(fore, v2);
  }

  private leg(up: string, low: string, thigh: number, shin: number, twist: number) {
    e.set(thigh, twist * 0.3, twist, "ZXY");
    qPup.setFromEuler(e);
    v.set(0, -1, 0).applyQuaternion(qPup);
    this.intoBody(v, false);
    this.point(up, v);
    e.set(shin, 0, 0, "XYZ");
    qFore.setFromEuler(e);
    v2.set(0, -1, 0).applyQuaternion(qFore).applyQuaternion(qPup);
    this.intoBody(v2, false);
    this.point(low, v2);
  }

  private intoBody(dir: THREE.Vector3, fromSpine: boolean) {
    if (fromSpine) dir.applyQuaternion(this.spineQ);
    toArm(dir).applyQuaternion(this.hipExtra);
  }

  palm(which: "l" | "r" | "both", out: THREE.Vector3) {
    const take = (name: string, target: THREE.Vector3) => {
      const bone = this.bones.get(name);
      if (!bone) return false;
      bone.updateWorldMatrix(true, false);
      bone.getWorldPosition(target);
      bone.getWorldQuaternion(handQ);
      handNudge.set(0, 0.16, 0).applyQuaternion(handQ);
      target.add(handNudge);
      return true;
    };
    if (which === "both") {
      const a = take("mixamorigLeftHand", out);
      const b = take("mixamorigRightHand", v);
      if (!a || !b) return false;
      out.add(v).multiplyScalar(0.5);
      return true;
    }
    return take(which === "l" ? "mixamorigLeftHand" : "mixamorigRightHand", out);
  }

  private point(name: string, dirArm: THREE.Vector3) {
    const bone = this.bones.get(name);
    const rest = this.restQ.get(name);
    if (!bone || !rest || !bone.parent) return;
    this.armature.updateWorldMatrix(true, false);
    this.armature.getWorldQuaternion(armQ);
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(parentQ);
    relQ.copy(parentQ).invert().multiply(armQ);
    localDir.copy(dirArm).applyQuaternion(relQ);
    if (localDir.lengthSq() < 1e-8) return;
    localDir.normalize();
    bindDir.set(0, 1, 0).applyQuaternion(rest).normalize();
    if (bindDir.dot(localDir) < -0.999) swing.setFromAxisAngle(axisX, Math.PI);
    else swing.setFromUnitVectors(bindDir, localDir);
    bone.quaternion.copy(swing).multiply(rest);
  }
}
