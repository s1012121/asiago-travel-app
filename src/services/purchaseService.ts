import { Capacitor } from '@capacitor/core';
import {
  Purchases,
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
} from '@revenuecat/purchases-capacitor';

const REVENUECAT_API_KEYS = {
  ios: 'appl_請替換成你的Apple_Public_API_Key',
  android: 'goog_請替換成你的Google_Public_API_Key',
};

const ENTITLEMENT_ID = 'pro';
const STORAGE_KEY = 'asiago_pro_unlocked';

// 1. App 啟動時初始化內購系統
export async function initPurchases(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG });
    const platform = Capacitor.getPlatform();
    const apiKey =
      platform === 'ios' ? REVENUECAT_API_KEYS.ios : REVENUECAT_API_KEYS.android;

    await Purchases.configure({ apiKey });

    const { customerInfo } = await Purchases.getCustomerInfo();
    const isActive =
      typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== 'undefined';
    localStorage.setItem(STORAGE_KEY, String(isActive));
  } catch (error) {
    console.warn('RevenueCat 初始化或離線狀態略過同步:', error);
  }
}

// 2. 檢查是否已解鎖終身完整版（離線也能讀取）
export function isProUnlocked(): boolean {
  return localStorage.getItem(STORAGE_KEY) === 'true';
}

// 3. 觸發 NT$ 390 終身買斷結帳
export async function purchaseLifetimePro(): Promise<{
  success: boolean;
  cancelled?: boolean;
  message?: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    return {
      success: false,
      message: '請在 iPhone 或 Android 實機上進行內購測試',
    };
  }

  try {
    const offerings = await Purchases.getOfferings();
    const pkg =
      offerings.current?.lifetime ?? offerings.current?.availablePackages[0];

    if (!pkg) {
      return {
        success: false,
        message: '目前無法取得商品方案，請確認網路連線或稍後再試',
      };
    }

    const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
    const unlocked =
      typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== 'undefined';

    if (unlocked) {
      localStorage.setItem(STORAGE_KEY, 'true');
      return { success: true };
    }
    return { success: false, message: '付款尚未完成，請再試一次' };
  } catch (error: any) {
    if (error?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
      return { success: false, cancelled: true };
    }
    return {
      success: false,
      message: error?.message || '購買過程發生錯誤，請稍後再試',
    };
  }
}

// 4. 恢復購買（Apple 審核必查按鈕）
export async function restoreProPurchases(): Promise<{
  success: boolean;
  message: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    return { success: false, message: '請在手機 App 上使用恢復購買功能' };
  }

  try {
    const { customerInfo } = await Purchases.restorePurchases();
    const unlocked =
      typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== 'undefined';

    if (unlocked) {
      localStorage.setItem(STORAGE_KEY, 'true');
      return { success: true, message: '已成功恢復您的終身完整版權限！' };
    }
    return {
      success: false,
      message: '找不到此帳號先前的購買紀錄',
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || '恢復購買失敗，請確認網路連線後再試',
    };
  }
}
