<script lang="ts">
  interface Props {
    shape: string;
    class?: string;
  }

  let { shape, class: className = 'h-6 w-6' }: Props = $props();
  const key = $derived(shape.toLowerCase());
</script>

<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
  {#if key === 'round'}
    <circle cx="16" cy="16" r="11" />
    <polygon points="16,9 21,12 22.5,16 21,20 16,23 11,20 9.5,16 11,12" />
    <path d="M16 5v4M16 23v4M5 16h4.5M22.5 16H27M8.2 8.2l2.8 3.8M23.8 8.2L21 12M8.2 23.8l2.8-3.8M23.8 23.8L21 20" />
  {:else if key === 'oval'}
    <ellipse cx="16" cy="16" rx="8.5" ry="12" />
    <ellipse cx="16" cy="16" rx="4.5" ry="7" />
    <path d="M16 4v5M16 23v5M7.5 16h4M20.5 16h4M10 7.5l2.8 3.2M22 7.5l-2.8 3.2M10 24.5l2.8-3.2M22 24.5l-2.8-3.2" />
  {:else if key === 'emerald'}
    <polygon points="10,4.5 22,4.5 25.5,8 25.5,24 22,27.5 10,27.5 6.5,24 6.5,8" />
    <rect x="10.5" y="9" width="11" height="14" rx="0.5" />
    <path d="M10 4.5l1.5 4.5M22 4.5L20.5 9M25.5 8L21.5 9.5M25.5 24l-4-1.5M22 27.5L20.5 23M10 27.5l1.5-4.5M6.5 24l4-1.5M6.5 8l4 1.5" />
  {:else if key.includes('baguette')}
    <rect x="9.5" y="4.5" width="13" height="23" rx="0.5" />
    <rect x="13" y="8.5" width="6" height="15" />
    <path d="M9.5 4.5 13 8.5M22.5 4.5 19 8.5M9.5 27.5 13 23.5M22.5 27.5 19 23.5" />
  {:else if key === 'pear'}
    <path d="M16 4C16 4 24.5 14 24.5 19.5a8.5 8.5 0 0 1-17 0C7.5 14 16 4 16 4Z" />
    <path d="M16 9.5c0 0 4.5 6 4.5 9.8a4.5 4.5 0 0 1-9 0c0-3.8 4.5-9.8 4.5-9.8Z" />
    <path d="M16 4v5.5M16 23.8v4.2M7.8 20.5h3.8M20.4 20.5h3.8" />
  {:else if key === 'trillion'}
    <path d="M16 5.5 27 24.5H5L16 5.5Z" />
    <polygon points="16,11.5 21.5,21 10.5,21" />
    <path d="M16 5.5v6M27 24.5l-5.5-3.5M5 24.5l5.5-3.5" />
  {:else if key === 'marquise'}
    <path d="M16 3.5C21.5 8.5 24 12.5 24 16s-2.5 7.5-8 12.5C10.5 23.5 8 19.5 8 16s2.5-7.5 8-12.5Z" />
    <path d="M16 8.5c3 3 4.2 5.2 4.2 7.5s-1.2 4.5-4.2 7.5c-3-3-4.2-5.2-4.2-7.5s1.2-4.5 4.2-7.5Z" />
    <path d="M16 3.5v5M16 23.5v5M8 16h3.8M20.2 16H24" />
  {:else if key === 'cushion'}
    <rect x="6" y="6" width="20" height="20" rx="6" />
    <rect x="10.5" y="10.5" width="11" height="11" rx="2.5" />
    <path d="M8 8l3 3M24 8l-3 3M8 24l3-3M24 24l-3-3M16 6v4.5M16 21.5V26M6 16h4.5M21.5 16H26" />
  {:else if key === 'square'}
    <rect x="6" y="6" width="20" height="20" rx="1" />
    <polygon points="16,10 22,16 16,22 10,16" />
    <path d="M6 6l6.5 6.5M26 6l-6.5 6.5M6 26l6.5-6.5M26 26l-6.5-6.5" />
  {:else if key === 'asscher'}
    <polygon points="10.5,5 21.5,5 27,10.5 27,21.5 21.5,27 10.5,27 5,21.5 5,10.5" />
    <polygon points="12.5,9.5 19.5,9.5 22.5,12.5 22.5,19.5 19.5,22.5 12.5,22.5 9.5,19.5 9.5,12.5" />
    <path d="M10.5 5l2 4.5M21.5 5l-2 4.5M27 10.5l-4.5 2M27 21.5l-4.5-2M21.5 27l-2-4.5M10.5 27l2-4.5M5 21.5l4.5-2M5 10.5l4.5 2" />
  {:else if key === 'pearl'}
    <circle cx="16" cy="16" r="10.5" />
    <path d="M11.5 12.5a6 6 0 0 1 5-2.5" />
    <circle cx="11.5" cy="15" r="0.8" fill="currentColor" stroke="none" />
  {:else}
    <polygon points="16,5 26,12 22,25 10,25 6,12" />
    <polygon points="16,10 21,14 19,21 13,21 11,14" />
  {/if}
</svg>
