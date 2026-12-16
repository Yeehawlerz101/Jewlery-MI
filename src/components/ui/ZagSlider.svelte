<script lang="ts">
  import * as slider from '@zag-js/slider';
  import { normalizeProps, useMachine } from '@zag-js/svelte';
  import { formatPrice } from '@/lib/pricing';

  interface Props {
    min: number;
    max: number;
    value: [number, number];
    step?: number;
    label?: string;
    formatValue?: (val: number) => string;
    onValueCommit: (value: [number, number]) => void;
  }

  let {
    min,
    max,
    value,
    step = 25,
    label = 'Price Range',
    formatValue = formatPrice,
    onValueCommit,
  }: Props = $props();

  const uid = $props.id();
  let commitTimer: ReturnType<typeof setTimeout> | null = null;

  const service = useMachine(slider.machine, () => ({
    id: uid,
    min,
    max,
    step,
    value,
    minStepsBetweenThumbs: 1,
    onValueChange(details) {
      if (details.value.length >= 2) {
        if (commitTimer) clearTimeout(commitTimer);
        const next: [number, number] = [details.value[0], details.value[1]];
        commitTimer = setTimeout(() => onValueCommit(next), 140);
      }
    },
    onValueChangeEnd(details) {
      if (commitTimer) clearTimeout(commitTimer);
      if (details.value.length >= 2) {
        onValueCommit([details.value[0], details.value[1]]);
      }
    },
  }));

  const api = $derived(slider.connect(service, normalizeProps));
</script>

<div {...api.getRootProps()} class="space-y-3">
  <div class="flex items-center justify-between text-xs">
    <span {...api.getLabelProps()} class="font-medium text-zinc-700">{label}</span>
    <span {...api.getValueTextProps()} class="font-mono text-zinc-900">
      {formatValue(api.value[0] ?? min)} – {formatValue(api.value[1] ?? max)}
    </span>
  </div>

  <div {...api.getControlProps()} class="relative flex h-6 touch-none select-none items-center">
    <div {...api.getTrackProps()} class="relative h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
      <div {...api.getRangeProps()} class="absolute h-full bg-zinc-950"></div>
    </div>
    {#each api.value as _, index (index)}
      <div
        {...api.getThumbProps({ index })}
        class="top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-zinc-950 bg-white shadow-sm ring-offset-white transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-zinc-950 focus:ring-offset-1"
      >
        <input {...api.getHiddenInputProps({ index })} />
      </div>
    {/each}
  </div>
</div>
