type Ramp = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string>;

export const erva: Ramp;
export const cuia: Ramp;
export const neutral: Ramp;
export const semantic: {
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  error: string;
  errorLight: string;
  info: string;
  infoLight: string;
};
export const brand: {
  name: string;
  defaultCity: string;
  defaultState: string;
  defaultCoords: { latitude: number; longitude: number };
  fontHeading: string;
  fontBody: string;
};

export const portal: { green: Ramp; neutral: Ramp; sections: Record<string, string> };
