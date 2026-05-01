# railpack-sdk

> TypeScript SDK for [Railpack](https://railpack.com).

---

## Installation

```bash
npm install railpack-sdk
```

> **Note:** CLI features require `railpack` to be installed on your system.  
> See [railpack.com/installation](https://railpack.com/installation) for setup instructions.

---

## Quick Start

### Config Builder

```ts
import { createConfig } from "railpack-sdk";

const config = createConfig()
  .withPackages({ node: "22" })
  .addBuildAptPackages("git", "curl")
  .addStep("install", (step) =>
    step
      .fromLocal({ include: ["package.json", "package-lock.json"] })
      .addExecCommand("npm ci", "Install dependencies"),
  )
  .addStep("build", (step) =>
    step
      .fromStep("install")
      .fromLocal({ include: ["."] })
      .extendCommands() // keeps auto-generated build commands
      .addExecCommand("npm run build:extra"),
  )
  .setStartCommand("node dist/index.js")
  .build();

// Write to disk
await createConfig().writeToFile("railpack.json");
```

### Presets

```ts
import {
  nodePreset,
  pythonPreset,
  goPreset,
  staticSitePreset,
  fromPreset,
} from "railpack-sdk";

const nodeConfig = nodePreset({ nodeVersion: "22", packageManager: "pnpm" })
  .setStartCommand("node dist/server.js")
  .build();

const pythonConfig = pythonPreset({
  pythonVersion: "3.13",
  packageManager: "poetry",
}).build();

const goConfig = goPreset({
  entrypoint: "./cmd/api",
  binaryName: "api-server",
}).build();

const siteConfig = staticSitePreset({
  buildCommand: "vite build",
  outputDir: "dist",
}).build();

// Dynamic preset selection
const config = fromPreset("node", { nodeVersion: "20" }).build();
```

### CLI Wrapper

```ts
import { createCli } from "railpack-sdk";

const cli = createCli();

// Check installation
if (!(await cli.isInstalled())) {
  console.error("railpack is not installed");
  process.exit(1);
}

// Build an image
const result = await cli.build("./my-app", {
  tag: "my-app:latest",
  env: { NODE_ENV: "production" },
});

if (result.exitCode !== 0) {
  console.error(result.stderr);
} else {
  console.log("Build succeeded!");
}

// Or use the throwing variant
await cli.buildOrThrow("./my-app", { tag: "my-app:latest" });

// Generate a build plan (without building)
const plan = await cli.prepareAndParse("./my-app");
console.log(plan);

// Detect project type
const detection = await cli.detect("./my-app");
console.log(detection.stdout);
```

---

## API Reference

### `createConfig()`

Returns a new `RailpackConfigBuilder` instance.

### `RailpackConfigBuilder`

- **`.setProvider(provider)`**: Set language/framework provider (usually auto-detected)
- **`.withPackages(packages)`**: Set package/tool versions (`{ node: "22" }`)
- **`.addBuildAptPackages(...pkgs)`**: Add apt packages for the build phase
- **`.addSecrets(...secrets)`**: Register secret names available during build
- **`.addCache(name, cache)`**: Define a named build cache
- **`.addSharedCache(name, dir)`**: Shorthand: add a shared cache
- **`.addLockedCache(name, dir)`**: Shorthand: add a locked (exclusive) cache
- **`.addStep(name, step)`**: Add a build step (accepts a `Step` object or a `StepBuilder` callback)
- **`.setStartCommand(cmd)`**: Set the container start command
- **`.setDeploy(deploy)`**: Set the full deploy configuration
- **`.withDeploy(fn)`**: Update deploy config via callback
- **`.build()`**: Return the final `RailpackConfig` object
- **`.toJSON(pretty?)`**: Serialize config to a JSON string
- **`.writeToFile(path?)`**: Write config to disk (default: `railpack.json`)

### `StepBuilder`

- **`.fromStep(name, opts?)`**: Add input layer from another step
- **`.fromImage(image, opts?)`**: Add input layer from a Docker image
- **`.fromLocal(opts?)`**: Add input layer from local files
- **`.addCommand(cmd)`**: Add a raw command
- **`.addExecCommand(cmd, name?)`**: Add a shell exec command
- **`.addPathCommand(dir)`**: Add a PATH entry
- **`.addCopyCommand(src, dest, image?)`**: Add a copy command
- **`.addFileCommand(path, name, opts?)`**: Add a file-creation command
- **`.extendCommands()`**: Insert `"..."` spread to extend auto-generated commands
- **`.addSecrets(...secrets)`**: Add secrets for this step
- **`.addCaches(...cacheIds)`**: Add cache IDs for this step
- **`.addVariable(name, value)`**: Add a build variable
- **`.addAsset(name, content)`**: Add a file asset

### `RailpackCli`

```ts
const cli = new RailpackCli({ binPath?: string });
```

- **`.isInstalled()`**: Check if `railpack` binary is available
- **`.version()`**: Get the installed version string
- **`.build(context?, opts?)`**: Run `railpack build`
- **`.buildOrThrow(context?, opts?)`**: Run `railpack build`, throws on failure
- **`.prepare(context?, opts?)`**: Run `railpack prepare`
- **`.prepareAndParse(context?, opts?)`**: Run `railpack prepare` and parse JSON output
- **`.plan(context?, opts?)`**: Run `railpack plan`
- **`.detect(context?)`**: Run `railpack detect`
- **`.run(args, opts?)`**: Run a raw `railpack` command

---

## Merging Configs

```ts
import { mergeConfigs, nodePreset } from "railpack-sdk";

const base = nodePreset({ nodeVersion: "22" }).build();
const overrides = {
  buildAptPackages: ["imagemagick"],
  deploy: { startCommand: "node dist/worker.js" },
};

const final = mergeConfigs(base, overrides);
```
