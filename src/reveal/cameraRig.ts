import type { CameraTransformState } from './types';

/**
 * Reusable deltaTime-based cinematic camera rig.
 * Provides smooth, cinema-weighted zoom/pan framing and restrained damped impact impulses
 * (avoiding cheap violent screen shake).
 */
export class CameraRig {
  private scale = 1;
  private vScale = 0;
  private targetScale = 1;

  private tx = 0;
  private ty = 0;
  private vTx = 0;
  private vTy = 0;
  private targetTx = 0;
  private targetTy = 0;

  private impulseAmp = 0;
  private impulsePhase = 0;

  public reset(): void {
    this.scale = 1;
    this.vScale = 0;
    this.targetScale = 1;
    this.tx = 0;
    this.ty = 0;
    this.vTx = 0;
    this.vTy = 0;
    this.targetTx = 0;
    this.targetTy = 0;
    this.impulseAmp = 0;
    this.impulsePhase = 0;
  }

  public setTarget(scale: number, tx = 0, ty = 0): void {
    this.targetScale = scale;
    this.targetTx = tx;
    this.targetTy = ty;
  }

  /** Trigger a subtle, heavy damped optical impulse (in px) */
  public triggerImpulse(amplitudePx: number): void {
    this.impulseAmp = Math.max(this.impulseAmp, Math.min(8, amplitudePx));
    this.impulsePhase = 0;
  }

  public update(dt: number, reducedMotion = false): CameraTransformState {
    if (reducedMotion) {
      this.scale = 1;
      this.tx = 0;
      this.ty = 0;
      this.impulseAmp = 0;
      return { scale: 1, tx: 0, ty: 0, impulseX: 0, impulseY: 0 };
    }

    const stiffness = 14;
    const damping = 7.4;

    const aScale = (this.targetScale - this.scale) * stiffness - this.vScale * damping;
    this.vScale += aScale * dt;
    this.scale += this.vScale * dt;

    const aTx = (this.targetTx - this.tx) * stiffness - this.vTx * damping;
    const aTy = (this.targetTy - this.ty) * stiffness - this.vTy * damping;
    this.vTx += aTx * dt;
    this.vTy += aTy * dt;
    this.tx += this.vTx * dt;
    this.ty += this.vTy * dt;

    let impulseX = 0;
    let impulseY = 0;
    if (this.impulseAmp > 0.04) {
      this.impulsePhase += dt * 38;
      this.impulseAmp *= Math.exp(-dt * 8.5);
      impulseX = Math.sin(this.impulsePhase) * this.impulseAmp;
      impulseY = Math.cos(this.impulsePhase * 0.82) * this.impulseAmp * 0.7;
    } else {
      this.impulseAmp = 0;
    }

    return {
      scale: this.scale,
      tx: this.tx,
      ty: this.ty,
      impulseX,
      impulseY,
    };
  }
}
