import plugin from "../src/main";
import { AUTH_CALLBACK_ROUTE } from "../src/constants";
import {
  OPENSHOCK_INTEGRATION_ID,
  openShockIntegration,
} from "../src/openshock-integration";

jest.mock("@crowbartools/firebot-types", () => ({
  __esModule: true,
  default: {
    logger: {
      info: jest.fn(),
    },
    accounts: {
      streamer: {
        username: "TestUsername"
      }
    }
  },
}));

type Route = {
  path: string;
  method: string;
  handler: (req: unknown, res: unknown) => unknown;
};

const registers = plugin.registers as unknown as {
  effects: Array<{ definition: { id: string }; optionsTemplate: string }>;
  integrations: Array<{ definition: { id: string }; integration: unknown }>;
  httpRoutes: { prefix: string; routes: Route[] };
};

function getAuthRoute(): Route {
  const route = registers.httpRoutes.routes[0];
  if (!route) {
    throw new Error("Auth callback route is not registered");
  }
  return route;
}

function mockResponse() {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
    redirect: jest.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
}

async function callAuthRoute(query: Record<string, unknown>) {
  const res = mockResponse();
  await getAuthRoute().handler({ query }, res);
  return res;
}

afterEach(() => {
  jest.restoreAllMocks();
});

test("default export is the plugin definition", () => {
  expect(plugin).not.toBeUndefined();
  expect(plugin.manifest.name).toBe("OpenShock Integration");
  expect(plugin.manifest.author).toBe("ebiggz");
});

test("registers the effects with their html option templates", () => {
  const { effects } = registers;

  expect(effects.map(e => e.definition.id)).toEqual([
    "ebiggz-openshock:control-shocker",
    "ebiggz-openshock:pause-resume-shockers",
  ]);

  for (const effect of effects) {
    expect(typeof effect.optionsTemplate).toBe("string");
    expect(effect.optionsTemplate).toContain("<eos-container");
  }
});

test("registers the OpenShock integration", () => {
  const { integrations } = registers;

  expect(integrations).toHaveLength(1);
  expect(integrations[0].definition.id).toBe(OPENSHOCK_INTEGRATION_ID);
  expect(integrations[0].integration).toBe(openShockIntegration);
});

test("registers the auth callback route", () => {
  expect(registers.httpRoutes.prefix).toBe(AUTH_CALLBACK_ROUTE.PREFIX);

  const route = getAuthRoute();
  expect(route.path).toBe(AUTH_CALLBACK_ROUTE.PATH);
  expect(route.method).toBe("GET");
});

test("auth callback rejects a missing token", async () => {
  const setToken = jest.spyOn(openShockIntegration, "setToken");

  const res = await callAuthRoute({});

  expect(res.status).toHaveBeenCalledWith(500);
  expect(res.redirect).not.toHaveBeenCalled();
  expect(setToken).not.toHaveBeenCalled();
});

test("auth callback rejects an invalid token", async () => {
  jest
    .spyOn(openShockIntegration.openShockApi, "validateToken")
    .mockResolvedValue({ valid: false, reason: "Missing permissions" } as never);
  const setToken = jest.spyOn(openShockIntegration, "setToken");

  const res = await callAuthRoute({ [AUTH_CALLBACK_ROUTE.TOKEN_PARAM]: "bad" });

  expect(res.status).toHaveBeenCalledWith(500);
  expect(res.json).toHaveBeenCalledWith(
    "Authentication failed: Missing permissions"
  );
  expect(setToken).not.toHaveBeenCalled();
});

test("auth callback stores a valid token and redirects", async () => {
  jest
    .spyOn(openShockIntegration.openShockApi, "validateToken")
    .mockResolvedValue({ valid: true } as never);
  const setToken = jest
    .spyOn(openShockIntegration, "setToken")
    .mockImplementation(() => undefined);

  const res = await callAuthRoute({ [AUTH_CALLBACK_ROUTE.TOKEN_PARAM]: "good" });

  expect(setToken).toHaveBeenCalledWith("good");
  expect(res.redirect).toHaveBeenCalledWith("/loginsuccess?provider=OpenShock");
  expect(res.status).not.toHaveBeenCalled();
});
