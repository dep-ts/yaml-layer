// deno-lint-ignore-file no-explicit-any
// import type { ObjectSchema } from '@dep/schema';
import { resolveConfigPath } from '@/utils/path.ts';
import { toFileUrl } from '@dep/path';
import { bold, red } from '@std/fmt/colors';

/**
 * Represents the standard structure of a processed YAML entry.
 */
export interface ContentEntry {
  /** The URL-friendly identifier derived from the filename. */
  _slug: string;
  /** The absolute system path to the source file. */
  _filePath: string;
  /** The raw, unparsed string content of the YAML file. */
  _raw: string;
  [key: string]: any;
}

/**
 * Configuration options for the YamlLayer build process.
 */
export interface YamlLayerConfig<T = any> {
  /** The directory containing source YAML content. Defaults to `./content`. */
  contentDir?: string;
  /** The directory where JSON and the main.ts index will be generated. Defaults to `.yaml-layer`. */
  outDir?: string;
  /** The base name for the exported TypeScript constants. Defaults to `Content`. */
  docType?: string;
  /** Substrings to ignore in file paths (e.g., ['_drafts', '.temp']). */
  exclude?: Array<string>;
  /** Functions to transform parsed data before it is saved to disk. */
  transforms?: Record<string, (entry: ContentEntry) => T | Promise<T>>;
  /** Validation schemas (e.g., from `@dep/schema`) to enforce structure per group. */
  schemas?: Record<
    string,
    {
      parseAsync: (data: unknown) => Promise<Record<PropertyKey, any>>;
      type: 'object';
    }
  >;
}
/**
 * Helper function to provide type-safety when defining a configuration file.
 * * @param config The YamlLayer configuration object.
 * @returns The validated configuration object.
 */
export function defineConfig<T>(
  config: YamlLayerConfig<T>,
): YamlLayerConfig<T> {
  return config;
}

/**
 * Dynamically loads the configuration file from the filesystem.
 * * @param configPath Optional explicit path to a config file.
 * If omitted, it looks for `yaml-layer.config.ts` in the current working directory.
 * @returns The loaded configuration merged with the detected config path.
 */
export async function loadConfig(
  configPath?: string,
): Promise<YamlLayerConfig & { configPath?: string; ok?: boolean }> {
  const filePath = resolveConfigPath(configPath);

  if (!filePath) {
    return {};
  }

  try {
    const fileUrl = toFileUrl(filePath);
    const modulePath = `${fileUrl.href}?update=${Date.now()}`;
    const mod = await import(modulePath);
    const config = mod.default ?? mod;

    if (config && typeof config === 'object') {
      return { ...config, configPath: filePath };
    }

    return { configPath: filePath };
  } catch (error) {
    if (error instanceof Error) {
      console.error(`\n  ${red(bold('Error:'))} ${error.message}`);
    }
    return { ok: false };
  }
}
