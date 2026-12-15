<script lang="ts">
  import { tick } from "svelte";
  import AdminChatMarkdown from "@/components/admin/chat/AdminChatMarkdown.svelte";
  import {
    CHAT_PANEL_WIDTH,
    useAdminChatPanel,
    type AdminChatMessage,
    type AdminChatQuickAction,
  } from "@/context/admin-chat-panel-context.svelte";
  import { adminConfig } from "@/config/admin.config";
  import { previewSendAdminChatMessage } from "@/lib/admin-api";
  import { cn } from "@/lib/cn";
  import { activateDialog } from "@/lib/dialog";
  import {
    ArrowRight,
    Bot,
    Loader2,
    PanelRightClose,
    Trash2,
    X,
  } from "lucide-svelte";

  type Props = { overlay?: boolean };
  let { overlay = false }: Props = $props();

  const chat = useAdminChatPanel();
  let prompt = $state("");
  let error = $state<string | null>(null);
  let endRef = $state<HTMLDivElement | null>(null);
  let textareaRef = $state<HTMLTextAreaElement | null>(null);
  let panelRef = $state<HTMLElement | null>(null);

  $effect(() => {
    chat.messages;
    chat.isGenerating;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "end" });
  });

  $effect(() => {
    prompt;
    const el = textareaRef;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  });

  $effect(() => {
    if (!chat.isOpen || overlay) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        chat.closePanel();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  // Overlay mode is a true modal: focus trap, topmost-only Escape, focus restore.
  $effect(() => {
    if (!chat.isOpen || !overlay || !panelRef) return;
    let cancelled = false;
    let release: (() => void) | null = null;
    const el = panelRef;
    void tick().then(() => {
      if (cancelled || !el.isConnected) return;
      release = activateDialog(el, () => chat.closePanel(), textareaRef);
    });
    return () => {
      cancelled = true;
      release?.();
    };
  });

  function buildPagePayload() {
    const ctx = chat.pageContext;
    if (!ctx) return undefined;

    return {
      pageId: ctx.pageId,
      title: ctx.title,
      description: ctx.description,
      data: ctx.getSnapshot?.(),
    };
  }

  async function runChat(text: string) {
    const history = [
      ...chat.messages.map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: text },
    ];
    const res = await previewSendAdminChatMessage({
      messages: history,
      pageContext: buildPagePayload(),
    });
    chat.addMessage({ role: "assistant", content: res.reply });
  }

  async function handleSend() {
    const text = prompt.trim();
    if (!text || chat.isGenerating) return;

    error = null;
    prompt = "";
    chat.addMessage({ role: "user", content: text });
    chat.setIsGenerating(true);

    try {
      await runChat(text);
    } catch (err) {
      error = err instanceof Error ? err.message : "Something went wrong";
    } finally {
      chat.setIsGenerating(false);
    }
  }

  async function handleQuickAction(actionPrompt: string) {
    if (chat.isGenerating) return;
    error = null;
    chat.addMessage({ role: "user", content: actionPrompt });
    chat.setIsGenerating(true);

    try {
      await runChat(actionPrompt);
    } catch (err) {
      error = err instanceof Error ? err.message : "Something went wrong";
    } finally {
      chat.setIsGenerating(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      void handleSend();
    }
  }

  const defaultQuickActions = $derived<AdminChatQuickAction[]>(
    chat.pageContext?.pageId === "dashboard"
      ? [
          {
            id: "growth",
            label: "Analyze growth",
            prompt: "Analyze our user growth metrics and summarize key trends",
          },
          {
            id: "revenue",
            label: "Revenue summary",
            prompt: "Summarize revenue and order performance for this week",
          },
          {
            id: "help",
            label: "What can you do?",
            prompt: "What can you help me with on the dashboard?",
          },
        ]
      : [
          {
            id: "help",
            label: "What can you do?",
            prompt: "What can you help me with on this page?",
          },
          {
            id: "workflow",
            label: "Suggest workflow",
            prompt: "Suggest a workflow for managing this section efficiently",
          },
        ],
  );

  const quickActions = $derived(
    chat.pageContext?.quickActions?.length
      ? chat.pageContext.quickActions
      : defaultQuickActions,
  );
</script>

{#snippet messageBubble(message: AdminChatMessage)}
  {@const isUser = message.role === "user"}
  <div class={cn("admin-chat-bubble flex w-full min-w-0", isUser ? "justify-end" : "justify-start")}>
    <div
      class={cn(
        "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm",
        isUser
          ? "bg-brand-500 text-white"
          : "border border-gray-200/80 bg-white text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100",
      )}
    >
      {#if !isUser}
        <div class="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-brand-600 dark:text-brand-400">
          <span class="flex h-5 w-5 items-center justify-center rounded-md bg-brand-500/10">
            <Bot class="h-3 w-3" aria-hidden={true} />
          </span>
          {adminConfig.brand.name} AI
        </div>
      {/if}
      {#if isUser}
        <p class="leading-relaxed whitespace-pre-wrap">{message.content}</p>
      {:else}
        <AdminChatMarkdown content={message.content} />
      {/if}
    </div>
  </div>
{/snippet}

{#if chat.isOpen}
  {#if overlay}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-40 bg-black/40"
      onclick={() => chat.closePanel()}
      aria-hidden="true"
    ></div>
  {/if}

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <aside
    bind:this={panelRef}
    tabindex={overlay ? -1 : undefined}
    class={cn(
      "admin-chat-panel admin-content-editor-panel flex flex-col",
      overlay ? "fixed top-0 right-0 z-50 h-dvh shadow-2xl" : "h-full shrink-0",
    )}
    style:width={!overlay ? `${CHAT_PANEL_WIDTH}px` : "min(100vw, 400px)"}
    role={overlay ? "dialog" : undefined}
    aria-modal={overlay ? true : undefined}
    aria-label="AI assistant panel"
  >
    <div class="admin-content-editor-panel-header shrink-0">
      <div class="flex min-w-0 items-center gap-2.5">
        <div class="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400">
          <Bot class="h-4 w-4" aria-hidden={true} />
        </div>
        <div class="min-w-0">
          <p class="admin-content-editor-panel-title truncate">AI Assistant</p>
          {#if chat.pageContext}
            <p class="truncate text-[11px] text-gray-500 dark:text-gray-400">
              {chat.pageContext.title}
            </p>
          {/if}
        </div>
      </div>
      <div class="flex items-center gap-1">
        {#if chat.messages.length > 0}
          <button
            type="button"
            onclick={() => chat.clearMessages()}
            class="admin-content-editor-panel-close"
            title="Clear chat"
            aria-label="Clear chat"
          >
            <Trash2 class="h-4 w-4" />
          </button>
        {/if}
        <button
          type="button"
          onclick={() => chat.closePanel()}
          class="admin-content-editor-panel-close"
          title="Close panel"
          aria-label="Close panel"
        >
          {#if chat.isDesktop}
            <PanelRightClose class="h-4 w-4" />
          {:else}
            <X class="h-4 w-4" />
          {/if}
        </button>
      </div>
    </div>

    <div class="admin-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4">
      {#if chat.messages.length > 0 || chat.isGenerating}
        <div class="space-y-4">
          {#each chat.messages as msg (msg.id)}
            {@render messageBubble(msg)}
          {/each}
          {#if chat.isGenerating}
            <div class="flex items-center gap-2 px-1 py-2" aria-live="polite" aria-label="Assistant is typing">
              <Bot class="h-4 w-4 text-brand-500" aria-hidden={true} />
              <div class="flex gap-1">
                {#each [0, 1, 2] as i (i)}
                  <span
                    class="admin-chat-typing-dot h-1.5 w-1.5 rounded-full bg-gray-400"
                    style:animation-delay="{i * 0.2}s"
                  ></span>
                {/each}
              </div>
            </div>
          {/if}
          <div bind:this={endRef} class="h-1"></div>
        </div>
      {:else}
        <div class="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <Bot class="mb-3 h-10 w-10 text-gray-300 dark:text-gray-600" aria-hidden={true} />
          <h3 class="text-sm font-medium text-gray-900 dark:text-white">How can I help?</h3>
          <p class="mt-1 max-w-[260px] text-xs leading-relaxed text-gray-500 dark:text-gray-400">
            {chat.pageContext?.description ??
              "Ask anything about this admin page - get suggestions, analyze data, or plan your workflow."}
          </p>
          <div class="mt-4 flex flex-wrap justify-center gap-2">
            {#each quickActions as action (action.id)}
              <button
                type="button"
                disabled={chat.isGenerating}
                onclick={() => void handleQuickAction(action.prompt)}
                class="admin-chip"
              >
                {action.label}
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    {#if chat.messages.length > 0 && quickActions.length > 0}
      <div class="shrink-0 border-t border-gray-100 px-3 py-2 dark:border-gray-800">
        <div class="flex gap-1.5 overflow-x-auto pb-1">
          {#each quickActions as action (action.id)}
            <button
              type="button"
              disabled={chat.isGenerating}
              onclick={() => void handleQuickAction(action.prompt)}
              class="admin-chip admin-chip-pill"
            >
              {action.label}
            </button>
          {/each}
        </div>
      </div>
    {/if}

    {#if error}
      <div class="mx-3 mb-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
        {error}
      </div>
    {/if}

    <div class="shrink-0 border-t border-gray-200 p-3 dark:border-gray-800">
      <div class="rounded-xl border border-gray-200 bg-gray-50 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-900">
        <textarea
          bind:this={textareaRef}
          bind:value={prompt}
          onkeydown={handleKeyDown}
          rows={1}
          disabled={chat.isGenerating}
          placeholder="Ask anything or describe what you need…"
          class="w-full resize-none bg-transparent px-3.5 py-3 text-base text-gray-900 placeholder:text-gray-500 focus:outline-none disabled:opacity-60 sm:text-sm dark:text-white"
          aria-label="Chat message"
        ></textarea>
        <div class="flex items-center justify-end px-2 pb-2">
          <button
            type="button"
            disabled={!prompt.trim() || chat.isGenerating}
            onclick={() => void handleSend()}
            class={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
              prompt.trim() && !chat.isGenerating
                ? "bg-brand-500 text-white hover:bg-brand-600"
                : "bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
            )}
          >
            {#if chat.isGenerating}
              <Loader2 class="h-3.5 w-3.5 animate-spin" aria-hidden={true} />
            {:else}
              Send
              <ArrowRight class="h-3.5 w-3.5" aria-hidden={true} />
            {/if}
          </button>
        </div>
      </div>
    </div>
  </aside>
{/if}
