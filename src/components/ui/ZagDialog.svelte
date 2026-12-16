<script lang="ts">
  import * as dialog from '@zag-js/dialog';
  import { normalizeProps, portal, useMachine } from '@zag-js/svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    variant?: 'modal' | 'drawer';
    side?: 'right' | 'left';
    maxWidthClass?: string;
    hideHeader?: boolean;
    children: Snippet;
  }

  let {
    open,
    onOpenChange,
    title,
    description,
    variant = 'modal',
    side = 'right',
    maxWidthClass = variant === 'drawer' ? 'max-w-md' : 'max-w-2xl',
    hideHeader = false,
    children,
  }: Props = $props();

  const uid = $props.id();

  const service = useMachine(dialog.machine, () => ({
    id: uid,
    open,
    onOpenChange(details) {
      onOpenChange(details.open);
    },
  }));

  const api = $derived(dialog.connect(service, normalizeProps));
</script>

{#if api.open}
  <div use:portal>
    <div
      {...api.getBackdropProps()}
      class="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-[2px] transition-opacity"
    ></div>

    <div
      {...api.getPositionerProps()}
      class={variant === 'drawer'
        ? `fixed inset-0 z-50 flex ${side === 'left' ? 'justify-start' : 'justify-end'}`
        : 'fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6'}
    >
      <div
        {...api.getContentProps()}
        class={variant === 'drawer'
          ? `relative flex h-full w-full ${maxWidthClass} flex-col border-zinc-200 bg-white shadow-2xl outline-none ${side === 'left' ? 'border-r' : 'border-l'}`
          : `relative flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl outline-none`}
      >
        {#if !hideHeader}
          <div class="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4">
            <div class="min-w-0">
              <h2 {...api.getTitleProps()} class="text-sm font-semibold tracking-tight text-zinc-950">
                {title}
              </h2>
              {#if description}
                <p {...api.getDescriptionProps()} class="mt-0.5 text-xs text-zinc-500">
                  {description}
                </p>
              {/if}
            </div>
            <button
              {...api.getCloseTriggerProps()}
              aria-label="Close"
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
            >
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        {:else}
          <h2 {...api.getTitleProps()} class="sr-only">{title}</h2>
          {#if description}
            <p {...api.getDescriptionProps()} class="sr-only">{description}</p>
          {/if}
        {/if}

        <div class="flex-1 overflow-y-auto">
          {@render children()}
        </div>
      </div>
    </div>
  </div>
{/if}
