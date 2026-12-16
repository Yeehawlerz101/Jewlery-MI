<script lang="ts">
  import * as tabs from '@zag-js/tabs';
  import { normalizeProps, useMachine } from '@zag-js/svelte';
  import type { Snippet } from 'svelte';

  export interface TabItem {
    value: string;
    label: string;
    content?: Snippet;
  }

  interface Props {
    items: TabItem[];
    defaultValue?: string;
  }

  let { items, defaultValue }: Props = $props();
  const uid = $props.id();

  const service = useMachine(tabs.machine, () => ({
    id: uid,
    defaultValue: defaultValue ?? items[0]?.value,
  }));

  const api = $derived(tabs.connect(service, normalizeProps));
</script>

<div {...api.getRootProps()} class="w-full">
  <div {...api.getListProps()} class="flex gap-6 border-b border-zinc-200">
    {#each items as item (item.value)}
      <button
        {...api.getTriggerProps({ value: item.value })}
        type="button"
        class={`relative pb-3 text-xs font-semibold tracking-tight transition-colors ${
          api.value === item.value
            ? 'text-zinc-950 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-zinc-950'
            : 'text-zinc-500 hover:text-zinc-800'
        }`}
      >
        {item.label}
      </button>
    {/each}
  </div>

  {#each items as item (item.value)}
    {#if api.value === item.value}
      <div {...api.getContentProps({ value: item.value })} class="pt-4">
        {#if item.content}
          {@render item.content()}
        {/if}
      </div>
    {/if}
  {/each}
</div>
