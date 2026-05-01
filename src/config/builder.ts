import { writeFile } from "fs/promises";
import * as path from "path";
import type {
  RailpackConfig,
  Step,
  Cache,
  DeployConfig,
  Layer,
  Command,
  ExecCommand,
  PathCommand,
  CopyCommand,
  FileCommand,
} from "../types/index.js";

export const RAILPACK_SCHEMA_URL = "https://schema.railpack.com";

/**
 * Fluent builder for constructing a `railpack.json` configuration file.
 *
 * @example
 * ```ts
 * const config = new RailpackConfigBuilder()
 *   .withPackages({ node: "22", python: "3.13" })
 *   .addStep("install", step => step.addExecCommand("npm ci"))
 *   .setStartCommand("node dist/index.js")
 *   .build();
 * ```
 */
export class RailpackConfigBuilder {
  private config: RailpackConfig = {};

  constructor(includeSchema = true) {
    if (includeSchema) {
      this.config.$schema = RAILPACK_SCHEMA_URL;
    }
  }

  setProvider(provider: string): this {
    this.config.provider = provider;
    return this;
  }

  addBuildAptPackages(...packages: string[]): this {
    this.config.buildAptPackages = [
      ...(this.config.buildAptPackages ?? []),
      ...packages,
    ];
    return this;
  }

  withPackages(packages: Record<string, string>): this {
    this.config.packages = { ...(this.config.packages ?? {}), ...packages };
    return this;
  }

  addSecrets(...secrets: string[]): this {
    this.config.secrets = [...(this.config.secrets ?? []), ...secrets];
    return this;
  }

  addCache(name: string, cache: Cache): this {
    this.config.caches = { ...(this.config.caches ?? {}), [name]: cache };
    return this;
  }

  addSharedCache(name: string, directory: string): this {
    return this.addCache(name, { directory, type: "shared" });
  }

  addLockedCache(name: string, directory: string): this {
    return this.addCache(name, { directory, type: "locked" });
  }

  /**
   * Add or replace a build step.
   *
   * @param name  Name of the step (e.g. "install", "build")
   * @param step  Step object or a callback that receives a StepBuilder
   */
  addStep(
    name: string,
    step: Step | ((builder: StepBuilder) => StepBuilder),
  ): this {
    const resolved =
      typeof step === "function" ? step(new StepBuilder()).build() : step;
    this.config.steps = { ...(this.config.steps ?? {}), [name]: resolved };
    return this;
  }

  setStartCommand(command: string): this {
    this.config.deploy = {
      ...(this.config.deploy ?? {}),
      startCommand: command,
    };
    return this;
  }

  setDeploy(deploy: DeployConfig): this {
    this.config.deploy = deploy;
    return this;
  }

  withDeploy(fn: (current: DeployConfig) => DeployConfig): this {
    this.config.deploy = fn(this.config.deploy ?? {});
    return this;
  }

  build(): RailpackConfig {
    return JSON.parse(JSON.stringify(this.config)) as RailpackConfig;
  }

  toJSON(pretty = true): string {
    return JSON.stringify(this.build(), null, pretty ? 2 : undefined);
  }

  async writeToFile(filePath = "railpack.json"): Promise<string> {
    const resolved = path.resolve(filePath);
    await writeFile(resolved, this.toJSON(), "utf8");
    return resolved;
  }
}

export class StepBuilder {
  private step: Step = {};

  fromStep(
    stepName: string,
    options?: { include?: string[]; exclude?: string[] },
  ): this {
    const layer: Layer = { step: stepName, ...options };
    this.step.inputs = [...(this.step.inputs ?? []), layer];
    return this;
  }

  fromImage(
    image: string,
    options?: { include?: string[]; exclude?: string[] },
  ): this {
    const layer: Layer = { image, ...options };
    this.step.inputs = [...(this.step.inputs ?? []), layer];
    return this;
  }

  fromLocal(options?: { include?: string[]; exclude?: string[] }): this {
    const layer: Layer = { local: true, ...options };
    this.step.inputs = [...(this.step.inputs ?? []), layer];
    return this;
  }

  addCommand(command: Command): this {
    this.step.commands = [...(this.step.commands ?? []), command];
    return this;
  }

  addExecCommand(cmd: string, customName?: string): this {
    const command: ExecCommand = customName ? { cmd, customName } : { cmd };
    return this.addCommand(command);
  }

  addPathCommand(dir: string): this {
    const command: PathCommand = { path: dir };
    return this.addCommand(command);
  }

  addCopyCommand(src: string, dest: string, fromImage?: string): this {
    const command: CopyCommand = fromImage
      ? { src, dest, image: fromImage }
      : { src, dest };
    return this.addCommand(command);
  }

  addFileCommand(
    filePath: string,
    name: string,
    options?: { mode?: number; customName?: string },
  ): this {
    const command: FileCommand = { path: filePath, name, ...options };
    return this.addCommand(command);
  }

  extendCommands(): this {
    return this.addCommand("...");
  }

  addSecrets(...secrets: string[]): this {
    this.step.secrets = [...(this.step.secrets ?? []), ...secrets];
    return this;
  }

  addCaches(...cacheIds: string[]): this {
    this.step.caches = [...(this.step.caches ?? []), ...cacheIds];
    return this;
  }

  addVariable(name: string, value: string): this {
    this.step.variables = { ...(this.step.variables ?? {}), [name]: value };
    return this;
  }

  addAsset(name: string, content: string): this {
    this.step.assets = { ...(this.step.assets ?? {}), [name]: content };
    return this;
  }

  build(): Step {
    return JSON.parse(JSON.stringify(this.step)) as Step;
  }
}
