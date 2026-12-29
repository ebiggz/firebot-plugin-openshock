import { StringDecoder } from "node:string_decoder";
import {
  DEFAULT_OPENSHOCK_API_URL,
  OPENSHOCK_API_TOKEN_HEADER,
  REQUIRED_OPENSHOCK_PERMISSIONS,
  USER_AGENT,
} from "./constants";
import type {
  OpenShockApiMeta,
  OpenShockControl,
  OpenShockHub,
  OpenShockShocker,
  OpenShockTokenInfo,
} from "./types/openshock-types";
import firebot from "@crowbartools/firebot-types";

type OpenShockApiResponse<T> = {
  message: string;
  data: T;
};

export class OpenShockAPI {
  private baseUrl = DEFAULT_OPENSHOCK_API_URL;

  private token?: string = undefined;

  async setBaseUrl(customBaseUrl?: string) {
    this.baseUrl = customBaseUrl?.trim() || DEFAULT_OPENSHOCK_API_URL;
  }

  async setToken(token: string) {
    this.token = token;
  }

  async clearToken() {
    this.token = undefined;
  }

  async validateToken(
    token: string,
  ): Promise<{ valid: true } | { valid: false; reason: string }> {
    if (token.trim() === "") {
      return { valid: false, reason: "Token is empty" };
    }

    const tokenInfo = await this.getTokenInfo(token);

    if (!tokenInfo || !tokenInfo.id) {
      return { valid: false, reason: "Invalid token" };
    }

    if (tokenInfo.validUntil && new Date(tokenInfo.validUntil) < new Date()) {
      return { valid: false, reason: "Token has expired" };
    }

    if (
      REQUIRED_OPENSHOCK_PERMISSIONS.some(
        (permission) => !tokenInfo.permissions?.includes(permission),
      )
    ) {
      return { valid: false, reason: "Token lacks required permissions" };
    }
    return { valid: true };
  }

  async getFrontendUrl(): Promise<string | null> {
    try {
      const metaResponse = await this.callApi<
        OpenShockApiResponse<OpenShockApiMeta>
      >("/1", {
        method: "GET",
      });
      return metaResponse.data?.frontendUrl ?? null;
    } catch (error) {
      firebot.logger.error(`Failed to get OpenShock API meta: ${error}`);
      return null;
    }
  }

  async revokeToken(): Promise<boolean> {
    firebot.logger.info("Revoking OpenShock API token...");
    try {
      const tokenInfo = await this.getTokenInfo();
      if (!tokenInfo) {
        firebot.logger.error(
          `Failed to revoke OpenShock API token: Token info not available`,
        );
        this.clearToken();
        return false;
      }
      await this.callApi<void>(
        `/1/tokens/${tokenInfo.id}`,
        {
          method: "DELETE",
        },
        false,
      );
      firebot.logger.info(
        `Successfully revoked OpenShock API token (${tokenInfo.id})`,
      );
      this.clearToken();
      return true;
    } catch (error) {
      firebot.logger.error(`Failed to revoke OpenShock API token: ${error}`);
      this.clearToken();
      return false;
    }
  }

  async getAllShockers(): Promise<OpenShockShocker[]> {
    const hubsResponse = await this.callApi<
      OpenShockApiResponse<OpenShockHub[]>
    >("/1/shockers/own", {
      method: "GET",
    });
    return hubsResponse.data.flatMap((hub) => hub.shockers);
  }

  async getShocker(shockerId: string): Promise<OpenShockShocker | null> {
    try {
      const shockerResponse = await this.callApi<
        OpenShockApiResponse<OpenShockShocker>
      >(`/1/shockers/${shockerId}`, {
        method: "GET",
      });
      return shockerResponse.data;
    } catch (error) {
      firebot.logger.error(`Failed to get shocker ${shockerId}: ${error}`);
      return null;
    }
  }

  async controlShockers(controls: OpenShockControl[]): Promise<boolean> {
    try {
      await this.callApi<void>(
        "/2/shockers/control",
        {
          method: "POST",
          body: JSON.stringify({ shocks: controls, customName: null }),
        },
        false,
      );
      return true;
    } catch (error) {
      firebot.logger.error(`Failed to control shockers: ${error}`);
      return false;
    }
  }

  async pauseShocker(shockerId: string, pause: boolean): Promise<boolean> {
    try {
      await this.callApi<void>(
        `/1/shockers/${shockerId}/pause`,
        {
          method: "POST",
          body: JSON.stringify({ pause }),
        },
        false,
      );
      return true;
    } catch (error) {
      firebot.logger.error(
        `Failed to set pause state (${pause}) on shocker ${shockerId}: ${error}`,
      );
      return false;
    }
  }

  private async getTokenInfo(
    token?: string,
  ): Promise<OpenShockTokenInfo | null> {
    try {
      const tokenInfoResponse = await this.callApi<OpenShockTokenInfo>(
        "/2/tokens/self",
        {
          method: "GET",
          token,
        },
      );
      return tokenInfoResponse;
    } catch (error) {
      firebot.logger.error(`Failed to get token info: ${error}`);
      return null;
    }
  }

  private async callApi<T>(
    endpoint: string,
    options?: RequestInit & { token?: string },
    returnResponseBody = true,
  ): Promise<T> {
    const defaultHeaders: Record<string, string> = {
      "User-Agent": USER_AGENT,
      "Content-Type": "application/json",
    };

    const token = options?.token ?? this.token;
    if (token) {
      defaultHeaders[OPENSHOCK_API_TOKEN_HEADER] = token;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...(options?.headers || {}),
      },
    });

    if (!response.ok) {
      throw new Error(`API call failed: ${response.statusText}`);
    }

    if (!returnResponseBody) {
      return {} as T;
    }

    return response.json() as Promise<T>;
  }
}
