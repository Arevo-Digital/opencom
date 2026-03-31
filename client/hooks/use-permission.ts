"use client"

import * as React from "react"

import type { PermissionId } from "@/permissions"

export const usePermission = (_permissionId: PermissionId) => {
  return true
}

export const usePermissionChecker = () => {
  return React.useCallback((_permissionId: PermissionId) => true, [])
}

export const useAnyPermission = (_permissionIds: PermissionId[]) => {
  return true
}

export const useAllPermissions = (_permissionIds: PermissionId[]) => {
  return true
}
