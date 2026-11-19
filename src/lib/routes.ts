/** Adresses de l'application : une fonction par page, utilisée partout à la place des chaînes en dur. */
export const homePath = (notice?: string) => notice ? `/?notice=${encodeURIComponent(notice)}` : "/";
export const roomsPath = () => "/salles";
export const roomPath = (code: string) => `/room/${encodeURIComponent(code)}`;
export const invitePath = (token: string) => `/invite/${encodeURIComponent(token)}`;
export const racePath = (id: string) => `/races/${encodeURIComponent(id)}`;
export const historyPath = (page?: number) => page ? `/history?page=${page}` : "/history";
export const profilePath = () => "/profile";
export const loginPath = () => "/login";
export const registerPath = () => "/register";
