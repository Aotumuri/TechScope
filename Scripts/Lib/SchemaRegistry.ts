// Loads the versioned JSON Schemas (Schemas/V1, Schemas/V2) into strict Ajv instances and exposes typed validators per schema version.
import { Ajv2020 } from "ajv/dist/2020.js";
import type { ValidateFunction } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root (parent of Scripts/). */
export const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Schema versions the validator understands. */
export const SUPPORTED_SCHEMA_VERSIONS = [1, 2] as const;

/** A supported schema version. */
export type SchemaVersion = (typeof SUPPORTED_SCHEMA_VERSIONS)[number];

/** Names of the schema files present in every version. */
export const SCHEMA_NAMES = ["Issue", "Sources", "Chart", "Table", "Review"] as const;

/** Names of the schema files that exist from version 2 on. */
export const SCHEMA_NAMES_V2_ONLY = ["Diagram"] as const;

/** A schema name. */
export type SchemaName = (typeof SCHEMA_NAMES)[number];

/** Compiled validators for every schema and the Markdown front matter definition. */
export interface SchemaRegistry {
  /** Schema version this registry was compiled from. */
  version: SchemaVersion;
  issue: ValidateFunction;
  sources: ValidateFunction;
  chart: ValidateFunction;
  table: ValidateFunction;
  review: ValidateFunction;
  frontmatter: ValidateFunction;
  /** Diagram validator; null for version 1, which has no diagrams. */
  diagram: ValidateFunction | null;
}

const cache = new Map<SchemaVersion, SchemaRegistry>();

/**
 * Returns the directory holding the schema files of a version.
 *
 * @param version - Schema version.
 * @returns The absolute directory, e.g. <repo>/Schemas/V2.
 */
export function GetSchemaDirectory(version: SchemaVersion): string {
  return path.join(REPOSITORY_ROOT, "Schemas", `V${version}`);
}

/**
 * Narrows an unknown value to a supported schema version.
 *
 * @param value - Candidate, usually Metadata.json schemaVersion.
 * @returns True when the value is 1 or 2.
 */
export function IsSchemaVersion(value: unknown): value is SchemaVersion {
  return (SUPPORTED_SCHEMA_VERSIONS as readonly unknown[]).includes(value);
}

/**
 * Builds (once per version) the registry of compiled validators.
 *
 * @param version - Schema version; defaults to 1 for backward compatibility.
 * @returns The compiled validators.
 */
export function LoadSchemaRegistry(version: SchemaVersion = 1): SchemaRegistry {
  const existing = cache.get(version);
  if (existing) return existing;
  const schemaDir = GetSchemaDirectory(version);
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
  addFormats(ajv);
  const names: string[] = version === 1 ? [...SCHEMA_NAMES] : [...SCHEMA_NAMES, ...SCHEMA_NAMES_V2_ONLY];
  const schemas = names.map((name) => JSON.parse(fs.readFileSync(path.join(schemaDir, `${name}.schema.json`), "utf8")) as { $id: string });
  for (const schema of schemas) ajv.addSchema(schema);
  const byName = (name: string): ValidateFunction => ajv.getSchema(schemas[names.indexOf(name)]!.$id) as ValidateFunction;
  const registry: SchemaRegistry = {
    version,
    issue: byName("Issue"),
    sources: byName("Sources"),
    chart: byName("Chart"),
    table: byName("Table"),
    review: byName("Review"),
    frontmatter: ajv.getSchema(`${schemas[0]!.$id}#/$defs/frontmatter`) as ValidateFunction,
    diagram: version === 1 ? null : byName("Diagram"),
  };
  cache.set(version, registry);
  return registry;
}

/**
 * Formats Ajv errors as short readable messages.
 *
 * @param validate - A validator that has just failed.
 * @returns One message per error, e.g. "/articles/0/id must match pattern ...".
 */
export function FormatSchemaErrors(validate: ValidateFunction): string[] {
  return (validate.errors ?? []).map((e) => {
    const params = (e.params ?? {}) as Record<string, unknown>;
    const extra = "additionalProperty" in params ? ` (${String(params.additionalProperty)})` : "unevaluatedProperty" in params ? ` (${String(params.unevaluatedProperty)})` : "";
    return `${e.instancePath || "(root)"} ${e.message ?? "invalid"}${extra}`;
  });
}
