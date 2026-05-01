export type {
  StepLayer,
  ImageLayer,
  LocalLayer,
  Layer,
  ExecCommand,
  PathCommand,
  CopyCommand,
  FileCommand,
  SpreadCommand,
  Command,
  Cache,
  CacheType,
  Step,
  DeployConfig,
  RailpackConfig,
  CliResult,
  BuildOptions,
  PrepareOptions,
} from "./types/index.js";

export {
  RailpackConfigBuilder,
  StepBuilder,
  RAILPACK_SCHEMA_URL,
} from "./config/builder.js";

export {
  nodePreset,
  pythonPreset,
  goPreset,
  staticSitePreset,
  presets,
  fromPreset,
  mergeConfigs,
} from "./config/presets.js";

export type {
  NodePresetOptions,
  PythonPresetOptions,
  GoPresetOptions,
  StaticSitePresetOptions,
  PresetName,
} from "./config/presets.js";

export { RailpackCli, RailpackCliError } from "./cli/index.js";

import { RailpackConfigBuilder } from "./config/builder.js";
import { RailpackCli } from "./cli/index.js";

export function createConfig(): RailpackConfigBuilder {
  return new RailpackConfigBuilder();
}

export function createCli(options?: { binPath?: string }): RailpackCli {
  return new RailpackCli(options);
}
