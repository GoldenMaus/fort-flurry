// Who has to update when a room refuses a player for a different version (SPEC 11.2).
//
// This lives in its own file on purpose. GitHub Pages lets browsers keep each file for 10 minutes, so
// right after a release a page can load the new main.js next to an old copy.js. A module that imports
// a name its neighbor doesn't export yet stops the whole game from starting, so names that a release
// adds go in files that release adds, where no old copy can exist.
import { ERR, PROTOCOL_VERSION } from '../../shared/schema.js';

// RELOAD is the website joiner who is behind; reloading fetches the new build. App players can only
// update through the App Store, and a joiner who is ahead can't fix anything themselves.
export const VERSION_ERR = Object.freeze({
  RELOAD: ERR.BAD_VERSION, UPDATE_APP: 'updateApp', HOST_APP: 'hostApp', HOST_PAGE: 'hostPage',
});

// err carries the host's version (0 from a host too old to say, so always the older side) and
// whether the host plays in the app.
export function versionErrorKey(err, inApp) {
  if ((err?.hostVersion ?? 0) > PROTOCOL_VERSION) return inApp ? VERSION_ERR.UPDATE_APP : VERSION_ERR.RELOAD;
  return err?.hostApp ? VERSION_ERR.HOST_APP : VERSION_ERR.HOST_PAGE;
}
