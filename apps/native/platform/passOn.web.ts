export const PASS_ON_LABEL = 'Copy the message';

/** Fails when the browser does not allow it. The message is also on screen, to copy by hand. */
export async function passOn(message: string): Promise<void> {
  await navigator.clipboard.writeText(message);
}
