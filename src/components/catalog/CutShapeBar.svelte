<script lang="ts">
  import StoneShapeIcon from './StoneShapeIcon.svelte';

  export interface ShapeFacetOption {
    value: string;
    count: number;
  }

  interface Props {
    shapes: ShapeFacetOption[];
    selected: string[];
    onToggle: (shape: string) => void;
    onClear?: () => void;
    compact?: boolean;
  }

  let {
    shapes,
    selected,
    onToggle,
    onClear,
    compact = false,
  }: Props = $props();

  function shortLabel(name: string): string {
    if (name === 'Straight Baguette') return 'Baguette';
    return name;
  }
</script>

<div class="space-y-2">
  <div class="flex items-center justify-between gap-2">
    <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
      Select Stone Cut / Shape
    </span>
    {#if selected.length > 0 && onClear}
      <button
        type="button"
        onclick={onClear}
        class="text-[11px] font-medium text-zinc-500 hover:text-zinc-950 hover:underline"
      >
        Clear cut ({selected.length})
      </button>
    {/if}
  </div>

  <div class={compact ? 'flex gap-2 overflow-x-auto pb-1' : 'grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11'}>
    {#each shapes as opt (opt.value)}
      {@const active = selected.includes(opt.value)}
      {@const empty = opt.count === 0 && !active}
      <button
        type="button"
        onclick={() => onToggle(opt.value)}
        aria-pressed={active}
        class={`group flex shrink-0 flex-col items-center justify-center gap-1 rounded-lg border transition-all ${
          compact ? 'min-w-[74px] px-2.5 py-2' : 'px-2 py-3'
        } ${
          active
            ? 'border-zinc-950 bg-zinc-950 text-white shadow-sm'
            : empty
              ? 'border-zinc-200 bg-zinc-50/50 text-zinc-400 opacity-50 hover:opacity-80'
              : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50'
        }`}
      >
        <StoneShapeIcon
          shape={opt.value}
          class={compact ? 'h-5 w-5 transition-transform group-hover:scale-105' : 'h-6 w-6 transition-transform group-hover:scale-105'}
        />
        <span class="text-[11px] font-medium leading-tight">{shortLabel(opt.value)}</span>
        <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
          {opt.count}
        </span>
      </button>
    {/each}
  </div>
</div>
