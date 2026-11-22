export type BodyType =
  | 'hatch'
  | 'mini'
  | 'kombi'
  | 'liftback'
  | 'sedan'
  | 'coupe'
  | 'kabriolet'
  | 'crossover'
  | 'suv'
  | 'mpv'
  | 'kombivan'
  | 'van'
  | 'furgon'
  | 'pickup'
  | 'autokar';

export interface VehicleShape {
  klucz: string | null;
  typ: BodyType;
  L: number;
  H: number;
  wb: number;
}

export interface SilhouetteOptions {
  shadow?: boolean;
  label?: string;
  glass?: string;
}
