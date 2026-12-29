import { FrontendListener } from "@crowbartools/firebot-types";
import { openShockIntegration } from "./openshock-integration";

const getAllShockers: FrontendListener = {
  eventName: "ebiggz:openshock:get-all-shockers",
  handler: async () => {
    return openShockIntegration.openShockApi.getAllShockers();
  },
  useAsync: true
};

export const frontendListeners = [getAllShockers];