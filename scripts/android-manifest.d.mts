export const LOCATION_PERMISSIONS: string[];
export function addPermissions(xml: string, permissions: string[]): { xml: string; added: string[] };
export const NOTIFICATION_PERMISSIONS: string[];
export function setAllowBackup(xml: string, allow: boolean): { xml: string; changed: boolean };
