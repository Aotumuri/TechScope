<!--
  ArchiveFilter: issue archive grouped by year and month. Server-rendered as a complete plain list; after hydration it adds date, tag and category filters.
-->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Format } from "../I18n/Index.ts";

/** One issue row of the archive. */
interface ArchiveEntry {
  id: string;
  url: string;
  title: string;
  key: string;
  sortDate: string;
  periodLabel: string;
  summary: string | null;
  articleCount: number;
  tags: string[];
  categories: string[];
}

const props = defineProps<{
  entries: ArchiveEntry[];
  /** Localized UI messages. */
  messages: Record<string, string>;
  /** Category ID to localized label. */
  categoryLabels: Record<string, string>;
  /** Root-relative URL of the category pages' base, e.g. /TechScope/categories/. */
  categoryBase: string;
}>();

const mounted = ref(false);
const from = ref("");
const to = ref("");
const tag = ref("");
const category = ref("");

const allTags = computed(() => [...new Set(props.entries.flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b, "ja")));
const allCategories = computed(() => [...new Set(props.entries.flatMap((e) => e.categories))]);

const visible = computed(() => props.entries.filter((e) => (from.value === "" || e.sortDate >= from.value) && (to.value === "" || e.sortDate <= to.value) && (tag.value === "" || e.tags.includes(tag.value)) && (category.value === "" || e.categories.includes(category.value))));

/** Entries grouped by year then month, in the given (newest first) order. */
const groups = computed(() => {
  const years: { year: string; months: { month: string; items: ArchiveEntry[] }[] }[] = [];
  for (const entry of visible.value) {
    const [year, month] = [entry.sortDate.slice(0, 4), entry.sortDate.slice(5, 7)];
    let y = years.find((g) => g.year === year);
    if (!y) years.push((y = { year, months: [] }));
    let m = y.months.find((g) => g.month === month);
    if (!m) y.months.push((m = { month, items: [] }));
    m.items.push(entry);
  }
  return years;
});

/** Writes the active filters to the URL so a filtered view can be shared. */
function syncUrl(): void {
  const params = new URLSearchParams();
  if (from.value) params.set("from", from.value);
  if (to.value) params.set("to", to.value);
  if (tag.value) params.set("tag", tag.value);
  if (category.value) params.set("category", category.value);
  const query = params.toString();
  history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}`);
}

/** Clears every filter. */
function reset(): void {
  from.value = to.value = tag.value = category.value = "";
  syncUrl();
}

onMounted(() => {
  const params = new URLSearchParams(location.search);
  from.value = params.get("from") ?? "";
  to.value = params.get("to") ?? "";
  tag.value = params.get("tag") ?? "";
  category.value = params.get("category") ?? "";
  mounted.value = true;
});
</script>

<template>
  <div class="archive" data-testid="archive">
    <form v-if="mounted" class="filter-form" role="search" :aria-label="messages['archive.filterHeading']" @submit.prevent @change="syncUrl" @input="syncUrl">
      <div>
        <label for="filter-from">{{ messages["archive.from"] }}</label>
        <input id="filter-from" v-model="from" type="date" />
      </div>
      <div>
        <label for="filter-to">{{ messages["archive.to"] }}</label>
        <input id="filter-to" v-model="to" type="date" />
      </div>
      <div>
        <label for="filter-tag">{{ messages["archive.tag"] }}</label>
        <select id="filter-tag" v-model="tag">
          <option value="">{{ messages["archive.all"] }}</option>
          <option v-for="t in allTags" :key="t" :value="t">{{ t }}</option>
        </select>
      </div>
      <div>
        <label for="filter-category">{{ messages["archive.category"] }}</label>
        <select id="filter-category" v-model="category">
          <option value="">{{ messages["archive.all"] }}</option>
          <option v-for="c in allCategories" :key="c" :value="c">{{ categoryLabels[c] ?? c }}</option>
        </select>
      </div>
      <div>
        <button type="button" @click="reset">{{ messages["archive.reset"] }}</button>
      </div>
    </form>
    <p v-if="mounted" role="status" data-testid="archive-status">
      {{ visible.length === 0 ? messages["archive.noMatch"] : Format(messages["archive.result"] ?? "", { count: visible.length }) }}
    </p>

    <section v-for="g in groups" :key="g.year" class="year-block">
      <h2>{{ Format(messages["archive.yearLabel"] ?? "", { year: g.year }) }}</h2>
      <section v-for="m in g.months" :key="m.month" class="month-block">
        <h3>{{ Format(messages["archive.monthLabel"] ?? "", { month: Number(m.month) }) }}</h3>
        <ul class="card-grid">
          <li v-for="e in m.items" :key="e.id" class="card" :data-issue-id="e.id">
            <p class="card-title">
              <a :href="e.url">{{ e.title }}</a>
            </p>
            <p class="muted">{{ e.periodLabel }} · {{ Format(messages["archive.articleCount"] ?? "", { count: e.articleCount }) }}</p>
            <p v-if="e.summary">{{ e.summary }}</p>
            <ul class="badges">
              <li v-for="c in e.categories" :key="c">
                <a class="badge" :href="`${categoryBase}${c}/`">{{ categoryLabels[c] ?? c }}</a>
              </li>
              <li v-for="t in e.tags" :key="t">
                <span class="badge">{{ t }}</span>
              </li>
            </ul>
          </li>
        </ul>
      </section>
    </section>
  </div>
</template>

<style scoped>
.card-title {
  margin: 0 0 0.3rem;
  font-weight: 700;
}
</style>
