import { RailpackConfigBuilder } from "./builder.js";
import type { RailpackConfig } from "../types/index.js";

/**
 * Pre-built config presets for common project types.
 * Each preset returns a fully configured `RailpackConfigBuilder` that you can
 * further customise before calling `.build()` or `.writeToFile()`.
 */

export interface NodePresetOptions {
  nodeVersion?: string;
  packageManager?: "npm" | "yarn" | "pnpm" | "bun";
  startCommand?: string;
  buildCommand?: string;
}

/**
 * Preset for a Node.js application.
 *
 * @example
 * ```ts
 * const config = nodePreset({ nodeVersion: "22", packageManager: "pnpm" })
 *   .setStartCommand("node dist/server.js")
 *   .build();
 * ```
 */
export function nodePreset(
  options: NodePresetOptions = {},
): RailpackConfigBuilder {
  const {
    nodeVersion = "22",
    packageManager = "npm",
    startCommand,
    buildCommand,
  } = options;

  const installCmd: Record<typeof packageManager, string> = {
    npm: "npm ci",
    yarn: "yarn install --frozen-lockfile",
    pnpm: "pnpm install --frozen-lockfile",
    bun: "bun install --frozen-lockfile",
  };

  const defaultBuildCmd: Record<typeof packageManager, string> = {
    npm: "npm run build",
    yarn: "yarn build",
    pnpm: "pnpm build",
    bun: "bun run build",
  };

  const defaultStartCmd: Record<typeof packageManager, string> = {
    npm: "npm start",
    yarn: "yarn start",
    pnpm: "pnpm start",
    bun: "bun start",
  };

  return new RailpackConfigBuilder()
    .setProvider("node")
    .withPackages({ node: nodeVersion })
    .addSharedCache("npm-install", "/root/.npm")
    .addStep("install", (step) =>
      step
        .fromLocal({
          include: [
            "package.json",
            "package-lock.json",
            "yarn.lock",
            "pnpm-lock.yaml",
            "bun.lockb",
          ],
        })
        .addExecCommand(installCmd[packageManager], "Install dependencies")
        .addCaches("npm-install"),
    )
    .addStep("build", (step) =>
      step
        .fromStep("install")
        .fromLocal({ include: ["."] })
        .addExecCommand(
          buildCommand ?? defaultBuildCmd[packageManager],
          "Build",
        ),
    )
    .setStartCommand(startCommand ?? defaultStartCmd[packageManager]);
}

export interface PythonPresetOptions {
  pythonVersion?: string;
  packageManager?: "pip" | "poetry";
  startCommand?: string;
}

export function pythonPreset(
  options: PythonPresetOptions = {},
): RailpackConfigBuilder {
  const {
    pythonVersion = "3.13",
    packageManager = "pip",
    startCommand = "python main.py",
  } = options;

  const installCmd =
    packageManager === "poetry"
      ? "poetry install --no-dev"
      : "pip install -r requirements.txt";

  return new RailpackConfigBuilder()
    .setProvider("python")
    .withPackages({ python: pythonVersion })
    .addSharedCache("pip", "/root/.cache/pip")
    .addStep("install", (step) =>
      step
        .fromLocal({
          include: ["requirements.txt", "pyproject.toml", "poetry.lock"],
        })
        .addExecCommand(installCmd, "Install dependencies")
        .addCaches("pip"),
    )
    .setStartCommand(startCommand);
}

export interface GoPresetOptions {
  goVersion?: string;
  entrypoint?: string;
  binaryName?: string;
}

export function goPreset(options: GoPresetOptions = {}): RailpackConfigBuilder {
  const { goVersion = "1.22", entrypoint = ".", binaryName = "app" } = options;

  return new RailpackConfigBuilder()
    .setProvider("go")
    .withPackages({ go: goVersion })
    .addSharedCache("go-mod", "/go/pkg/mod")
    .addStep("build", (step) =>
      step
        .fromLocal({ include: ["."] })
        .addExecCommand(
          `go build -o /app/${binaryName} ${entrypoint}`,
          "Build binary",
        )
        .addCaches("go-mod"),
    )
    .setStartCommand(`/app/${binaryName}`);
}

export interface StaticSitePresetOptions {
  nodeVersion?: string;
  buildCommand?: string;
  outputDir?: string;
}

export function staticSitePreset(
  options: StaticSitePresetOptions = {},
): RailpackConfigBuilder {
  const {
    nodeVersion = "22",
    buildCommand = "npm run build",
    outputDir = "dist",
  } = options;

  return new RailpackConfigBuilder()
    .setProvider("staticfile")
    .withPackages({ node: nodeVersion })
    .addSharedCache("npm-install", "/root/.npm")
    .addStep("install", (step) =>
      step
        .fromLocal({ include: ["package.json", "package-lock.json"] })
        .addExecCommand("npm ci", "Install dependencies")
        .addCaches("npm-install"),
    )
    .addStep("build", (step) =>
      step
        .fromStep("install")
        .fromLocal({ include: ["."] })
        .addExecCommand(buildCommand, "Build static assets"),
    )
    .withDeploy((deploy) => ({
      ...deploy,
      inputs: [
        ...(deploy.inputs ?? []),
        { step: "build", include: [outputDir] },
      ],
    }));
}

export const presets = {
  node: nodePreset,
  python: pythonPreset,
  go: goPreset,
  staticSite: staticSitePreset,
} as const;

export type PresetName = keyof typeof presets;

/**
 * Create a config from a named preset.
 *
 * @example
 * ```ts
 * const config = fromPreset("node", { nodeVersion: "22" }).build();
 * ```
 */
export function fromPreset<K extends PresetName>(
  name: K,
  options?: Parameters<(typeof presets)[K]>[0],
): RailpackConfigBuilder {
  // @ts-expect-error — options type is dynamically resolved
  return presets[name](options);
}

/**
 * Merge multiple `RailpackConfig` objects together. Later configs take
 * precedence for scalar fields; arrays and maps are merged.
 */
export function mergeConfigs(...configs: RailpackConfig[]): RailpackConfig {
  return configs.reduce<RailpackConfig>((acc, cfg) => {
    return {
      ...acc,
      ...cfg,
      buildAptPackages: [
        ...(acc.buildAptPackages ?? []),
        ...(cfg.buildAptPackages ?? []),
      ],
      packages: { ...(acc.packages ?? {}), ...(cfg.packages ?? {}) },
      secrets: [...(acc.secrets ?? []), ...(cfg.secrets ?? [])],
      caches: { ...(acc.caches ?? {}), ...(cfg.caches ?? {}) },
      steps: { ...(acc.steps ?? {}), ...(cfg.steps ?? {}) },
      deploy: { ...(acc.deploy ?? {}), ...(cfg.deploy ?? {}) },
    };
  }, {});
}
