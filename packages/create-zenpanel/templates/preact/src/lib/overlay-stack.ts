/**
 * Tiny overlay stack so Escape / focus-trap only act on the topmost overlay
 * (dialog over drawer over chat over sidebar …), never on all of them.
 */
const stack: symbol[] = [];

export function pushOverlay(token: symbol) {
  if (!stack.includes(token)) stack.push(token);
}

export function popOverlay(token: symbol) {
  const index = stack.indexOf(token);
  if (index >= 0) stack.splice(index, 1);
}

export function isTopOverlay(token: symbol) {
  return stack[stack.length - 1] === token;
}
