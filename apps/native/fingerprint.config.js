// The fingerprint decides which APKs take an over-the-air update (see app.config.js). Only a change to the native code
// may change it. A version number and the "extra" settings do not touch the native code.
/** @type {import('expo/fingerprint').Config} */
module.exports = {
  sourceSkips: ['ExpoConfigVersions', 'ExpoConfigExtraSection'],
};
