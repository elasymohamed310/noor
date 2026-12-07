export const RAW_SOUND: string;
export function installAdhanSound(options: { root: string; resDir?: string }): {
  dest: string;
  bytes: number;
};
