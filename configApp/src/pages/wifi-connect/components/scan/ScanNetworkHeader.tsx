import { type ScanState } from "@/types";
import { getScanStateFlags } from "@/utils";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { BlockHeader, Preloader } from "konsta/react";

export interface ScanNetworkHeaderProps {
  scanState: ScanState;
  title?: string;
  onRefresh: () => void;
}

export const ScanNetworkHeader = ({
  scanState,
  title,
  onRefresh,
}: ScanNetworkHeaderProps) => {
  const { isRunning, isFinished } = getScanStateFlags(scanState);
  return (
    <BlockHeader className="ml-3 flex items-center justify-start gap-2">
      <p>{title}</p>

      {isRunning && (
        <Preloader
          className={`w-5 h-5 text-black/70 dark:text-white/30 transition-opacity`}
        />
      )}
      {isFinished && (
        <button type="button" onClick={onRefresh} disabled={isRunning}>
          <ArrowClockwiseIcon
            size={20}
            className="text-primary"
          />
        </button>
      )}
    </BlockHeader>
  );
};
