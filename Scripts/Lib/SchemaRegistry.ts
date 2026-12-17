// Loads the versioned JSON Schemas from Schemas/V1 into a strict Ajv instance and exposes typed validators.
import { Ajv2020 } from "ajv/dist/2020.js";
import type { ValidateFunction } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root (parent of Scripts/). */
export const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Names of the V1 schema files. */
export const SCHEMA_NAMES = ["Issue", "Sources", "Chart", "Table", "Review"] as const;

/** A schema name. */
export type SchemaName = (typeof SCHEMA_NAMES)[number];

/** Compiled validators for every schema and the Markdown front matter definition. */
export interface SchemaRegistry {
  issue: ValidateFunction;
  sources: ValidateFunction;
  chart: ValidateFunction;
  table: ValidateFunction;
  review: ValidateFunction;
  frontmatter: ValidateFunction;
}

let cached: SchemaRegistry | null = null;

/**
 * Builds (once) the registry of compiled validators.
 *
 * @param schemaDir - Directory with the V1 schema files; defaults to the repository's Schemas/V1.
 * @returns The compiled validators.
 */
export function LoadSchemaRegistry(schemaDir: string = path.join(REPOSITORY_ROOT, "Schemas", "V1")): SchemaRegistry {
  if (cached && schemaDir === path.join(REPOSITORY_ROOT, "Schemas", "V1")) return cached;
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
  addFormats(ajv);
  const schemas = SCHEMA_NAMES.map((name) => JSON.parse(fs.readFileSync(path.join(schemaDir, `${name}.schema.json`), "utf8")) as { $id: string });
  for (const schema of schemas) ajv.addSchema(schema);
  const byName = (name: SchemaName): ValidateFunction => ajv.getSchema(schemas[SCHEMA_NAMES.indexOf(name)]!.$id) as ValidateFunction;
  const registry: SchemaRegistry = {
    issue: byName("Issue"),
    sources: byName("Sources"),
    chart: byName("Chart"),
    table: byName("Table"),
    review: byName("Review"),
    frontmatter: ajv.getSchema(`${schemas[0]!.$id}#/$defs/frontmatter`) as ValidateFunction,
  };
  if (schemaDir === path.join(REPOSITORY_ROOT, "Schemas", "V1")) cached = registry;
  return registry;
}

/**
 * Formats Ajv errors as short readable messages.
 *
 * @param validate - A validator that has just failed.
 * @returns One message per error, e.g. "/articles/0/id must match pattern ...".
 */
export function FormatSchemaErrors(validate: ValidateFunction): string[] {
  return (validate.errors ?? []).map((e) => `${e.instancePath || "(root)"} ${e.message ?? "invalid"}${e.params && "additionalProperty" in e.params ? ` (${String(e.params.additionalProperty)})` : ""}`);
}
