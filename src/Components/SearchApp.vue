<!--
  SearchApp: full-text search island backed by the static Pagefind index (no all-articles JSON is shipped; only matching index chunks are fetched).
-->
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Format } from "../I18n/Index.ts";

/** Subset of the Pagefind JS API used here. */
interface PagefindApi {
  options(options: Record<string, unknown>): Promise<void>;
  search(query: string, options?: Record<string, unknown>): Promise<{ results: { data(): Promise<PagefindData> }[] }>;
}

/** Subset of a Pagefind result fragment. */
interface PagefindData {
  url: string;
  excerpt: string;
  meta: { title?: string };
  filters?: Record<string, string[]>;
}

const props = defineProps<{
  /** Localized UI messages. */
  messages: Record<string, string>;
  /** Site base path with trailing slash, e.g. /TechScope/. */
  base: string;
}>();

const PAGE_SIZE = 10;
const query = ref("");
const type = ref("");
const status = ref<"idle" | "loading" | "done" | "unavailable">("idle");
const results = ref<PagefindData[]>([]);
const pending = ref<{ data(): Promise<PagefindData> }[]>([]);
const total = ref(0);
let pagefind: PagefindApi | null = null;

/** Loads the Pagefind module once. */
async function loadPagefind(): Promise<PagefindApi> {
  if (pagefind) return pagefind;
  const module = (await import(/* @vite-ignore */ `${props.base}pagefind/pagefind.js`)) as PagefindApi;
  await module.options({ baseUrl: props.base });
  pagefind = module;
  return module;
}

/** Fetches the next page of result fragments. */
async function showMore(): Promise<void> {
  const next = pending.value.splice(0, PAGE_SIZE);
  results.value.push(...(await Promise.all(next.map((r) => r.data()))));
}

/** Runs a search for the current query and type filter. */
async function runSearch(): Promise<void> {
  const q = query.value.trim();
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (type.value) params.set("type", type.value);
  history.replaceState(null, "", `${location.pathname}${params.toString() ? `?${params}` : ""}`);
  results.value = [];
  pending.value = [];
  total.value = 0;
  if (q === "") {
    status.value = "idle";
    return;
  }
  status.value = "loading";
  try {
    const api = await loadPagefind();
    const found = await api.search(q, type.value ? { filters: { type: type.value } } : {});
    total.value = found.results.length;
    pending.value = [...found.results];
    await showMore();
    status.value = "done";
  } catch {
    status.value = "unavailable";
  }
}

onMounted(() => {
  const params = new URLSearchParams(location.search);
  query.value = params.get("q") ?? "";
  type.value = params.get("type") ?? "";
  if (query.value) void runSearch();
});
</script>

<template>
  <div data-testid="search-app">
    <form class="search-form" role="search" @submit.prevent="runSearch">
      <div style="flex: 1 1 14rem">
        <label for="search-input">{{ messages["search.label"] }}</label>
        <input id="search-input" v-model="query" type="search" name="q" autocomplete="off" :placeholder="messages['search.placeholder']" style="width: 100%" />
      </div>
      <div>
        <label for="search-type">{{ messages["search.filterType"] }}</label>
        <select id="search-type" v-model="type" @change="runSearch">
          <option value="">{{ messages["archive.all"] }}</option>
          <option value="article">{{ messages["search.typeArticle"] }}</option>
          <option value="issue">{{ messages["search.typeIssue"] }}</option>
        </select>
      </div>
      <button type="submit" class="button--primary">{{ messages["search.submit"] }}</button>
    </form>

    <div role="status" aria-live="polite" data-testid="search-status">
      <p v-if="status === 'loading'">{{ messages["search.loading"] }}</p>
      <p v-else-if="status === 'unavailable'">{{ messages["search.unavailable"] }}</p>
      <p v-else-if="status === 'done' && total === 0">{{ Format(messages["search.noResults"] ?? "", { query }) }}</p>
      <p v-else-if="status === 'done'">{{ Format(messages["search.results"] ?? "", { count: total }) }}</p>
    </div>

    <ol v-if="results.length > 0" class="result-list" data-testid="search-results">
      <li v-for="r in results" :key="r.url">
        <h2 class="result-title">
          <a :href="r.url">{{ r.meta.title ?? r.url }}</a>
        </h2>
        <!-- Pagefind escapes the indexed text and only adds <mark> highlights. -->
        <p v-html="r.excerpt"></p>
      </li>
    </ol>
    <p v-if="pending.length > 0">
      <button type="button" @click="showMore">{{ messages["search.moreResults"] }}</button>
    </p>
  </div>
</template>

<style scoped>
.result-title {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 1.1rem;
}
</style>
