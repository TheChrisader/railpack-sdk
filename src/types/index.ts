/**
 * Core types for the Railpack SDK.
 * Based on the official Railpack JSON schema at https://schema.railpack.com
 */

export interface StepLayer {
  step: string;
  include?: string[];
  exclude?: string[];
}

export interface ImageLayer {
  image: string;
  include?: string[];
  exclude?: string[];
}

export interface LocalLayer {
  local: true;
  include?: string[];
  exclude?: string[];
}

export type Layer = StepLayer | ImageLayer | LocalLayer;

export interface ExecCommand {
  cmd: string;
  customName?: string;
}

export interface PathCommand {
  path: string;
}

export interface CopyCommand {
  src: string;
  dest: string;
  image?: string;
}

export interface FileCommand {
  path: string;
  name: string;
  mode?: number;
  customName?: string;
}

export type SpreadCommand = "...";

export type Command =
  | string
  | SpreadCommand
  | ExecCommand
  | PathCommand
  | CopyCommand
  | FileCommand;

export type CacheType = "shared" | "locked";

export interface Cache {
  directory: string;
  /**
   * - `shared`: Multiple builds can read/write simultaneously (package managers)
   * - `locked`: Only one build at a time (apt, etc.)
   * @default "shared"
   */
  type?: CacheType;
}

export interface Step {
  inputs?: Layer[];
  commands?: Command[];
  secrets?: string[];
  assets?: Record<string, string>;
  variables?: Record<string, string>;
  caches?: string[];
  deployOutputs?: Layer[];
}

export interface DeployConfig {
  base?: ImageLayer;
  inputs?: (Layer | SpreadCommand)[];
  startCommand?: string;
  variables?: Record<string, string>;
  paths?: string[];
}

export interface RailpackConfig {
  $schema?: string;
  provider?: string;
  buildAptPackages?: string[];
  packages?: Record<string, string>;
  caches?: Record<string, Cache>;
  secrets?: string[];
  steps?: Record<string, Step>;
  deploy?: DeployConfig;
}

export interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface BuildOptions {
  context?: string;
  tag?: string;
  configFile?: string;
  env?: Record<string, string>;
  extraArgs?: string[];
}

export interface PrepareOptions {
  context?: string;
  outputFile?: string;
  configFile?: string;
  env?: Record<string, string>;
  extraArgs?: string[];
}
