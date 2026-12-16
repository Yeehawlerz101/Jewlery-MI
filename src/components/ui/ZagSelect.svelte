<script lang="ts">
  import * as select from '@zag-js/select';
  import { normalizeProps, useMachine } from '@zag-js/svelte';

  export interface SelectOptionItem {
    value: string;
    label: string;
    badge?: string;
    disabled?: boolean;
  }

  interface Props {
    label?: string;
    placeholder?: string;
    options: SelectOptionItem[];
    value: string;
    onValueChange: (value: string) => void;
    compact?: boolean;
  }

  let {
    label,
    placeholder = 'Select an option',
    options,
    value,
    onValueChange,
    compact = false,
  }: Props = $props();

  const uid = $props.id();

  const collection = $derived(
    select.collection({
      items: options,
      itemToString: (item) => item.label,
      itemToValue: (item) => item.value,
      isItemDisabled: (item) => Boolean(item.disabled),
    })
  );

  const service = useMachine(select.machine, () => ({
    id: uid,
    collection,
    value: value ? [value] : [],
    positioning: { sameWidth: true },
    onValueChange(details) {
      const next = details.value[0];
      if (next !== undefined) {
        onValueChange(next);
      }
    },
  }));

  const api = $derived(select.connect(service, normalizeProps));
  const selectedItem = $derived(options.find((o) => o.value === (api.value[0] ?? value)));
</script>

<div {...api.getRootProps()} class="relative w-full">
  {#if label}
    <label {...api.getLabelProps()} class="mb-1.5 block text-xs font-medium text-zinc-700">
      {label}
    </label>
  {/if}

  <div {...api.getControlProps()}>
    <button
      {...api.getTriggerProps()}
      type="button"
      class={`flex w-full items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white text-left text-zinc-950 shadow-[0_1px_2px_rgba(9,9,11,0.04)] transition-colors hover:border-zinc-300 hover:bg-zinc-50 ${
        compact ? 'h-9 px-3 text-xs font-medium' : 'h-10 px-3.5 text-sm font-medium'
      }`}
    >
      <span {...api.getValueTextProps()} class="truncate">
        {selectedItem?.label ?? placeholder}
      </span>
      <span {...api.getIndicatorProps()} class="shrink-0 text-zinc-400">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </button>
  </div>

  <div {...api.getPositionerProps()} class="z-40">
    {#if api.open}
      <ul
        {...api.getContentProps()}
        class="max-h-72 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-[0_10px_30px_-5px_rgba(9,9,11,0.12)] outline-none"
      >
        {#each options as item (item.value)}
          <li
            {...api.getItemProps({ item })}
            class="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-800 transition-colors data-[highlighted]:bg-zinc-100 data-[state=checked]:bg-zinc-950 data-[state=checked]:text-white data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40"
          >
            <span {...api.getItemTextProps({ item })} class="truncate">{item.label}</span>
            {#if item.badge}
              <span class="font-mono text-[11px] opacity-70">{item.badge}</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <select {...api.getHiddenSelectProps()} class="sr-only" tabindex="-1">
    {#each options as item (item.value)}
      <option value={item.value}>{item.label}</option>
    {/each}
  </select>
</div>
