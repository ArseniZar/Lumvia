import {
  ConnectState,
  EncryptionType,
  SignalLevel,
  type WifiNetwork,
} from "@/types";
import { getEncryptionType, getSignalLevel, getWifiStateFlags } from "@/utils";
import {
  CheckIcon,
  InfoIcon,
  LockSimpleIcon,
  WifiHighIcon,
  WifiLowIcon,
  WifiMediumIcon,
  WifiNoneIcon,
} from "@phosphor-icons/react";
import { Link, ListItem, Preloader } from "konsta/react";

export interface WifiNetworkListItemProps {
  key?: any;
  network: WifiNetwork;
  state: ConnectState;
  onClick?: (network: WifiNetwork) => void;
  onInfoClick?: (network: WifiNetwork) => void;
}

const renderSignalLevelIcon = (rssi?: number) => {
  const level = getSignalLevel(rssi);
  const iconProps = {
    size: 16,
    weight: "fill" as const,
    className: "text-black dark:text-white",
  };

  switch (level) {
    case null:
      return;
    case SignalLevel.VeryStrong:
    case SignalLevel.Strong:
      return <WifiHighIcon {...iconProps} />;
    case SignalLevel.Medium:
      return <WifiMediumIcon {...iconProps} />;
    case SignalLevel.Weak:
      return <WifiLowIcon {...iconProps} />;
    case SignalLevel.VeryWeak:
    default:
      return <WifiNoneIcon {...iconProps} />;
  }
};

const renderEncryptionIcon = (encryptionType?: number) => {
  const type = getEncryptionType(encryptionType);
  const iconProps = {
    size: 16,
    weight: "fill" as const,
    className: "text-black dark:text-white",
  };
  switch (type) {
    case EncryptionType.WEP:
    case EncryptionType.WPA:
    case EncryptionType.WPA2:
    case EncryptionType.WPA3:
      return <LockSimpleIcon {...iconProps} />;
    case EncryptionType.NONE:
    default:
      return null;
  }
};

export const WifiNetworkListItem = ({
  key,
  network,
  state,
  onClick,
  onInfoClick,
}: WifiNetworkListItemProps) => {
  const { isConnecting, isConnected } = getWifiStateFlags(state);

  return (
    <ListItem
      link
      dividers
      key={key}
      title={network.ssid}
      onClick={onClick && (() => onClick(network))}
      after={
        <div className="flex flex-row gap-2 mr-2">
          {renderEncryptionIcon(network.encryptionType)}
          {renderSignalLevelIcon(network.rssi)}
        </div>
      }
      chevronIcon={
        <Link onClick={onInfoClick && (() => onInfoClick(network))}>
          <InfoIcon size={20} className="text-primary" weight="bold" />
        </Link>
      }
      media={
        <div className="relative w-5 h-5">
          {isConnecting && (
            <Preloader className={`w-5 h-5 text-black/70 dark:text-white/30`} />
          )}
          {isConnected && (
            <CheckIcon size={20} weight="bold" className={`text-primary`} />
          )}
        </div>
      }
    />
  );
};
