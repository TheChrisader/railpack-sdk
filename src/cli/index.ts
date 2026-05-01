import { spawn, SpawnOptions } from "child_process";
import { existsSync } from "fs";
import { platform } from "os";
import type {
  CliResult,
  BuildOptions,
  PrepareOptions,
} from "../types/index.js";

function runCommand(
  args: string[],
  options?: { env?: Record<string, string>; cwd?: string },
): Promise<CliResult> {
  return new Promise((resolve) => {
    const spawnOptions: SpawnOptions = {
      cwd: options?.cwd ?? process.cwd(),
      env: { ...process.env, ...(options?.env ?? {}) },
      shell: platform() === "win32",
    };

    const proc = spawn("railpack", args, spawnOptions);

    let stdout = "";
    let stderr = "";

    proc.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    proc.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    proc.on("close", (code) => {
      resolve({ exitCode: code ?? 0, stdout, stderr });
    });

    proc.on("error", (err) => {
      resolve({
        exitCode: 1,
        stdout: "",
        stderr: `Failed to start railpack process: ${err.message}`,
      });
    });
  });
}

/**
 * Typed wrapper around the Railpack CLI binary.
 *
 * Requires the `railpack` binary to be installed and available in `$PATH`.
 *
 * @example
 * ```ts
 * const cli = new RailpackCli();
 * await cli.build("./my-app", { tag: "my-app:latest" });
 * ```
 */
export class RailpackCli {
  private readonly railpackBin: string;

  constructor(options?: { binPath?: string }) {
    this.railpackBin = options?.binPath ?? "railpack";
  }

  async isInstalled(): Promise<boolean> {
    const result = await runCommand(["--version"]);
    return result.exitCode === 0;
  }

  async version(): Promise<string> {
    const result = await this.run(["--version"]);
    if (result.exitCode !== 0) {
      throw new RailpackCliError("Failed to get railpack version", result);
    }
    return result.stdout.trim();
  }

  async build(context?: string, options?: BuildOptions): Promise<CliResult> {
    const args = this.buildArgs("build", context, options);
    if (options?.tag) {
      args.push("--name", options.tag);
    }
    return this.run(args, options);
  }

  async buildOrThrow(
    context?: string,
    options?: BuildOptions,
  ): Promise<CliResult> {
    const result = await this.build(context, options);
    if (result.exitCode !== 0) {
      throw new RailpackCliError("railpack build failed", result);
    }
    return result;
  }

  async prepare(
    context?: string,
    options?: PrepareOptions,
  ): Promise<CliResult> {
    const args = this.buildArgs("prepare", context, options);
    if (options?.outputFile) {
      args.push("--out", options.outputFile);
    }
    return this.run(args, options);
  }

  async prepareAndParse<T = unknown>(
    context?: string,
    options?: PrepareOptions,
  ): Promise<T> {
    const result = await this.prepare(context, options);
    if (result.exitCode !== 0) {
      throw new RailpackCliError("railpack prepare failed", result);
    }
    try {
      return JSON.parse(result.stdout) as T;
    } catch {
      throw new RailpackCliError(
        "Failed to parse railpack prepare output as JSON",
        result,
      );
    }
  }

  async plan(
    context?: string,
    options?: Pick<BuildOptions, "configFile" | "env" | "extraArgs">,
  ): Promise<CliResult> {
    const args: string[] = ["plan"];
    if (context) args.push(context);
    if (options?.configFile) args.push("--config", options.configFile);
    if (options?.extraArgs) args.push(...options.extraArgs);
    return this.run(args, options);
  }

  async detect(context?: string): Promise<CliResult> {
    const args: string[] = ["detect"];
    if (context) args.push(context);
    return this.run(args);
  }

  async run(
    args: string[],
    options?: { env?: Record<string, string>; cwd?: string },
  ): Promise<CliResult> {
    return runCommand(args, options);
  }

  private buildArgs(
    subcommand: string,
    context?: string,
    options?: { configFile?: string; extraArgs?: string[] },
  ): string[] {
    const args = [subcommand];
    if (context) args.push(context);
    if (options?.configFile) {
      if (!existsSync(options.configFile)) {
        throw new Error(`Config file not found: ${options.configFile}`);
      }
      args.push("--config", options.configFile);
    }
    if (options?.extraArgs) {
      args.push(...options.extraArgs);
    }
    return args;
  }
}

export class RailpackCliError extends Error {
  readonly result: CliResult;

  constructor(message: string, result: CliResult) {
    super(
      `${message}\n  exit code: ${result.exitCode}\n  stderr: ${result.stderr.trim()}`,
    );
    this.name = "RailpackCliError";
    this.result = result;
  }
}
