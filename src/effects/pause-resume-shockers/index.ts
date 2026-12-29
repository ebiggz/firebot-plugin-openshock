import firebot from "@crowbartools/firebot-types";
import type {
  BackendCommunicator,
  EffectType,
} from "@crowbartools/firebot-types";
import optionsTemplate from "./template.html";
import { openShockIntegration } from "../../openshock-integration";

type EffectModel = {
  shockerIds?: string[];
  action?: "pause" | "resume" | "toggle";
};

const effect: EffectType<EffectModel> = {
  definition: {
    id: "ebiggz-openshock:pause-resume-shockers",
    name: "Pause/Resume Shockers",
    description: "Pauses or resumes shockers via the OpenShock integration",
    icon: "fad fa-pause-circle",
    categories: ["integrations"],
  },
  optionsTemplate,
  optionsController: ($scope, backendCommunicator: BackendCommunicator) => {
    $scope.loading = false;
    $scope.shockers = [];

    $scope.actions = [
      {
        value: "pause",
        label: "Pause",
        iconClass: "fa-pause-circle",
      },
      {
        value: "resume",
        label: "Resume",
        iconClass: "fa-play-circle",
      },
      {
        value: "toggle",
        label: "Toggle",
        iconClass: "fa-exchange",
      }
    ];
    $scope.actions.push();

    if ($scope.effect.shockerIds == null) {
      $scope.effect.shockerIds = [];
    }

    $scope.loadShockers = () => {
      $scope.loading = true;
      backendCommunicator
        .fireEventAsync("ebiggz:openshock:get-all-shockers")
        .then((shockers) => {
          $scope.shockers = shockers;
        })
        .finally(() => {
          $scope.$applyAsync(() => {
            $scope.loading = false;
          });
        });
    };

    $scope.loadShockers();
  },
  optionsValidator: (effect) => {
    const errors: string[] = [];
    if (!effect.shockerIds?.length) {
      errors.push("Please select at least one shocker.");
    }
    if (!effect.action) {
      errors.push("Please select an action.");
    }
    return errors;
  },
  onTriggerEvent: async (event) => {
    const { shockerIds, action } = event.effect;

    if (!shockerIds?.length) {
      firebot.logger.error("[Control Shocker] No shocker IDs provided.");
      return false;
    }

    const allShockers = await openShockIntegration.openShockApi.getAllShockers();

    const shockersToUpdate = allShockers.filter((shocker) =>
      shockerIds.includes(shocker.id),
    );

    if (!shockersToUpdate.length) {
      firebot.logger.error("[Control Shocker] No matching shockers found for the provided IDs.");
      return false;
    }

    const pausePromises = shockersToUpdate.map(s => {
      const shouldPause = action === "pause" || (action === "toggle" && !s.isPaused);
      return openShockIntegration.openShockApi.pauseShocker(s.id, shouldPause);
    });

    const results = await Promise.all(pausePromises);

    return results.every(r => r);
  },
};

export default effect;
