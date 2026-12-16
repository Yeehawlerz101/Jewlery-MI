<script lang="ts">
  import * as radioGroup from '@zag-js/radio-group';
  import { normalizeProps, useMachine } from '@zag-js/svelte';

  export interface RadioOption {
    value: string;
    label: string;
    swatchHex?: string;
    badge?: string;
    disabled?: boolean;
  }

  interface Props {
    label: string;
    selectedLabel?: string;
    options: RadioOption[];
    value: string;
    onValueChange: (value: string) => void;
    variant?: 'swatch' | 'pill';
  }

  let {
    label,
    selectedLabel,
    options,
    value,
    onValueChange,
    variant = 'pill',
  }: Props = $props();

  const uid = $props.id();

  const service = useMachine(radioGroup.machine, () => ({
    id: uid,
    value,
    onValueChange(details) {
      if (details.value) {
        onValueChange(details.value);
      }
    },
  }));

  const api = $derived(radioGroup.connect(service, normalizeProps));
</script>

<div {...api.getRootProps()} class="space-y-2.5">
  <div class="flex items-center justify-between text-xs">
    <span {...api.getLabelProps()} class="font-medium text-zinc-700">{label}</span>
    {#if selectedLabel}
      <span class="font-mono text-[11px] font-medium text-zinc-950">{selectedLabel}</span>
    {/if}
  </div>

  <div class="flex flex-wrap gap-2">
    {#each options as option (option.value)}
      {@const state = api.getItemState({ value: option.value, disabled: option.disabled })}
      <label
        {...api.getItemProps({ value: option.value, disabled: option.disabled })}
        class={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-all select-none ${
          state.checked
            ? 'border-zinc-950 bg-zinc-950 text-white shadow-sm'
            : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50'
        } ${option.disabled ? 'cursor-not-allowed opacity-40' : ''}`}
      >
        <input {...api.getItemHiddenInputProps({ value: option.value, disabled: option.disabled })} />
        {#if variant === 'swatch' && option.swatchHex}
          <span
            {...api.getItemControlProps({ value: option.value })}
            class="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
            style={`background-color: ${option.swatchHex};`}
          ></span>
        {/if}
        <span {...api.getItemTextProps({ value: option.value })}>{option.label}</span>
        {#if option.badge}
          <span class={`font-mono text-[10px] ${state.checked ? 'text-zinc-300' : 'text-zinc-400'}`}>
            {option.badge}
          </span>
        {/if}
      </label>
    {/each}
  </div>
</div>
