import { Platform } from "react-native";
import Constants from "expo-constants";
import Purchases, { type CustomerInfo, type PurchasesOffering } from "react-native-purchases";

export const PRO_ENTITLEMENT_ID = "pro";

let configured = false;

/**
 * Configures RevenueCat with appUserID = the Supabase auth user id. This is
 * what lets the revenuecat-webhook Edge Function write entitlement updates
 * straight to `subscribers.user_id` with no separate id-mapping table.
 */
export function configurePurchases(supabaseUserId: string) {
  if (configured) return;
  const extra = Constants.expoConfig?.extra ?? {};
  const apiKey = Platform.OS === "ios" ? (extra.revenueCatIosApiKey as string) : (extra.revenueCatAndroidApiKey as string);
  if (!apiKey) {
    console.warn("RevenueCat API key missing — purchases will not work until configured.");
    return;
  }
  Purchases.configure({ apiKey, appUserID: supabaseUserId });
  configured = true;
}

export function isProFromCustomerInfo(info: CustomerInfo): boolean {
  return typeof info.entitlements.active[PRO_ENTITLEMENT_ID] !== "undefined";
}

export async function getCurrentEntitlement(): Promise<boolean> {
  const info = await Purchases.getCustomerInfo();
  return isProFromCustomerInfo(info);
}

export async function getOfferings(): Promise<PurchasesOffering | null> {
  const offerings = await Purchases.getOfferings();
  return offerings.current;
}

export async function purchasePackage(pkg: Parameters<typeof Purchases.purchasePackage>[0]) {
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return isProFromCustomerInfo(customerInfo);
}

export async function restorePurchases(): Promise<boolean> {
  const info = await Purchases.restorePurchases();
  return isProFromCustomerInfo(info);
}
