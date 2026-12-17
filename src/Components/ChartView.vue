<!--
  ChartView: client-side Vega-Lite chart island. Embeds a spec built in code (never from data-supplied Vega), themes it from CSS variables,
  offers hover/tap tooltips and an enlarge toggle, and degrades to the alt text while the chart is unavailable.
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { BuildVegaConfig, type ChartTheme, type VegaLiteSpec } from "../Lib/Chart.ts";

/** Props of the chart island. */
const props = defineProps<{
  /** Vega-Lite spec produced by BuildVegaLiteSpec. */
  spec: VegaLiteSpec;
  /** Text alternative describing the chart. */
  altText: string;
  /** Localized UI messages. */
  messages: Record<string, string>;
}>();

const host = ref<HTMLDivElement | null>(null);
const expanded = ref(false);
const state = ref<"ssr" | "loading" | "ready" | "failed">("ssr");
let finalize: (() => void) | null = null;
let renderToken = 0;
let observer: MutationObserver | null = null;
let media: MediaQueryList | null = null;

/** Reads the current theme colors from CSS custom properties. */
function readTheme(): ChartTheme {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string): string => style.getPropertyValue(name).trim();
  return {
    text: get("--text"),
    mutedText: get("--muted"),
    grid: get("--border"),
    background: get("--bg"),
    series: [1, 2, 3, 4, 5, 6].map((n) => get(`--chart-${n}`)),
  };
}

/** Embeds (or re-embeds) the chart. */
async function render(): Promise<void> {
  const target = host.value;
  if (!target) return;
  const token = ++renderToken;
  state.value = "loading";
  try {
    const { default: embed } = await import("vega-embed");
    if (token !== renderToken) return;
    finalize?.();
    finalize = null;
    const dark = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().startsWith("#1");
    const result = await embed(target, { ...props.spec, height: expanded.value ? 520 : 260 } as never, {
      mode: "vega-lite",
      renderer: "svg",
      actions: false,
      config: BuildVegaConfig(readTheme()) as never,
      tooltip: { theme: dark ? "dark" : "light" },
    });
    if (token !== renderToken) {
      result.finalize();
      return;
    }
    finalize = () => result.finalize();
    // The host carries the text alternative; the drawn SVG is decorative for assistive technology.
    target.setAttribute("role", "img");
    target.setAttribute("aria-label", props.altText);
    target.removeAttribute("aria-roledescription");
    target.querySelectorAll("svg").forEach((svg) => svg.setAttribute("aria-hidden", "true"));
    state.value = "ready";
  } catch {
    if (token === renderToken) state.value = "failed";
  }
}

onMounted(() => {
  void render();
  observer = new MutationObserver(() => void render());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", render);
});

onBeforeUnmount(() => {
  renderToken++;
  observer?.disconnect();
  media?.removeEventListener("change", render);
  finalize?.();
});

watch(expanded, () => void render());
</script>

<template>
  <div class="chart-view" :class="{ 'chart-view--expanded': expanded }" :data-state="state">
    <div v-if="state !== 'ssr'" class="chart-toolbar">
      <button type="button" :aria-pressed="expanded" @click="expanded = !expanded">
        {{ expanded ? messages["chart.collapse"] : messages["chart.expand"] }}
      </button>
      <span class="muted chart-hint">{{ messages["chart.hoverNote"] }}</span>
    </div>
    <div ref="host" class="chart-host" role="img" :aria-label="altText"></div>
    <p v-if="state === 'ssr'" class="muted chart-note">{{ messages["chart.noScript"] }}</p>
    <p v-else-if="state === 'loading'" class="muted chart-note" role="status">{{ messages["chart.loading"] }}</p>
    <p v-else-if="state === 'failed'" class="muted chart-note" role="status">{{ messages["chart.failed"] }}</p>
  </div>
</template>

<style scoped>
.chart-view {
  min-width: 0;
}
.chart-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: center;
  margin-bottom: 0.4rem;
}
.chart-hint {
  font-size: 0.85rem;
}
.chart-host {
  width: 100%;
  min-height: 260px;
  overflow: hidden;
}
.chart-view--expanded .chart-host {
  min-height: 520px;
}
.chart-note {
  margin: 0.3rem 0;
}
</style>
