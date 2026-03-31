"use client"

import { defineSearchPlugin } from "../search-helpers"
import type {
  SearchAction,
  SearchPlugin,
} from "../search-types"

const organizationPlugin: SearchPlugin = defineSearchPlugin({
  id: "organizations",
  getActions: (): SearchAction[] => [],
})

export { organizationPlugin }
