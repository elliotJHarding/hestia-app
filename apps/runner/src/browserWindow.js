/**
 * Makes the browser's window higher. The browser on the household's computer starts with a page of about 570 pixels high.
 * There the banner of some sites stands below the edge, and the agent's press on it waits a minute for nothing.
 */
const SIZE = { width: 1280, height: 980 };

export async function enlargeWindow(gate) {
  const { targetInfos } = await gate.send('Target.getTargets');
  const page = targetInfos.find(({ type }) => type === 'page');
  if (!page) return;
  const { windowId } = await gate.send('Browser.getWindowForTarget', { targetId: page.targetId });
  await gate.send('Browser.setWindowBounds', { windowId, bounds: SIZE });
}
