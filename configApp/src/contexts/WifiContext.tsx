import { ConnectState, EncryptionType, ScanState, type WifiNetwork } from "@/types";
import { isEqualWifiNetwork, getEncryptionType, isValidPassword, getWifiNetworkId } from "@/utils";
import { createContext } from "preact";
import type { ReactNode } from "preact/compat";
import { useCallback, useContext, useMemo, useState } from "preact/hooks";

export const MOCK_WIFI_NETWORKS: WifiNetwork[] = [
  {
    ssid: "Home_Router_5G",
    password: "mySecretPassword123",
    rssi: -45, // Отличный сигнал
    encryptionType: 4, // например, WPA2_PSK (стандартное значение ESP8266/ESP32)
    channel: 6,
    bssid: "1A:2B:3C:4D:5E:6F",
    hidden: false,
  },
  {
    ssid: "Keenetic_Office",
    password: "",
    rssi: -62, // Средний сигнал
    encryptionType: 3, // WPA_PSK
    channel: 1,
    bssid: "A2:B4:C6:D8:E0:F2",
    hidden: false,
  },
  {
    ssid: "Free_Public_WiFi",
    password: "", // Открытая сеть без пароля
    rssi: -70,
    encryptionType: 7, // OPEN / None
    channel: 11,
    bssid: "BB:CC:DD:EE:FF:00", 
    hidden: false,
  },
  {
    ssid: "Neighbor_Network",
    password: "",
    rssi: -88, // Слабый сигнал
    encryptionType: 4,
    channel: 9,
    bssid: "99:88:77:66:55:44",
    hidden: false,
  },
  {
    ssid: "Hidden_SmartHome_AP",
    password: "garageSecretPass",
    rssi: -55,
    encryptionType: 4,
    channel: 6,
    bssid: "FE:DC:BA:98:76:54",
    hidden: true, // Скрытая сеть
  },
  // {
  //   ssid: "Manual_Added_Net",
  //   password: "somePassword",
  //   // rssi, channel, bssid, encryptionType будут undefined, так как сеть введена вручную до сканирования
  //   hidden: false,
  // },
];

export const MOCK_WIFI_NETWORKS_SAVE: WifiNetwork[] = [
  {
    ssid: "Home_Router_5G",
    password: "mySecretPassword123",
    rssi: -45, // Отличный сигнал
    encryptionType: 4, // например, WPA2_PSK (стандартное значение ESP8266/ESP32)
    channel: 6,
    bssid: "1A:2B:3C:4D:5E:6F",
    hidden: false,
  },
  {
    ssid: "Keenetic_Office",
    password: "dehdhedhehdhehd",
    rssi: -62, // Средний сигнал
    encryptionType: 3, // WPA_PSK
    channel: 1,
    bssid: "A2:B4:C6:D8:E0:F2",
    hidden: false,
  },
];


type WifiContextType = ReturnType<typeof useWifiSource>;
const WifiContext = createContext<WifiContextType | null>(null);

