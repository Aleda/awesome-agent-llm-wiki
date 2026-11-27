/**
 * SPIKE: stand-in for `three/webgpu`. three-render-objects imports
 * WebGPURenderer statically but only constructs it when
 * `rendererConfig.useWebGPU` is set, which this site never does. Aliasing
 * the import here keeps the WebGPU renderer and TSL out of the bundle.
 */
export class WebGPURenderer {
  constructor() {
    throw new Error('WebGPU renderer is not bundled in this build');
  }
}
