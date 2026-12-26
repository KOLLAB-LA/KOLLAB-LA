// Links tapped in Instagram, TikTok, Facebook and chat apps open in the app's own small browser, which can refuse new windows
// and has no "Add to Home Screen".
const APPS = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|Pinterest|KAKAOTALK|Line\/|NAVER\(inapp/i;
export const inAppBrowser = (ua = navigator.userAgent) => APPS.test(ua);
