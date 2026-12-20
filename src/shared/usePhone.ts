import { useMediaQuery } from "./useMediaQuery";

// Keep the same breakpoint as styles/mobile/index.css, including landscape phones.
export const PHONE_QUERY = "(max-width: 720px), (max-width: 1007px) and (pointer: coarse)";
export const usePhone = () => useMediaQuery(PHONE_QUERY);
