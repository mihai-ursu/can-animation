import { catchError } from "next/error";

// Keep the rest of the gallery usable if WebGL or the model fails to load.
export const SceneBoundary = catchError(() => null);
