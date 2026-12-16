<script lang="ts">
  import * as accordion from '@zag-js/accordion';
  import { normalizeProps, useMachine } from '@zag-js/svelte';
  import type { Snippet } from 'svelte';

  export interface AccordionSection {
    value: string;
    title: string;
    meta?: string;
    content?: string;
    snippet?: Snippet;
  }

  interface Props {
    items: AccordionSection[];
    defaultValue?: string[];
    multiple?: boolean;
  }

  let {
    items,
    defaultValue = [],
    multiple = true,
  }: Props = $props();

  const uid = $props.id();

  const service = useMachine(accordion.machine, () => ({
    id: uid,
    multiple,
    collapsible: true,
    defaultValue,
  }));

  const api = $derived(accordion.connect(service, normalizeProps));
</script>

<div {...api.getRootProps()} class="divide-y divide-zinc-200 border-y border-zinc-200">
  {#each items as item (item.value)}
    {@const itemState = api.getItemState({ value: item.value })}
    <div {...api.getItemProps({ value: item.value })}>
      <h3>
        <button
          {...api.getItemTriggerProps({ value: item.value })}
          type="button"
          class="flex w-full items-center justify-between gap-3 py-3.5 text-left text-xs font-semibold tracking-tight text-zinc-950 transition-colors hover:text-zinc-600"
        >
          <span class="flex items-center gap-2">
            <span>{item.title}</span>
            {#if item.meta}
              <span class="font-mono text-[11px] font-normal text-zinc-500">{item.meta}</span>
            {/if}
          </span>
          <span
            {...api.getItemIndicatorProps({ value: item.value })}
            class={`shrink-0 text-zinc-400 transition-transform duration-200 ${
              itemState.expanded ? 'rotate-180 text-zinc-900' : ''
            }`}
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </h3>
      {#if itemState.expanded}
        <div {...api.getItemContentProps({ value: item.value })} class="pb-4 text-xs leading-relaxed text-zinc-600">
          {#if item.snippet}
            {@render item.snippet()}
          {:else if item.content}
            <p>{item.content}</p>
          {/if}
        </div>
      {/if}
    </div>
  {/each}
</div>
