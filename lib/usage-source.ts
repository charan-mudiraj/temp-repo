import rawUsage from "../data/service-usage.json";
import { cleanUsage } from "./usage-data";

export const usage = cleanUsage(rawUsage);
