import { useState } from 'react';

/**
 * Text that follows `source`, with a local override for the moment between an
 * edit and the server's copy arriving.
 *
 * A new `source` replaces the local value. A comment row needs this: it can
 * first mount with the SDK's optimistic copy (the text as typed), then receive
 * the server's copy under the same commentId, which may differ when a pre-hook
 * rewrites it. Keyed by commentId, the row is not remounted, so a plain
 * `useState(source)` would keep showing the typed text.
 *
 * The reset happens during render, not in an effect: React re-renders this
 * component before committing, so the stale text never reaches the screen and
 * no extra commit is made. It runs only when `source` actually changes.
 */
export function useSyncedText(source: string | undefined) {
  const [text, setText] = useState(source);
  const [prevSource, setPrevSource] = useState(source);

  if (source !== prevSource) {
    setPrevSource(source);
    setText(source);
  }

  return [text, setText] as const;
}
