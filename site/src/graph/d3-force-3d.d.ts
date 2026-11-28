// Minimal types for d3-force-3d@3.0.6 (ships none), covering what layout3d.ts uses.
declare module 'd3-force-3d' {
  export interface SimNode {
    index?: number;
    x?: number;
    y?: number;
    z?: number;
    vx?: number;
    vy?: number;
    vz?: number;
    fx?: number | null;
    fy?: number | null;
    fz?: number | null;
  }
  export interface Force<N> {
    (alpha: number): void;
    initialize?(nodes: N[], ...args: unknown[]): void;
  }
  export interface Simulation<N extends SimNode> {
    tick(iterations?: number): this;
    stop(): this;
    alpha(): number;
    alpha(a: number): this;
    alphaTarget(a: number): this;
    alphaDecay(a: number): this;
    velocityDecay(a: number): this;
    randomSource(r: () => number): this;
    numDimensions(n: number): this;
    nodes(): N[];
    force(name: string, f: Force<N> | null): this;
  }
  export function forceSimulation<N extends SimNode>(nodes?: N[], numDimensions?: number): Simulation<N>;
  export interface LinkForce<N, L> extends Force<N> {
    links(l: L[]): this;
    id(f: (n: N) => string): this;
    distance(f: number | ((l: L) => number)): this;
    strength(f: number | ((l: L) => number)): this;
    iterations(n: number): this;
  }
  export function forceLink<N, L>(links?: L[]): LinkForce<N, L>;
  export interface ManyBodyForce<N> extends Force<N> {
    strength(f: number | ((n: N) => number)): this;
    distanceMax(d: number): this;
    theta(t: number): this;
  }
  export function forceManyBody<N>(): ManyBodyForce<N>;
}
