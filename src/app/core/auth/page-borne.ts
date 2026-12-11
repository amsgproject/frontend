/** Page de l'appareil de pointage (`/borne`), à ne pas confondre avec la page d'administration `/bornes`. */
export function isTerminalDevicePath(pathname: string | undefined): boolean {
  return pathname === '/borne' || !!pathname?.startsWith('/borne/');
}
