import { WifiHighIcon } from "@phosphor-icons/react";
import { Page, Navbar, ListItem, List, Link, BlockHeader } from "konsta/react";
import {
  ScanNetworkHeader,
  WifiNetworkListItem,
  WifiNetworkSheetInput,
} from "./components";
import { useWifi } from "@/contexts";
import { ConnectState, type WifiNetwork } from "@/types";
import { route } from "preact-router";
import { PATHS } from "@/routes";

export const WifiConnectPage = () => {
  const {
    activeNetwork,
    connectingNetwork,
    connectState,
    scanState,
    availableNetworks,
    availableSavedNetworks,
    sheetInputIsOpened,
    handleScan,
    handleSelectNetworkToConnect,
    handleNewNetworkToConnect,
    handleNetworkConnect,
    handleCancel,
  } = useWifi();

  const handleNavigate = (network: WifiNetwork) =>
    route(
      PATHS.WIFI_INFO.replace(":id", encodeURIComponent(getNetworkId(network))),
    );

  return (
    <Page>
      <Navbar
        transparent={true}
        left={<Link>Left</Link>}
        right={<Link>Right</Link>}
      />

      <List strong inset>
        <div className="flex flex-col justify-start relative hairline-b p-4">
          <div className="flex flex-col w-fit gap-3">
            <div className="bg-primary rounded-2xl p-2 w-fit">
              <WifiHighIcon size={48} className="text-white" weight="bold" />
            </div>
            <h1 className="text-center ios:text-[22px] material:text-[22px] text-black dark:text-white font-extrabold">
              Wi-Fi
            </h1>
          </div>
          <p className="ios:text-[17px] material:text-[16px] text-black/50 dark:text-white/50 font-semibold">
            Connect to Wi-Fi, view available networks, and manage your
            connection settings.
          </p>
        </div>

        {activeNetwork && (
          <WifiNetworkListItem
            network={activeNetwork}
            state={connectState}
            onInfoClick={handleNavigate}
          />
        )}
      </List>

      {availableSavedNetworks.length > 0 && (
        <>
          <BlockHeader className="ml-3">
            <p>MY NETWORKS</p>
          </BlockHeader>

          <List strong inset dividers>
            {availableSavedNetworks.map((network, index) => (
              <WifiNetworkListItem
                key={network.ssid || index}
                network={network}
                state={ConnectState.WL_DISCONNECTED}
                onClick={handleSelectNetworkToConnect}
                onInfoClick={handleNavigate}
              />
            ))}
          </List>
        </>
      )}

      <ScanNetworkHeader
        title="NETWORKS"
        scanState={scanState}
        onRefresh={() => {
          handleScan();
        }}
      />

      <List strong inset dividers>
        {availableNetworks.map((network, index) => (
          <WifiNetworkListItem
            key={index}
            network={network}
            state={ConnectState.WL_DISCONNECTED}
            onClick={handleSelectNetworkToConnect}
            onInfoClick={handleNavigate}
          />
        ))}
        <ListItem
          title={"Other network"}
          chevron={false}
          onClick={handleNewNetworkToConnect}
          media={<div className="w-5 h-5"></div>}
        />
      </List>

      <WifiNetworkSheetInput
        network={connectingNetwork}
        onConnect={handleNetworkConnect}
        isOpened={sheetInputIsOpened}
        onCancel={handleCancel}
      />

      {/* <Block strong inset>
        <Segmented strong rounded raised>
          <SegmentedButton
            active={activeSegmented === 1}
            onClick={() => setActiveSegmented(1)}
          >
            Авто
          </SegmentedButton>
          <SegmentedButton
            active={activeSegmented === 2}
            onClick={() => setActiveSegmented(2)}
          >
            Вручную
          </SegmentedButton>
        </Segmented>

        <div className="text-center my-4">
          <h3 className="font-semibold text-base">
            {activeSegmented === 1
              ? "Wi-Fi Connected Automatic"
              : "Wi-Fi Connected Manual"}
          </h3>
        </div>

      
      </Block> */}

      {/* <BlockFooter>
        {activeSegmented === 1
          ? "Устройство автоматически подключается к сохраненой сети."
          : "Вам потребуется выбрать сеть из списка доступных вручную."}
      </BlockFooter> */}
    </Page>
  );
};
function getNetworkId(network: WifiNetwork): string {
  throw new Error("Function not implemented.");
}
