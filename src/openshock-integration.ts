import firebot, {
  Awaitable,
  IntegrationController,
  IntegrationData,
  IntegrationDefinition,
  IntegrationEvents,
} from "@crowbartools/firebot-types";
import { TypedEmitter } from "tiny-typed-emitter";
import { shell } from "electron";
import { OpenShockAPI } from "./openshock-api";
import {
  AUTH_CALLBACK_ROUTE,
  REQUIRED_OPENSHOCK_PERMISSIONS,
} from "./constants";

export type OpenShockIntegrationSettings = {
  selfHostedApi: {
    serverAddress?: string;
  };
};

export const OPENSHOCK_INTEGRATION_ID = "ebiggz:openshock";

export const OPENSHOCK_INTEGRATION_DEFINITION: IntegrationDefinition<OpenShockIntegrationSettings> =
  {
    id: OPENSHOCK_INTEGRATION_ID,
    name: "OpenShock",
    description: "Enables you to trigger shockers via the OpenShock API",
    linkType: "other",
    configurable: true,
    connectionToggle: false,
    settingCategories: {
      selfHostedApi: {
        title: "Self-Hosted API",
        settings: {
          serverAddress: {
            type: "string",
            title: "Server Address",
            description:
              "If you run your own OpenShock server, enter its address here (e.g., http://localhost:5001). Leave empty to use the default OpenShock server.",
            tip: "You will need to re-link whenever changing the server address.",
          },
        },
      },
    },
  };

class IntegrationEventEmitter extends TypedEmitter<IntegrationEvents> {}

class OpenShockIntegration
  extends IntegrationEventEmitter
  implements IntegrationController<OpenShockIntegrationSettings>
{
  connected = true;

  readonly openShockApi = new OpenShockAPI();

  private linkPromise?: Promise<void>;
  private linkResolve?: (token?: string) => void;

  init(
    _linked: boolean,
    integrationData: IntegrationData<OpenShockIntegrationSettings>,
  ): void {
    this.initOpenShockApi(integrationData);
  }

  onUserSettingsUpdate(
    integrationData: IntegrationData<OpenShockIntegrationSettings>,
  ): Awaitable<void> {
    this.initOpenShockApi(integrationData);
  }

  private initOpenShockApi(
    integrationData: IntegrationData<OpenShockIntegrationSettings>,
  ) {
    const baseUrl = integrationData?.settings?.selfHostedApi?.serverAddress;
    const token = integrationData?.settings?.token;
    this.openShockApi.setBaseUrl(baseUrl);
    if (token) {
      this.openShockApi.setToken(token);
    } else {
      this.openShockApi.clearToken();
    }
  }

  link(): Promise<void> {
    this.linkPromise ??= new Promise(async (resolve, reject) => {
      const openShockFrontendUrl = await this.openShockApi.getFrontendUrl();

      if (!openShockFrontendUrl) {
        reject(
          new Error(
            "Failed to connect to the OpenShock API. Is the server address correct?",
          ),
        );
        return;
      }

      const callbackUrl = encodeURIComponent(
        `http://localhost:7472/plugins/${AUTH_CALLBACK_ROUTE.PREFIX}${AUTH_CALLBACK_ROUTE.PATH}?${AUTH_CALLBACK_ROUTE.TOKEN_PARAM}=%`,
      );

      shell.openExternal(
        `${openShockFrontendUrl}/t/?name=Firebot&redirect_uri=${callbackUrl}&permissions=${REQUIRED_OPENSHOCK_PERMISSIONS.join(",")}`,
      );

      this.linkResolve = (token?: string) => {
        this.linkResolve = undefined;
        this.linkPromise = undefined;
        if (!token) {
          reject(new Error("Failed to get OpenShock API token"));
          return;
        }
        this.emit("settings-update", OPENSHOCK_INTEGRATION_ID, {
          token,
        });

        this.openShockApi.setToken(token);
        resolve();
      };
    });
    return this.linkPromise;
  }

  async unlink(): Promise<void> {
    firebot.logger.info("Unlinking OpenShock integration");

    await this.openShockApi.revokeToken();

    this.linkResolve?.();
  }

  setToken(token?: string) {
    this.linkResolve?.(token);
  }
}

export let openShockIntegration = new OpenShockIntegration();
