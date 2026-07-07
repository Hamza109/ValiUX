export const STATUS_ACTIVE_TITLE = 'Connected to Figma';
export const STATUS_ACTIVE_SUBTITLE_PREFIX = 'Last verified:';
export const STATUS_DISCONNECTED_TITLE = 'Figma not connected';
export const STATUS_DISCONNECTED_BODY =
  'Connect your Figma personal access token in Settings before submitting designs for validation.';
export const STATUS_DISCONNECTED_CTA = 'Connect in Settings';
export const DISCONNECT_SUCCESS_MESSAGE =
  'Your Figma connection has been removed. Reconnect in Settings when you are ready to validate designs.';
export const STATUS_EXPIRED_TITLE = 'Figma connection expired';
export const STATUS_EXPIRED_BODY =
  'Your Figma personal access token is no longer active. Update your token in Settings to reconnect.';
export const STATUS_REVOKED_TITLE = 'Figma connection revoked';
export const STATUS_REVOKED_BODY =
  'Your Figma credentials were revoked. Connect a new personal access token in Settings to continue.';
export const STATUS_LOADING = 'Checking Figma connection…';
export const STATUS_ERROR =
  'Unable to load Figma connection status. Check your network and try again.';
export const STATUS_ERROR_RETRY = 'Try again';
export const VALIDATIONS_DISCONNECTED_HEADING = 'Figma connection required';
export const VALIDATIONS_DISCONNECTED_BODY =
  'You need an active Figma connection before you can submit designs for validation. Connect your personal access token in Settings.';
export const VALIDATIONS_CONNECTED_TITLE = 'Figma connected';
export const VALIDATIONS_CONNECTED_SUBTITLE_PREFIX = 'Last verified:';
export const CARD_EYEBROW = 'Figma integration';
export const PANEL_EYEBROW = 'Connection status';

export function formatFigmaVerifiedAt(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString();
}

export function formatActiveSubtitle(iso: string | null | undefined): string {
  const formatted = formatFigmaVerifiedAt(iso);
  return formatted ? `${STATUS_ACTIVE_SUBTITLE_PREFIX} ${formatted}` : STATUS_ACTIVE_TITLE;
}

export function formatValidationsConnectedSubtitle(iso: string | null | undefined): string {
  const formatted = formatFigmaVerifiedAt(iso);
  return formatted
    ? `${VALIDATIONS_CONNECTED_SUBTITLE_PREFIX} ${formatted}`
    : VALIDATIONS_CONNECTED_TITLE;
}

export function getDisconnectedStatusCopy(status: 'active' | 'revoked' | 'expired' | null | undefined): {
  title: string;
  body: string;
} {
  if (status === 'expired') {
    return { title: STATUS_EXPIRED_TITLE, body: STATUS_EXPIRED_BODY };
  }
  if (status === 'revoked') {
    return { title: STATUS_REVOKED_TITLE, body: STATUS_REVOKED_BODY };
  }
  return { title: STATUS_DISCONNECTED_TITLE, body: STATUS_DISCONNECTED_BODY };
}
