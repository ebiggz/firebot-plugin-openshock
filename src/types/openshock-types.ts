export type OpenShockShocker = {
    id: string;
    name: string;
    isPaused: boolean;
    permissions: {
        shock: boolean;
        vibrate: boolean;
        sound: boolean;
        live?: boolean;
    },
    limits: {
        /**
         * 0 - 100
         */
        intensity: number | null;
        /**
         * Maximum duration in milliseconds. Does not apply to live control, which has no fixed duration.
         * 300 - 65535
         */
        duration: number | null;
    },
    /**
     * The date and time when the shocker was created. JSON date string.
     */
    createdOn: string;
    /**
     * 0 - 65535
     */
    rfId: number;
    model: 'CaiXianlin' | 'PetTrainer' | 'Petrainer998DR' | 'WellturnT330'
}

export type OpenShockHub = {
    id: string;
    name: string;
    /**
     * The date and time when the hub was created. JSON date string.
     */
    createdOn: string;
    shockers: OpenShockShocker[];
}

export enum OpenShockControlType {
    Stop = 'Stop',
    Shock = 'Shock',
    Vibrate = 'Vibrate',
    Sound = 'Sound'
}

export type OpenShockControl = {
    /**
     * The ID of the shocker {@link OpenShockShocker.id}
     */
    id: string;

    /**
     * The intensity of the shock. 0 - 100.
     */
    intensity: number;

    /**
     * The duration of the shock in milliseconds. 300 - 65535.
     */
    duration: number;

    /**
     * The type of control to apply.
     */
    type: OpenShockControlType;

    /**
     * If true, overrides livecontrol
     */
    exclusive?: boolean;
}

export type OpenShockTokenInfo = {
    id: string;
    validUntil: string | null;
    permissions: Array<'shockers.use' | 'shockers.pause'>;
    shockerControl: {
        paused: boolean;
    };
};

export type OpenShockApiMeta = {
    version: string;
    commit: string;
    frontendUrl: string;
    shortLinkUrl: string;
}
