import { WebView } from 'react-native-webview';
import { hestia } from '../../theme/hestia';

export type FormField = { name: string; label: string; type: string; autocomplete: string };

export const LOGIN_FIELDS: FormField[] = [
  { name: 'username', label: 'Email or username', type: 'text', autocomplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', autocomplete: 'current-password' },
];

const FIELD_HEIGHT = 92;
const BUTTON_HEIGHT = 56;

/**
 * A form that belongs to the site's address, so that a password manager can see which site it is for.
 * The page is this app's own text. It loads nothing from the site, and it cannot reach the network.
 */
export function SiteForm({ origin, fields, submitLabel = 'Enter', onSubmit }: {
  origin: string; fields: FormField[]; submitLabel?: string; onSubmit: (values: Record<string, string>) => void;
}) {
  return (
    <WebView
      containerStyle={{ flex: 0, height: BUTTON_HEIGHT + fields.length * FIELD_HEIGHT }}
      style={{ backgroundColor: 'transparent' }}
      source={{ html: formPage(fields, submitLabel), baseUrl: origin }}
      onShouldStartLoadWithRequest={({ url }) => url === 'about:blank' || new URL(url).origin === origin}
      onMessage={({ nativeEvent }) => onSubmit(JSON.parse(nativeEvent.data))}
      // Not incognito: that empties the cookies of every web view, also of the site's real page.
      cacheEnabled={false}
    />
  );
}

/** The labels come from a web page, so they must not become part of this page's own code. */
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const inputFor = ({ name, label, type, autocomplete }: FormField) =>
  `<label>${escapeHtml(label)}<input name="${name}" type="${escapeHtml(type)}" autocomplete="${escapeHtml(autocomplete)}" autocapitalize="none" required></label>`;

const formPage = (fields: FormField[], submitLabel: string) => `<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'">
<style>
  body { margin: 2px; font: 16px system-ui; color: ${hestia.colors.ink}; background: transparent }
  label { display: block; margin-bottom: 14px; font-size: 14px; color: ${hestia.colors.muted} }
  input { box-sizing: border-box; width: 100%; margin-top: 6px; padding: 12px; font-size: 16px; border: 1px solid ${hestia.colors.field}; border-radius: 10px; background: #fff }
  button { width: 100%; padding: 13px; border: 0; border-radius: 10px; background: ${hestia.colors.ember}; color: #fff; font-size: 16px; font-weight: 700 }
</style>
<form>
  ${fields.map(inputFor).join('')}
  <button>${escapeHtml(submitLabel)}</button>
</form>
<script>
  document.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    window.ReactNativeWebView.postMessage(JSON.stringify(Object.fromEntries(new FormData(event.target))));
    event.target.reset();
  });
</script>`;
