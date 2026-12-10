export const input = { left: false, right: false, jump: false, attack: false, act: false };
export type Key = keyof typeof input;
export const reset = () => (Object.keys(input) as Key[]).forEach((k) => (input[k] = false));
