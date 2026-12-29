import firebot, { Plugin } from "@crowbartools/firebot-types";
import { OPENSHOCK_INTEGRATION_DEFINITION, openShockIntegration } from "./openshock-integration";
import { AUTH_CALLBACK_ROUTE } from "./constants";
import { frontendListeners } from "./frontend-listeners";
import { effects } from "./effects";

const plugin: Plugin = {
  manifest: {
    name: "OpenShock Integration",
    description: "Enables basic support of the OpenShock platform. Once installed, head to the Integrations tab in settings to configure the integration.",
    icon: {
      type: "font-awesome",
      name: "fa-bolt",
      color: "#e14a6d",
    },
    version: "1.0",
    author: "ebiggz"
  },
  registers: {
    effects,
    integrations: [{
      definition: OPENSHOCK_INTEGRATION_DEFINITION,
      integration: openShockIntegration,
    }],
    frontendListeners,
    httpRoutes: {
      prefix: AUTH_CALLBACK_ROUTE.PREFIX,
      routes: [
        {
          path: AUTH_CALLBACK_ROUTE.PATH, 
          method: "GET", 
          handler: async (req, res) => { 
            const token = req.query[AUTH_CALLBACK_ROUTE.TOKEN_PARAM];
            if (!token || typeof token !== "string") {
              res.status(500).json('Authentication failed: Missing or invalid token');
              return;
            } else {
              const result = await openShockIntegration.openShockApi.validateToken(token);

              if (!result.valid) {
                res.status(500).json(`Authentication failed: ${result.reason ?? 'Unknown error'}`);
                return;
              }

              openShockIntegration.setToken(token);
              res.redirect(`/loginsuccess?provider=OpenShock`);
            }
          }
        } 
      ]
    }
  },
};

export default plugin;
