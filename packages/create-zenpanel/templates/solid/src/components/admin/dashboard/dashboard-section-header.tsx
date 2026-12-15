import { A } from "@solidjs/router";
import { Show, type JSX } from "solid-js";

type Props = {
  title: string;
  href?: string;
  linkLabel?: string;
  trailing?: JSX.Element;
};

export function DashboardSectionHeader(props: Props) {
  const linkLabel = () => props.linkLabel ?? "View all";

  return (
    <div class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-gray-200 px-4 py-2 sm:px-5 dark:border-gray-800">
      <h2 class="text-[13px] font-semibold text-gray-900 dark:text-white">{props.title}</h2>
      {props.trailing}
      <Show when={props.href && !props.trailing}>
        <A
          href={props.href!}
          class="inline-flex min-h-10 items-center text-xs font-medium text-gray-500 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          {linkLabel()}
        </A>
      </Show>
    </div>
  );
}
