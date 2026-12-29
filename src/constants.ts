import firebot from "@crowbartools/firebot-types";

export const DEFAULT_OPENSHOCK_API_URL = 'https://api.openshock.app';

export const REQUIRED_OPENSHOCK_PERMISSIONS = ['shockers.use', 'shockers.pause'] as const;

export const OPENSHOCK_API_TOKEN_HEADER = 'Open-Shock-Token';

export const USER_AGENT = `Firebot/${firebot.version}/Plugin/ebiggz-openshock (${firebot.accounts.streamer.username})`;

export const AUTH_CALLBACK_ROUTE = {
    PREFIX: 'ebiggz-openshock',
    PATH: '/token-callback',
    TOKEN_PARAM: 'token'
};
