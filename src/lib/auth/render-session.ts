import { cache } from "react";
import { auth } from "@/auth";

/** Partage la lecture de session entre les composants serveur d'une même requête. */
export const getRenderSession = cache(() => auth());
