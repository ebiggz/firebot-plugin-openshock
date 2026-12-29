import firebot from "@crowbartools/firebot-types";
import type {
  BackendCommunicator,
  EffectType,
} from "@crowbartools/firebot-types";
import optionsTemplate from "./template.html";
import type {
  OpenShockControl,
  OpenShockControlType,
  OpenShockShocker,
} from "../../types/openshock-types";
import { openShockIntegration } from "../../openshock-integration";

type EffectModel = {
  shockerId?: string;
  action?: OpenShockControlType;
  intensity?: number | string;
  duration?: number | string;
};

const effect: EffectType<EffectModel> = {
  definition: {
    id: "ebiggz-openshock:control-shocker",
    name: "Control Shocker",
    description: "Controls a shocker via the OpenShock integration",
    icon: "fad fa-bolt",
    categories: ["integrations"],
  },
  optionsTemplate,
  optionsController: ($scope, backendCommunicator: BackendCommunicator) => {
    $scope.loading = false;
    $scope.selectedShocker = null;
    $scope.shockers = [];

    $scope.controlTypes = [
      { name: "Shock", value: "Shock", icon: "fa-bolt" },
      { name: "Vibrate", value: "Vibrate", icon: "fa-waveform-path" },
      { name: "Sound", value: "Sound", icon: "fa-volume" },
      { name: "Stop", value: "Stop", icon: "fa-stop" },
    ];

    $scope.controlTypesForSelectedShocker = [];

    $scope.setSelectedShocker = (shocker?: OpenShockShocker) => {
      $scope.selectedShocker = shocker;
      if (shocker) {
        $scope.controlTypesForSelectedShocker = $scope.controlTypes.filter(
          (type: any) => {
            if (type.value === "Shock" && !shocker.permissions.shock)
              return false;
            if (type.value === "Vibrate" && !shocker.permissions.vibrate)
              return false;
            if (type.value === "Sound" && !shocker.permissions.sound)
              return false;
            if (type.value === "Stop") return true;
            return true;
          },
        );
      } else {
        $scope.controlTypesForSelectedShocker = [];
      }
    };

    $scope.loadShockers = () => {
      $scope.loading = true;
      backendCommunicator
        .fireEventAsync("ebiggz:openshock:get-all-shockers")
        .then((shockers) => {
          $scope.shockers = shockers;
          $scope.setSelectedShocker(
            $scope.shockers.find(
              (shocker: OpenShockShocker) =>
                shocker.id === $scope.effect.shockerId,
            ),
          );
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
    if (!effect.shockerId) {
      errors.push("Please select a shocker.");
    }
    if (!effect.action) {
      errors.push("Please select an action.");
    }
    if (effect.action && effect.action !== "Stop") {
      if (
        effect.intensity == null ||
        (typeof effect.intensity === "string" && effect.intensity.trim() === "")
      ) {
        errors.push("Please enter an intensity.");
      }
      if (
        effect.duration == null ||
        (typeof effect.duration === "string" && effect.duration.trim() === "")
      ) {
        errors.push("Please enter a duration.");
      }
    }
    return errors;
  },
  onTriggerEvent: async (event) => {
    const { shockerId, action, intensity, duration } = event.effect;

    if (!shockerId) {
      firebot.logger.error("[Control Shocker] No shocker ID provided.");
      return false;
    }

    const shocker =
      await openShockIntegration.openShockApi.getShocker(shockerId);

    if (!shocker) {
      firebot.logger.error(
        "[Control Shocker] Shocker not found for ID: " + shockerId,
      );
      return false;
    }

    let control: Omit<OpenShockControl, "id">;
    if (action === "Shock" || action === "Vibrate" || action === "Sound") {
      control = {
        type: action,
        intensity: Math.round(parseAndClampNumber(intensity, 0, 100)),
        duration: Math.round(parseAndClampNumber(duration, 0.3, 65535) * 1000), // Convert to milliseconds
      };
    } else if (action === "Stop") {
      control = {
        type: action,
        duration: 1000,
        intensity: 0,
      };
    } else {
      firebot.logger.error("[Control Shocker] Unknown action: " + action);
      return false;
    }

    firebot.logger.info(
      "[Control Shocker] Sending control command to shocker ID: " + shockerId,
      control,
    );

    return openShockIntegration.openShockApi.controlShockers([
      {
        id: shockerId,
        ...control,
        exclusive: true,
      },
    ]);
  },
};

function parseAndClampNumber(
  value: string | number | undefined,
  min: number,
  max: number,
): number {
  let number = typeof value === "string" ? parseFloat(value) : value;
  if (number == null || isNaN(number)) number = min;
  number = Math.min(Math.max(number, min), max);
  return number;
}

export default effect;
