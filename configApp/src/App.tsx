import { App as KonstaApp } from "konsta/react";
import Router, { Route } from "preact-router";
import { PATHS } from "@/routes";

import { WifiConnectPage, WifiInfoPage } from "@/pages";
import { WifiProvider } from "@/contexts";

export const App = () => {
  return (
    <WifiProvider>
      <KonstaApp theme="ios" dark={true} safeAreas={true}>
        <Router>
          <Route path={PATHS.HOME} component={WifiConnectPage} />
          <Route path={PATHS.WIFI_CONNECT} component={WifiConnectPage} />
          <Route path={PATHS.WIFI_INFO} component={WifiInfoPage} />
        </Router>
      </KonstaApp>
    </WifiProvider>
  );
};
