import * as THREE from "three";
import { BOARD_HEIGHT, BOARD_WIDTH } from "./config";

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class EffectsManager {
  private readonly particles: Particle[] = [];
  private readonly flashMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly flash: THREE.Mesh;
  private dimTime = 0;

  constructor(private readonly root: THREE.Group) {
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH, BOARD_HEIGHT), this.flashMaterial);
    this.flash.position.z = 80;
    root.add(this.flash);
  }

  fireworks(x = 0, y = 52, strong = false): void {
    const count = strong ? 150 : 80;
    const colors = [0xff3b35, 0xffdc52, 0x65e7ff, 0x8cff8c, 0xff7af6];
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * (strong ? 120 : 70);
      this.spawnParticle(x, y, colors[i % colors.length], new THREE.Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, 0), 0.8 + Math.random() * 0.8);
    }
    if (strong) this.flashWhite();
  }

  coins(x = 0, y = -15): void {
    for (let i = 0; i < 45; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const speed = 70 + Math.random() * 90;
      this.spawnParticle(x, y, 0xffd34e, new THREE.Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, 0), 0.9 + Math.random() * 0.45);
    }
  }

  flashWhite(): void {
    this.flashMaterial.opacity = 0.85;
  }

  dimLose(): void {
    this.dimTime = 0.35;
  }

  update(dt: number): void {
    this.flashMaterial.opacity = Math.max(0, this.flashMaterial.opacity - dt * 2.8);
    if (this.dimTime > 0) this.dimTime -= dt;

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= dt;
      particle.velocity.y -= 90 * dt;
      particle.mesh.position.addScaledVector(particle.velocity, dt);
      const ratio = Math.max(0, particle.life / particle.maxLife);
      particle.mesh.scale.setScalar(0.6 + ratio * 1.4);
      (particle.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
      if (particle.life <= 0) {
        this.root.remove(particle.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private spawnParticle(x: number, y: number, color: number, velocity: THREE.Vector3, life: number): void {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(2.2 + Math.random() * 2.4, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    mesh.position.set(x, y, 70);
    this.root.add(mesh);
    this.particles.push({ mesh, velocity, life, maxLife: life });
  }
}
