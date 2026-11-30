declare module '@tgwf/co2' {
    interface GridCountry { country: string }
    interface TraceOptions {
        gridIntensity?: { device?: GridCountry | number; dataCenter?: GridCountry | number; network?: GridCountry | number };
    }
    export class co2 {
        constructor(options?: { model?: 'swd' | '1byte'; version?: 3 | 4; rating?: boolean; results?: 'segment' });
        perByte(bytes: number, green?: boolean): number;
        perVisit(bytes: number, green?: boolean): number;
        perByteTrace(bytes: number, green?: boolean, options?: TraceOptions): { co2: number };
    }
}