function useWifiSource() {
  const [availableNetworks, setAvailableNetworks] = useState<WifiNetwork[]>([]);
  const [availableSavedNetworks, setAvailableSavedNetworks] = useState<WifiNetwork[]>([]);

  const [scanState, setScanState] = useState<ScanState>(ScanState.FAILED); 

  const [activeNetwork, setActiveNetwork] = useState<WifiNetwork | null>(null);
  const [connectingNetwork, setConnectingNetwork] = useState<WifiNetwork | null>(null);

  const [connectState, setConnectState] = useState<ConnectState>(ConnectState.WL_DISCONNECTED);
  const [sheetInputIsOpened, setSheetInputIsOpened] = useState(false);

  const [savedNetworks, setSavedNetworks] = useState<WifiNetwork[]>(MOCK_WIFI_NETWORKS_SAVE);

  const allNetworks = useMemo(() => {
    return [...availableNetworks, ...availableSavedNetworks];
  }, [availableNetworks, availableSavedNetworks]);
    
  const getNetworkById = useCallback((id: string | undefined): WifiNetwork | undefined => {
      if (!id) return undefined;
      return allNetworks.find((network) => getWifiNetworkId(network) === decodeURIComponent(id));
    },
    [allNetworks]
  );


  const handleScan = () => {
    if (
      scanState === ScanState.RUNNING ||
      connectState === ConnectState.CONNECTING
    )
      return;

    setScanState(ScanState.RUNNING);
    setAvailableNetworks([]);
    
    setTimeout(() => {
      setScanState(ScanState.COMPLETED);

      const availableSaved = MOCK_WIFI_NETWORKS.flatMap((scanned) => {
        const saved = savedNetworks.find((savedNet) =>
          isEqualWifiNetwork(savedNet, scanned),
        );

        if (saved) {
          return [{ ...scanned, password: saved.password }];
        }
        return [];
      });

      const availableUnknown = MOCK_WIFI_NETWORKS.flatMap((scanned) => {
        const isSaved = savedNetworks.some((savedNet) =>
          isEqualWifiNetwork(savedNet, scanned),
        );
        if (!isSaved) {
          return [scanned];
        }
        return [];
      });

      setAvailableSavedNetworks(availableSaved);
      setAvailableNetworks(availableUnknown);
    }, 5000);
  };  
  
 const handleNetworkConnect = (network: WifiNetwork) => {
   setSheetInputIsOpened(false);
   setConnectingNetwork(null);

   if (activeNetwork && !isEqualWifiNetwork(activeNetwork, network)) {
     // const isActiveSaved = savedNetworks.some((saved) =>
     //   isEqualWifiNetwork(saved, activeNetwork)
     // );

     // if (isActiveSaved) {
     //   setAvailableSavedNetworks((prev) => [...prev, activeNetwork]);
     // }
     setAvailableSavedNetworks((prev) => [...prev, activeNetwork]);
   }

   setAvailableNetworks((prev) =>
     prev.filter((item) => !isEqualWifiNetwork(item, network)),
   );
   setAvailableSavedNetworks((prev) =>
     prev.filter((item) => !isEqualWifiNetwork(item, network)),
   );

   setActiveNetwork(network);
   setConnectState(ConnectState.CONNECTING);

   setTimeout(() => {
     setConnectState(ConnectState.WL_CONNECTED);

     setSavedNetworks((prev) => {
       const isAlreadySaved = prev.some((saved) =>
         isEqualWifiNetwork(saved, network),
       );

       if (isAlreadySaved) {
         return prev.map((saved) =>
           isEqualWifiNetwork(saved, network)
             ? { ...saved, ...network }
             : saved,
         );
       }
       return [...prev, network];
     });
   }, 3000);
 };

  const handleCancel = () => {
    setConnectingNetwork(null);
    setSheetInputIsOpened(false);
  };

  const handleSelectNetworkToConnect = (network: WifiNetwork) => {
    if (
      scanState === ScanState.RUNNING ||
      connectState === ConnectState.CONNECTING
    )
      return;

    setConnectingNetwork(network);

    if (getEncryptionType(network.encryptionType) === EncryptionType.NONE) {
      handleNetworkConnect(network);
      return;
    }

    if (isValidPassword(network.password)) {
      handleNetworkConnect(network);
      return;
    }

    setSheetInputIsOpened(true);
  };

 const handleNewNetworkToConnect = () => {
  console.log(scanState, connectState);
   if (
     scanState === ScanState.RUNNING ||
     connectState === ConnectState.CONNECTING
   )
     return;
   
   setConnectingNetwork(null);
   setSheetInputIsOpened(true);
 };

  return {
    availableNetworks,
    availableSavedNetworks,
    scanState,
    activeNetwork,      
    connectingNetwork,
    connectState,
    sheetInputIsOpened,
    handleSelectNetworkToConnect,
    handleNewNetworkToConnect,
    handleNetworkConnect,
    handleCancel,
    handleScan,
    getNetworkById
  };
}

export const WifiProvider = ({ children }: { children: ReactNode }) => {
  const value = useWifiSource();
  return <WifiContext.Provider value={value}>{children}</WifiContext.Provider>;
};

export const useWifi = () => {
  const context = useContext(WifiContext);
  if (!context) {
    throw new Error("useWifi must be used within a WifiProvider");
  }
  return context;
};