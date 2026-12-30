/**
 * What the browser did, in short words for the member. The words come from the browser, not from the agent, so they
 * are true. They name a field, and never what went into it.
 */
const LONGEST_NAME = 60;

const quoted = (name) => {
  const line = name.trim().replaceAll(/\s+/g, ' ').replace(/[\s:*]+$/, '');
  return `“${line.length > LONGEST_NAME ? `${line.slice(0, LONGEST_NAME - 1)}…` : line}”`;
};

export const opened = ({ title, url }) => {
  const site = new URL(url).host.replace(/^www\./, '');
  return title && !title.includes(site) ? `Opened ${quoted(title)} on ${site}` : `Opened ${site}`;
};
export const pressed = (label) => `Pressed ${quoted(label)}`;
export const leftForMember = (label) => (label ? `Left ${quoted(label)} for you to press` : 'Left the payment form for you');
export const filledIn = (label) => (label ? `Filled in ${quoted(label)}` : 'Filled in a field');
export const ASKED_MEMBER = 'Asked you to use the site’s page';
export const ASKED_FOR_LOGIN = 'Asked you to sign in';
export const ENTERED_LOGIN = 'Entered your login';
export const ASKED_FOR_CODE = 'Asked you for the code';
export const ENTERED_CODE = 'Entered the code';
export const askedToPress = (label) => `Asked you about ${quoted(label)}`;
export const answered = (label) => `Pressed ${quoted(label)} after your OK`;
export const FINISHED_ON_PHONE = 'You finished it on your phone';
export const COULD_NOT_MOVE = 'This site didn’t open on your phone';
export const signedInAt = (site) => `Used your saved sign-in for ${site}`;

/** Sends the steps in their order, and each repeated one once. A lost step must not stop the job. */
export function createStepLog(send) {
  let last = null;
  let queue = Promise.resolve();
  return (text) => {
    if (text === last) return;
    last = text;
    queue = queue.then(() => send(text)).catch(() => {});
  };
}
