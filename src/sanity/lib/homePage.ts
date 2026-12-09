import type {HomepageData} from "@/components/home/Homepage";
import {serviceSlugs} from "@/lib/service-offers";

import {fetchSanity} from "./fetchPage";
import {homePageQuery} from "./queries";

export function getHomepage() {
  return fetchSanity<HomepageData>(homePageQuery, {serviceSlugs});
}
