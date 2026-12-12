import { createContext, useContext } from "react";

/** True inside the screen drawn under the one being swiped away (SwipeBack): a picture only, no
 *  side effects (no polling or sending). Its own module: SwipeBack imports the screens. */
export const UnderContext = createContext(false);
export const useIsUnder = () => useContext(UnderContext);
