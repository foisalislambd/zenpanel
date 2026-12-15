/** Open admin dialogs, bottom → top. Only the topmost reacts to Escape / Tab. */
export const adminDialogStack: symbol[] = [];

export function isAnyAdminDialogOpen() {
  return adminDialogStack.length > 0;
}
