<!--
  SortableTable: semantic HTML table of a declarative Table spec. Server-rendered as a plain table; after hydration the column headers become sort buttons.
-->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Format } from "../I18n/Index.ts";

/** A column definition of the table. */
interface Column {
  key: string;
  label: string;
  type: "string" | "number" | "integer" | "date" | "boolean";
  unit?: string;
  /** Display kind: plain text, code, badge, or a check mark for booleans. */
  format?: "plain" | "code" | "badge" | "check";
}

/** Cell value of a table row. */
type Cell = string | number | boolean | null;

const props = defineProps<{
  table: {
    id: string;
    title: string;
    columns: Column[];
    rows: Record<string, Cell>[];
    sort?: { key: string; direction: "asc" | "desc" };
  };
  /** Localized UI messages. */
  messages: Record<string, string>;
}>();

const interactive = ref(false);
const sortKey = ref<string | null>(props.table.sort?.key ?? null);
const sortDir = ref<"asc" | "desc">(props.table.sort?.direction ?? "asc");

onMounted(() => {
  interactive.value = true;
});

/** Rows ordered by the current sort; missing values always come last. */
const sortedRows = computed(() => {
  const key = sortKey.value;
  if (key === null) return props.table.rows;
  const factor = sortDir.value === "asc" ? 1 : -1;
  return [...props.table.rows].sort((a, b) => {
    const [x, y] = [a[key] ?? null, b[key] ?? null];
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    if (typeof x === "number" && typeof y === "number") return (x - y) * factor;
    return String(x).localeCompare(String(y), "ja") * factor;
  });
});

/** Header text including the unit. */
function headerText(column: Column): string {
  return column.unit ? `${column.label} (${column.unit})` : column.label;
}

/** ARIA sort state of a column. */
function ariaSort(column: Column): "ascending" | "descending" | "none" {
  if (sortKey.value !== column.key) return "none";
  return sortDir.value === "asc" ? "ascending" : "descending";
}

/** Toggles the sort on a column. */
function sortBy(column: Column): void {
  if (sortKey.value === column.key) sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  else {
    sortKey.value = column.key;
    sortDir.value = "asc";
  }
}

/** Display text of a cell (missing values are rendered separately). */
function cellText(column: Column, value: Cell): string {
  if (column.type === "boolean") return props.messages[value ? "table.true" : "table.false"] ?? String(value);
  return String(value);
}
</script>

<template>
  <div class="table-scroll" role="region" tabindex="0" :aria-label="Format(messages['table.scrollRegion'] ?? '', { title: table.title })">
    <table>
      <caption>
        {{
          table.title
        }}
      </caption>
      <thead>
        <tr>
          <th v-for="column in table.columns" :key="column.key" scope="col" :aria-sort="interactive ? ariaSort(column) : undefined">
            <button v-if="interactive" type="button" class="sort-button" :aria-label="Format(messages['table.sortBy'] ?? '', { column: headerText(column) })" @click="sortBy(column)">
              <span>{{ headerText(column) }}</span>
              <span aria-hidden="true">{{ sortKey === column.key ? (sortDir === "asc" ? "▲" : "▼") : "↕" }}</span>
            </button>
            <template v-else>{{ headerText(column) }}</template>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in sortedRows" :key="index">
          <td v-for="column in table.columns" :key="column.key" :class="{ num: column.type === 'number' || column.type === 'integer' }">
            <span v-if="row[column.key] === null || row[column.key] === undefined" class="missing">{{ messages["table.missing"] }}</span>
            <code v-else-if="column.format === 'code'">{{ cellText(column, row[column.key] as Cell) }}</code>
            <span v-else-if="column.format === 'badge'" class="badge">{{ cellText(column, row[column.key] as Cell) }}</span>
            <template v-else-if="column.format === 'check'"
              ><span class="check-mark" aria-hidden="true">{{ row[column.key] ? "✓" : "✗" }}</span> {{ cellText(column, row[column.key] as Cell) }}</template
            >
            <template v-else>{{ cellText(column, row[column.key] as Cell) }}</template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
