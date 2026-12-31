// كل حاجة مهمة هنا على السيرفر: الأسئلة والإجابات والوقت والنقط. صفحة الطلبة ما فيهاش ولا إجابة.
// محتاج Upstash Redis مربوط بالمشروع، ولتغيير الرقم السري ضيف متغير HOST_PIN (8 حروف أو أكتر).
const crypto = require('crypto');
// بيلاقي بيانات القاعدة حتى لو Vercel حط بادئة قبل الاسم
const env = re => { const k = Object.keys(process.env).filter(k => re.test(k) && process.env[k]).sort((x, y) => x.length - y.length)[0]; return k && process.env[k]; };
const URL_ = env(/(KV_REST_API_URL|REDIS_REST_URL)$/);
const TOKEN = env(/(KV_REST_API_TOKEN|REDIS_REST_TOKEN)$/);
const PIN = process.env.HOST_PIN || '';
// بصمة الرقم السري بس، مش الرقم نفسه. HOST_PIN لو موجود بيلغيها
const SALT = '1b085524d82cbcded74d3608', HASH = '20b4ffe72d70837d0797397d5ea7210cfdc52184df6a32988b7318683e9c529e';
const T = 30000, G = 9000, STEP = T + G, TTL = 86400;

// الأسئلة متشفرة base64 عشان ما تتقريش بالعين من المستودع. شكلها بعد الفك: [السؤال, الاختيارات, رقم الصح من صفر, الشرح]
const Q = JSON.parse(Buffer.from([
  'W1si2YTZitmHINin2YTZgCBBSSDZhdmF2YPZhiDZitix2K8g2KjYq9mC2Kkg2YPYp9mF2YTYqSDZiNmH2Ygg2LrZhNi32KfZhtifIixbIti52L',
  'TYp9mGINin2YTZhtiqINi52YbYr9mDINio2LfZitihIiwi2KjZitiq2YjZgti5INin2YTZg9mE2KfZhSDYp9mE2YXZhtin2LPYqNiMINmF2LQg',
  '2KjZiti52LHZgSDYp9mE2K3ZgtmK2YLYqSIsIti52LTYp9mGINiz2KPZhNiq2Ycg2KjYp9mE2LnYsdio2YoiLCLYudi02KfZhiDYqNmK2K7YqN',
  'mKINin2YTZhdi52YTZiNmF2Kkg2KfZhNi12K0g2LnZhtmDIl0sMSwi2KjZitiq2YjZgti5INmD2YTZhdipINmI2LHYpyDZg9mE2YXYqdiMINmB',
  '2KfZhNi12K0g2YjYp9mE2LrZhNi3INio2YrYt9mE2LnZiNinINio2YbZgdizINin2YTYq9mC2KkuICjYs9mE2KfZitivIDMpIl0sWyLYudmG2K',
  '/ZgyDYs9ik2KfZhCDZhdit2K/YrzogwqvYp9mE2YLZh9mI2Kkg2KjYqtij2KvYsSDYudmE2Ykg2KfZhNmG2YjZhdifwrvYjCDZiNi52KfZitiy',
  'INiq2LnYsdmBINin2YTYr9ix2KfYs9in2Kog2KfZhNmF2YbYtNmI2LHYqSDYqNiq2YLZiNmEINil2YrZhy4g2KrZgdiq2K0g2KPZhtmH2Yog2K',
  'PYr9in2KnYnyIsWyJab3Rlcm8iLCJSZXNlYXJjaFJhYmJpdCIsIkNvbnNlbnN1cyIsIkdlbWluaSBOb3RlYm9vayJdLDIsIkNvbnNlbnN1cyDY',
  'tNi62YTYp9mG2KrZhyDYpdmG2Ycg2YrZgtmI2YTZgyDYp9mE2K/Ysdin2LPYp9iqINio2KrZgtmI2YQg2KXZitmHINmB2Yog2LPYpNin2YQg2Y',
  'XYrdiv2K8uICjYs9mE2KfZitivIDkpIl0sWyLYp9mE2YAgQUkg2KfZgtiq2LHYrSDYudmE2YrZgyAxMCDYo9mB2YPYp9ixINmE2KjYrdirINin',
  '2YTYqtiu2LHYrNiMINmI2YjYp9it2K/YqSDYudis2KjYqtmDINis2K/Zi9inLiDYp9mE2K7Yt9mI2Kkg2KfZhNmE2Yog2KjYudiv2YfYp9ifIi',
  'xbItij2KrYo9mD2K8g2KXZhtmH2Kcg2KzYr9mK2K/YqSDZiNmF2K3Yr9i0INi52YXZhNmH2KciLCLYo9io2K/YoyDYo9mD2KrYqCDYp9mE2YXZ',
  'gtiv2YXYqSIsItij2LPYo9mE2Ycg2YfZiiDYrdmE2YjYqSDZiNmE2Kcg2YTYoyIsItij2K7ZhNmKINin2YTZgCBBSSDZitmD2KrYqCDYp9mE2K',
  '7Yt9ipINmD2YTZh9inIl0sMCwi2YfZiCDZitmC2KrYsdit2Iwg2YjYpdmG2Kog2KrYrtiq2KfYsSDZiNiq2KrYo9mD2K8g2KXZhiDYp9mE2YHZ',
  'g9ix2Kkg2KzYr9mK2K/YqS4gKNiz2YTYp9mK2K8gNCkiXSxbItio2KfYrdir2Kkg2YPYqtio2Kog2KjYrdir2YfYpyDYqNmG2YHYs9mH2KfYjC',
  'DZiNiu2YTYqiBDaGF0R1BUINmK2LjYqNi3INin2YTZhNi62Kkg2KjYsy4g2KrYudmF2YQg2KXZitmHINmC2KjZhCDYp9mE2YbYtNix2J8iLFsi',
  '2KrZg9iq2KggQ2hhdEdQVCDZhdik2YTZgSDZhdi02KfYsdmDIiwi2YXYpyDYqtmC2YjZhNi02Iwg2YTYo9mGINin2YTYo9mB2YPYp9ixINij2Y',
  'HZg9in2LHZh9inIiwi2KrYudmK2K8g2YPYqtin2KjYqSDYp9mE2KjYrdirINmF2YYg2LrZitix2YciLCLYqtmD2KrYqCDYp9iz2YUg2KfZhNij',
  '2K/Yp9ipINmI2KfYs9iq2K7Yr9mF2KrZh9inINmB2Yog2KXZitmHIl0sMywi2KfZhNmAIEFJINmF2LQg2YXYpNmE2YEg2YTYo9mG2Ycg2YXYtC',
  'DYqNmK2KrYrdmF2YQg2KfZhNmF2LPYpNmI2YTZitip2Iwg2KjYsyDYp9iz2KrYrtiv2KfZhdmHINmE2KfYstmFINmK2KrZgtin2YQuICjYs9mE',
  '2KfZitivIDEyKSJdLFsi2YPYqtio2Kog2YTZhNmAIEFJOiDCq9in2YPYqtio2YTZiiDYudmGINin2YTYqtmE2YjYq8K72Iwg2YjYsdis2LnZhN',
  'mDINmD2YTYp9mFINi52KfZhSDZhdin2YTZiNi0INmE2KfYstmF2KkuINij2K3Ys9mGINiq2LnYr9mK2YTYnyIsWyLYo9mD2KrYqCDZhtmB2LMg',
  '2KfZhNiz2KTYp9mEINio2KfZhNil2YbYrNmE2YrYstmKIiwi2KPZgtmI2YTZhyDCq9in2YPYqtioINij2K3Ys9mGINmF2YYg2YPYr9mHwrsiLC',
  'LYo9mC2YjZhNmHINij2YbYpyDZhdmK2YYg2YjYudin2YrYsiDYpdmK2Ycg2YjYqNij2Yog2LTZg9mEIiwi2KPYt9mE2Kgg2KXYrNin2KjYqSDY',
  'o9i32YjZhCJdLDIsItmD2YQg2YXYpyDYqtit2K/YryDYp9mE2K/ZiNixINmI2KfZhNiz2YrYp9mCINmI2KfZhNmF2YfZhdipINmI2KfZhNi02Y',
  'PZhCDZiNin2YTZhdi12KfYr9ix2Iwg2KfZhNil2KzYp9io2Kkg2KrZgtix2Kgg2YXZhiDYp9mE2YTZiiDZgdmKINiv2YXYp9i62YMuICjYs9mE',
  '2KfZitivIDEwINmIMTEpIl0sWyLYp9mE2K/Zg9iq2YjYsSDYqNi52KrZhNmDIDgg2YXZhNmB2KfYqiBQREbYjCDZiNi52KfZitiyINiq2LPYo9',
  'mE2YfYpyDZiNiq2KfYrtivINil2KzYp9io2KfYqiDZhdmG2YfYpyDZh9mKINio2LMuINiq2LPYqtiu2K/ZhSDYpdmK2YfYnyIsWyJHZW1pbmkg',
  'Tm90ZWJvb2siLCJQZXJwbGV4aXR5IiwiQ29uc2Vuc3VzIiwiUmVzZWFyY2hSYWJiaXQiXSwwLCLYqNiq2LHZgdi5INmF2YTZgdin2KrZgyDYud',
  'mE2YkgR2VtaW5pIE5vdGVib29rINmI2KrYs9ij2YTZh9inLiDYr9mHINin2YTZhNmKINmD2KfZhiDYp9iz2YXZhyBOb3RlYm9va0xNLiAo2LPZ',
  'hNin2YrYryA5KSJdLFsi2LfZhNio2Kog2YXZhiBDaGF0R1BUINiv2LHYp9iz2KnYjCDZgdmD2KrYqCDYudmG2YjYp9mGINmI2YXYrNmE2Kkg2Y',
  'jYs9mG2Kkg2YggRE9JLiDYp9mE2YAgRE9JINmF2Kcg2YHYqtit2LTYjCDZiNin2YTYudmG2YjYp9mGINmF2KfZhNmI2LQg2KPYq9ixINmB2Yog',
  'R29vZ2xlIFNjaG9sYXIuINil2YrZhyDYp9mE2YTZiiDYrdi12YQg2LrYp9mE2KjZi9in2J8iLFsi2KfZhNiv2LHYp9iz2Kkg2YXYrdiq2KfYrN',
  'ipINin2LTYqtix2KfZgyDZhdiv2YHZiNi5Iiwi2KPZhNmR2YEg2YXYsdis2Lkg2LTZg9mE2Ycg2YXZgtmG2LkiLCLYp9mE2YXYrNmE2Kkg2LrZ',
  'itix2Kog2KfYs9mF2YfYpyIsItin2YTZgCBET0kg2KjZitmB2KrYrSDZhdmGINis2YjZhyDYp9mE2KzYp9mF2LnYqSDYqNizIl0sMSwi2K/Zhy',
  'DYp9iz2YXZhyBIYWxsdWNpbmF0aW9uOiDZhdi52YTZiNmF2Kkg2LTZg9mE2YfYpyDZhdmC2YbYuSDZiNmF2LQg2K3ZgtmK2YLZitipLiAo2LPZ',
  'hNin2YrYryA2KSJdLFsi2KzZhdi52KogNDAg2YXYsdis2LnYjCDZiNi52KfZitiyINiq2YbYuNmF2YfZhSDZiNiq2LfZhNi5INmC2KfZitmF2K',
  'kg2KfZhNmF2LHYp9is2Lkg2YHZiiDYotiu2LEg2KfZhNio2K3Yqy4g2KPZhtiz2Kgg2KPYr9in2KnYnyIsWyJQZXJwbGV4aXR5IiwiWm90ZXJv',
  'IiwiQ29uc2Vuc3VzIiwiRWxpY2l0Il0sMSwiWm90ZXJvINi02LrZhNin2YbYqtmHINiq2YbYuNmK2YUg2KfZhNmF2LHYp9is2Lkg2YjZg9iq2K',
  'fYqNiq2YfYpy4gKNiz2YTYp9mK2K8gOSkiXSxbItij2YbZh9mKINi02LrZhNin2YbYqSDZhdmGINiv2YjZhCDZhdinINmK2YbZgdi52LQg2KrY',
  's9mK2KjZh9inINmE2YTZgCBBSdifIixbItiq2LHYrNmF2Kkg2YXZhNiu2LUg2KjYrdirIiwi2KfZgtiq2LHYp9itINi52YbYp9mI2YrZhiIsIt',
  'i42KjYtyDYtdmK2KfYutipINmB2YLYsdipIiwi2KfZhNit2YPZhSDYpdmGINin2YTYqtis2LHYqNipINij2K7ZhNin2YLZitipIl0sMywi2KfZ',
  'hNit2YPZhSDYp9mE2KPYrtmE2KfZgtmKINmI2KrYrdmF2YQg2KfZhNmF2LPYpNmI2YTZitipINi02LrZhCDYp9mE2KjYp9it2KsuINin2YTYqt',
  'ix2KzZhdipINmI2KfZhNi12YrYp9i62Kkg2YjYp9mE2KfZgtiq2LHYp9it2KfYqiDZh9mIINiz2LHZiti5INmB2YrZh9inLiAo2LPZhNin2YrY',
  'ryA1KSJdLFsi2YHYqtit2Kog2KfZhNmAIERPSSDZiNmE2YLZitiqINin2YTZhdix2KzYuSDZhdmI2KzZiNiv2Iwg2YjYp9mE2YXYpNmE2YEg2Y',
  'jYp9mE2YXYrNmE2Kkg2YjYp9mE2LPZhtipINmF2LjYqNmI2LfZitmGLiDZgdin2LbZhCDYpdmK2Ycg2YLYqNmEINmF2Kcg2KrYrdi32Ycg2YHZ',
  'iiDYqNit2KvZg9ifIixbItij2KrYo9mD2K8g2KXZhiDYp9mE2YXYrNmE2Kkg2YXYtNmH2YjYsdipIiwi2KPYs9ij2YQg2KfZhNmAIEFJINmE2Y',
  'gg2KfZhNmF2LHYrNi5INmF2YbYp9iz2KgiLCLYo9mC2LHYpyDYp9mE2KzYstihINin2YTZhNmKINmH2LPYqti02YfYryDYqNmK2YciLCLZiNmE',
  '2Kcg2K3Yp9is2KnYjCDZg9iv2Ycg2KrZhdin2YUiXSwyLCLYp9mE2K7Yt9mI2Kkg2KfZhNiq2KfZhNiq2Kk6INmH2Ygg2YHYudmE2YvYpyDYqN',
  'mK2YLZiNmEINin2YTZg9mE2KfZhSDYr9mH2J8g2YjYr9mKINmF2K3Yr9i0INmH2YrYudmF2YTZh9inINi62YrYsdmDLiAo2LPZhNin2YrYryA4',
  'KSJdLFsi2YXYudin2YMgMTUg2K/Ysdin2LPYqdiMINmI2LnYp9mK2LIg2KzYr9mI2YQg2YjYp9it2K8g2YrZgtin2LHZhiDYudiv2K8g2KfZhN',
  'mF2LTYp9ix2YPZitmGINmI2KfZhNmG2KrZitis2Kkg2YHZiiDZg9mEINiv2LHYp9iz2KkuINij2YbYs9ioINij2K/Yp9ip2J8iLFsiRWxpY2l0',
  'IiwiWm90ZXJvIiwiUGVycGxleGl0eSIsIlJlc2VhcmNoUmFiYml0Il0sMCwiRWxpY2l0INmF2LnZhdmI2YQg2YTZhdmC2KfYsdmG2Kkg2K/Ysd',
  'in2LPYp9iqINmD2KrZitixINmB2Yog2KzYr9mI2YQuINmI2KjYudiv2YfYpyDYsdin2KzYuSDYp9mE2KPYsdmC2KfZhSDZhdmGINin2YTYr9ix',
  '2KfYs9in2Kog2YbZgdiz2YfYpy4gKNiz2YTYp9mK2K8gOSkiXSxbItmF2LnYp9mDINin2LPYqtio2YrYp9mGINmB2YrZhyDYo9iz2KfZhdmKIN',
  'mI2KPYsdmC2KfZhSDYqtmE2YrZgdmI2YbYp9iqINin2YTZhdi02KfYsdmD2YrZhtiMINmI2LnYp9mK2LIg2KfZhNmAIEFJINmK2YTYrti12Ycu',
  'INiq2LnZhdmEINil2YrZhyDYp9mE2KPZiNmE2J8iLFsi2KLYrtivINil2LDZhtmH2YUg2YjYo9iu2YHZiiDZh9mI2YrYqtmH2YUiLCLYo9ix2Y',
  'HYudmHINmI2KPZhdiz2K0g2KfZhNmF2K3Yp9iv2KvYqSDYqNi52K/Zh9inIiwi2KPZgtmI2YQg2YTZhNmAIEFJINil2YYg2KfZhNmF2YTZgSDY',
  's9ix2YoiLCLYo9ix2YHYudmHINmF2YYg2K3Ys9in2Kgg2KzYr9mK2K8iXSwwLCLYqNmK2KfZhtin2Kog2KfZhNmG2KfYsyDZhdinINiq2KrYsd',
  'mB2LnYtCDZhdmGINi62YrYsSDYpdiw2YYg2YjZhdmGINi62YrYsSDYpdiu2YHYp9ihINin2YTZh9mI2YrYqS4gKNiz2YTYp9mK2K8gMTIpIl0s',
  'WyLYstmF2YrZhNmDINmD2KrYqCDZhNmE2YAgQUk6IMKr2KXZhtiqINmF2LPYp9i52K8g2KjYp9it2KsuINij2YbYpyDYt9in2YTYqCDYtdmK2K',
  '/ZhNipLiDZgtin2LHZhiAzINiv2LHYp9iz2KfYqiDYudmGINin2YTYs9mD2LHYjCDZgdmKINis2K/ZiNmEwrsuINij2YbZh9mKINis2LLYoSDZ',
  'htin2YLYtSDZhdmGINin2YTYrtmF2LPYqdifIixbItin2YTYr9mI2LEiLCLYp9mE2LPZitin2YIiLCLYp9mE2LTZg9mEIiwi2KfZhNmF2LXYp9',
  'iv2LEiXSwzLCLZhdinINmC2KfZhNmI2LQg2YrYudiq2YXYryDYudmE2Ykg2KXZitmH2Iwg2YjZhNinINmK2LnZhdmEINil2YrZhyDZhNmIINmF',
  '2LQg2YXYqtij2YPYry4g2YPYp9mGINmE2KfYstmFINmK2LfZhNioIERPSSDZhNmD2YQg2K/Ysdin2LPYqS4gKNiz2YTYp9mK2K8gMTApIl0sWy',
  'LYtNi62YTZgyDZg9mE2Ycg2LnZhNmJINiu2K/Zhdin2KogR29vZ2xl2Iwg2YjYudin2YrYsiDZhdiz2KfYudivINmF2YYg2KfZhNiq2YTYp9iq',
  '2Kkg2KfZhNmD2KjYp9ixINmK2YPZiNmGINmF2LHYqNmI2Lcg2KjZitmH2KcuINiq2K7Yqtin2LEg2YXZitmG2J8iLFsiQ2hhdEdQVCIsIkNsYX',
  'VkZSIsIkdlbWluaSIsItin2YTYqtmE2KfYqtipINiy2Yog2KjYudi2Il0sMiwiR2VtaW5pINmF2YYgR29vZ2xl2Iwg2YjZhdi52LHZiNmBINio',
  '2KfZhNix2KjYtyDYqNiu2K/Zhdin2KrZh9inLiAo2LPZhNin2YrYryAxMykiXSxbItmB2Yog2KfYrtiq2KjYp9ixINit2K/Zitir2Iwg2YXZiN',
  'iv2YrZhNin2Kog2KzYr9mK2K/YqSDZhtiz2KjYqSDYp9mE2YXYsdin2KzYuSDYp9mE2YXZgdio2LHZg9ipINi52YbYr9mH2Kcg2YPYp9mG2Kog',
  '2YXZhiAwJSDZhNmAIDQlLiDYqti52YXZhCDYpdmK2Ycg2KjYp9mE2YXYudmE2YjZhdipINiv2YrYnyIsWyLYo9io2LfZhCDYo9ix2KfYrNi5IN',
  'in2YTZhdix2KfYrNi5Iiwi2KPYsdin2KzYuSDYqNix2LbZh9iMINmE2KPZhiDYp9mE2KfYrtiq2KjYp9ixINmF2Kcg2YLYp9iz2LQg2KfZhNmF',
  '2LHYrNi5INio2YrZgtmI2YQg2KXZitmHIiwi2KPYsdin2KzYuSDZhNmIINin2YTYqNit2Ksg2YPYqNmK2LEg2KjYsyIsItij2LPYqtiu2K/ZhS',
  'DYp9mE2YXZiNiv2YrZhNin2Kog2KfZhNmC2K/ZitmF2KkiXSwxLCLYp9mE2KfYrtiq2KjYp9ixINmD2KfZhiDYtdi62YrYsdiMINmI2LTYp9mB',
  'INin2YTZhdix2KzYuSDZhdmI2KzZiNivINmI2YTYpyDZhNijINio2LMuINmF2YXZg9mGINmK2YPZiNmGINmF2YjYrNmI2K8g2YjYqNmK2YLZiN',
  'mEINmD2YTYp9mFINiq2KfZhtmKLiAo2LPZhNin2YrYryA3KSJdLFsi2YXZiNi22YjYuSDYo9mI2YQg2YXYsdipINiq2LPZhdi5INi52YbZh9iM',
  'INmI2LnYp9mK2LIg2YbYuNix2Kkg2LPYsdmK2LnYqSDYudmE2YrZhyDZiNmF2LnYp9mH2Kcg2YXYtdin2K/YsSDZhdmGINin2YTZiNmK2KguIN',
  'iq2KjYr9ijINio2KXZitmH2J8iLFsiUGVycGxleGl0eSIsIlpvdGVybyIsIlJlc2VhcmNoUmFiYml0IiwiR2VtaW5pIE5vdGVib29rIl0sMCwi',
  'UGVycGxleGl0eSDYqNmK2K/ZitmDINil2KzYp9io2Kkg2LPYsdmK2LnYqSDZiNmF2LnYp9mH2Kcg2YXYtdin2K/YsSDZhdmGINin2YTZiNmK2K',
  'guINmI2KjYudiv2YfYpyDYp9iv2K7ZhCDYudmE2Ykg2KfZhNiv2LHYp9iz2KfYqiDZhtmB2LPZh9inLiAo2LPZhNin2YrYryA5KSJdLFsi2YXY',
  'rdiq2KfYrCAxMDAg2LHYryDYudmE2Ykg2KfZhNin2LPYqtio2YrYp9mGINmI2YXYudin2YMgNjAg2KjYsy4g2LXYp9it2KjZgyDZgtin2YTZgz',
  'ogwqvYrtmE2Yog2KfZhNmAIEFJINmK2YPYqtioINin2YTYqNin2YLZisK7LiDYqtix2K8g2KjYpdmK2YfYnyIsWyLZhdin2LTZitiMINmE2Ygg',
  '2LTYqNmHINin2YTYsdiv2YjYryDYp9mE2K3ZgtmK2YLZitipIiwi2YXYp9i02YrYjCDZhNmIINmH2YPYqtioINil2YbZiiDYp9iz2KrYrtiv2Y',
  'XYqiBBSSIsItmF2KfYtNmK2Iwg2YTZiCDYo9mC2YQg2YXZhiDZhti1INin2YTYsdiv2YjYryIsItmE2KPYjCDYr9mHINiq2LLZiNmK2LEg2KjZ',
  'itin2YbYp9iqIl0sMywi2LHYr9mI2K8g2YXYo9mE2YHYqSDZhdmD2KfZhiDZhtin2LMg2K3ZgtmK2YLZitipINiq2KjZgtmJINiq2LLZiNmK2L',
  'HYjCDYrdiq2Ykg2YTZiCDZiNin2K3YryDYqNizLiDYp9mD2KrYqCDYpdmGINmF2LnYp9mDIDYwLiAo2LPZhNin2YrYryAxMikiXSxbItmE2YLZ',
  'itiqINio2K3YqyDZhdmF2KrYp9iyINmB2Yog2YXZiNi22YjYudmD2Iwg2YjYudin2YrYsiDYqtmI2LXZhCDZhNij2KjYrdin2Ksg2KrYp9mG2Y',
  'rYqSDZhdix2KrYqNi32Kkg2KjZitmHLiDYqtio2K/YoyDYqNil2YrZh9ifIixbIlpvdGVybyIsIlJlc2VhcmNoUmFiYml0IiwiR2VtaW5pIE5v',
  'dGVib29rIiwiR3JhbW1hcmx5Il0sMSwi2KrYr9mKIFJlc2VhcmNoUmFiYml0INin2YTYqNit2Ksg2KfZhNmE2Yog2LnZhtiv2YPYjCDZiNmH2Y',
  'gg2YrZiNix2YrZgyDYp9mE2KPYqNit2KfYqyDYp9mE2YXYsdiq2KjYt9ipINio2YrZhy4gKNiz2YTYp9mK2K8gOSkiXSxbItin2YTZgCBBSSDZ',
  'g9iq2KjZhNmDINmD2YjYryDZitit2YTZhCDYqNmK2KfZhtin2Kog2KjYrdir2YPYjCDZiNin2YTZhtiq2YrYrNipINi32YTYudiqINiy2Yog2Y',
  'XYpyDZg9mG2Kog2LnYp9mK2LIuINin2YTYrti32YjYqSDYp9mE2KzYp9mK2KnYnyIsWyLYo9mD2KrYqCDYp9mE2YbYqtmK2KzYqSDZgdmKINin',
  '2YTYqNit2Ksg2LnZhNmJINi32YjZhCIsItij2LPYo9mE2Ycg2YfZiCDZhdiq2KPZg9ivINmI2YTYpyDZhNijIiwi2KPYrtiq2KjYsSDYp9mE2Y',
  'PZiNivINmI2KPZgdiz2LEg2KfZhNmG2KrZitis2Kkg2KjZhtmB2LPZiiIsItij2K7ZhNmKIEFJINiq2KfZhtmKINmK2YPYqtioINin2YTYrtmE',
  '2KfYtdipIl0sMiwi2YfZiCDZitmD2KrYqCDYp9mE2YPZiNiv2Iwg2YjYpdmG2Kog2KrYrtiq2KjYsdmHINmI2KrZgdiz2LEg2KfZhNmG2KrZit',
  'is2KkuINil2YbZh9inINi52KzYqNiq2YMg2YXYtCDZhdi52YbYp9mHINil2YbZh9inINi12K0uICjYs9mE2KfZitivIDQpIl0sWyLYs9ij2YTY',
  'qiAzINij2K/ZiNin2Kog2YbZgdizINin2YTYs9ik2KfZhCDYp9mE2KjYrdir2YouINij2YbZh9mKINil2KzYp9io2Kkg2KrYq9mCINmB2YrZh9',
  'inINij2YPYqtix2J8iLFsi2YXYsdin2KzYudmH2Kcg2KjYqtmB2KrYrdiMINmI2YLYp9mE2Kog2KXZitmHINin2YTZhNmKINmF2LQg2YXYqtij',
  '2YPYr9ipINmF2YbZhyIsIti32YjZitmE2Kkg2YjZhdmG2LjZhdip2Iwg2YjZhdmB2YrZh9in2LQg2YXYsdin2KzYuSIsItmI2KfYq9mC2Kkg2K',
  'zYr9mL2KfYjCDZiNmC2KfZhNiqIMKr2KfZhNiv2LHYp9iz2KfYqiDYo9ir2KjYqtiqwrsiLCLZgdmK2YfYpyAxMCDZhdix2KfYrNi52Iwg2YjZ',
  'hdmB2YrYtCDZiNin2K3YryDYqNmK2YHYqtitIl0sMCwi2KjZhtit2YPZhSDYqNin2YTZhdix2KfYrNi5INmI2KfZhNij2YXYp9mG2KnYjCDZhd',
  'i0INio2KfZhNi32YjZhCDZiNmE2Kcg2KjYp9mE2KvZgtipLiDZiNiv2Yog2YbZgdizINi32LHZitmC2Kkg2KrYrdmD2YrZhSDYp9mE2YXZiNin',
  '2KzZh9ipLiAo2LPZhNin2YrYryAxNCkiXV0='
].join(''), 'base64').toString('utf8'));
const END = Q.length * STEP;

async function redis(...cmds) {
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result; });
}
const rid = n => crypto.randomBytes(n || 9).toString('hex');
const same = (a, b) => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
const goodPin = v => {
  v = String(v || '').trim().slice(0, 64);
  if (PIN.length >= 8) return same(v, PIN);
  return same(crypto.scryptSync(v.toLowerCase(), SALT, 32, { N: 16384, r: 8, p: 1 }).toString('hex'), HASH);
};
const state = async () => { const [s] = await redis(['GET', 'game']); return s ? JSON.parse(s) : null; };

// إحنا فين دلوقتي؟ والسؤال بيخرج من غير الإجابة طول ما الوقت شغال
function where(g) {
  if (!g) return { k: 'closed' };
  if (!g.start) return { k: 'lobby' };
  const t = Date.now() - g.start;
  if (t < 0) return { k: 'wait' };
  if (t >= END) return { k: 'end' };
  const i = Math.floor(t / STEP), [q, o, a, w] = Q[i];
  return t - i * STEP < T ? { k: 'q', i, q, o } : { k: 'r', i, q, o, a, w };
}
async function top(g, pid) {
  const [l] = await redis(['ZRANGE', 's:' + g.id, 0, 9, 'REV', 'WITHSCORES']);
  const ids = l.filter((_, i) => i % 2 === 0);
  const names = ids.length ? (await redis(['HMGET', 'n:' + g.id, ...ids]))[0] : [];
  return ids.map((id, i) => ({ n: names[i] || '؟', s: Math.floor(+l[i * 2 + 1]), me: !!pid && id === pid }));
}
const pts = v => { if (!v) return null; const [c, p] = v.split(':'); return { c: +c, p: +p }; };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = (o, c = 200) => res.status(c).json({ ...o, now: Date.now(), T, G, N: Q.length });
  if (!URL_ || !TOKEN) return out({ ready: false, redis: false, pin: true });
  try {
    /* ---------- الطلبة ---------- */
    if (req.method === 'GET') {
      const g = await state(), at = where(g), pid = String(req.query.pid || '').slice(0, 40);
      const o = { ready: true, redis: true, pin: true, game: g, at };
      if (!g) return out(o);
      const [count, name] = await redis(['HLEN', 'n:' + g.id], ['HGET', 'n:' + g.id, pid || '-']);
      o.count = count; o.joined = !!name;
      if (name && (at.k === 'r' || at.k === 'end')) {
        const mine = at.k === 'r' ? ['HGET', 'a:' + g.id + ':' + at.i, pid] : ['HGET', 'r:' + g.id, pid];
        const [sc, rk, m] = await redis(['ZSCORE', 's:' + g.id, pid], ['ZREVRANK', 's:' + g.id, pid], mine);
        o.score = Math.floor(+sc || 0); o.rank = rk === null ? null : rk + 1;
        if (at.k === 'r') o.mine = pts(m);
        else { o.right = +m || 0; o.top = await top(g, pid); }
      }
      return out(o);
    }
    if (req.method !== 'POST') return out({ error: 'method' }, 405);
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

    if (b.do === 'join') {
      const g = await state(), name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      if (!g) return out({ error: 'closed' }, 409);
      if (!name) return out({ error: 'name' }, 400);
      const pid = rid();
      await redis(['HSET', 'n:' + g.id, pid, name], ['ZADD', 's:' + g.id, 0, pid], ['EXPIRE', 'n:' + g.id, TTL], ['EXPIRE', 's:' + g.id, TTL]);
      return out({ pid, game: g });
    }
    if (b.do === 'answer') {
      const at = Date.now(), g = await state(), i = b.i | 0, c = b.c | 0, pid = String(b.pid || '').slice(0, 40);
      if (!g || !g.start || g.id !== b.id || i < 0 || i >= Q.length || c < 0 || c > 3) return out({ error: 'closed' }, 409);
      const el = at - (g.start + i * STEP);
      if (el < 0 || el > T + 800) return out({ error: 'late' }, 409);
      const [known] = await redis(['HEXISTS', 'n:' + g.id, pid]);
      if (!known) return out({ error: 'player' }, 403);
      const left = Math.max(0, T - el), p = c === Q[i][2] ? 50 + Math.round(50 * left / T) : 0;
      const [first] = await redis(['HSETNX', 'a:' + g.id + ':' + i, pid, c + ':' + p + ':' + Math.min(el, T)], ['EXPIRE', 'a:' + g.id + ':' + i, TTL]);
      if (!first) return out({ ok: 1 });
      // الكسر الصغير بيفصل بين اتنين نقطهم متساوية
      if (p) await redis(['ZINCRBY', 's:' + g.id, p + left / 1e7, pid], ['HINCRBY', 'r:' + g.id, pid, 1], ['EXPIRE', 'r:' + g.id, TTL]);
      return out({ ok: 1 }); // من غير ما نقوله صح ولا غلط قبل ما الوقت يخلص
    }

    /* ---------- ياسين ---------- */
    if (b.do === 'login') {
      const [n] = await redis(['GET', 'badpin']);
      if (+n >= 20) return out({ error: 'wait' }, 429);
      if (!goodPin(b.pin)) { await redis(['INCR', 'badpin'], ['EXPIRE', 'badpin', 300]); return out({ error: 'pin' }, 403); }
      const key = rid(24);
      await redis(['SET', 'key:' + key, '1', 'EX', TTL * 3]);
      if (!await state()) await redis(['SET', 'game', JSON.stringify({ id: rid(), start: 0 }), 'EX', TTL * 3]);
      return out({ key });
    }
    const key = String(b.key || '');
    if (!/^[0-9a-f]{48}$/.test(key) || !(await redis(['GET', 'key:' + key]))[0]) return out({ error: 'login' }, 401);
    let g = await state();
    if (b.do === 'new') g = { id: rid(), start: 0 };
    if (b.do === 'start' && g && !g.start) g.start = Date.now() + 5000;
    if (b.do === 'new' || b.do === 'start') { if (g) await redis(['SET', 'game', JSON.stringify(g), 'EX', TTL * 3]); }
    if (b.do === 'kick' && g) { const p = String(b.pid || ''); await redis(['HDEL', 'n:' + g.id, p], ['ZREM', 's:' + g.id, p]); }
    if (b.do === 'stop' && g && g.start) { g.start = Date.now() - END - 1; await redis(['SET', 'game', JSON.stringify(g), 'EX', TTL * 3]); }
    const at = where(g), o = { game: g, at };
    if (b.bank) o.bank = Q;
    if (g && b.full) { // لوحة ياسين: كل الأسامي والنقط، وإجابات الأسئلة اللي طلبها
      const qs = (Array.isArray(b.qs) ? b.qs : []).map(Number).filter(i => i >= 0 && i < Q.length).slice(0, 20);
      const [n, z, ...as] = await redis(['HGETALL', 'n:' + g.id], ['ZRANGE', 's:' + g.id, 0, -1, 'REV', 'WITHSCORES'], ...qs.map(i => ['HGETALL', 'a:' + g.id + ':' + i]));
      o.names = {}; for (let i = 0; i < n.length; i += 2) o.names[n[i]] = n[i + 1];
      o.score = []; for (let i = 0; i < z.length; i += 2) o.score.push([z[i], Math.floor(+z[i + 1])]);
      o.ans = {}; qs.forEach((q, k) => { const a = as[k], l = []; for (let i = 0; i < a.length; i += 2) { const [c, p, el] = a[i + 1].split(':').map(Number); l.push([a[i], c, p, el]); } o.ans[q] = l; });
      o.count = n.length / 2;
    } else if (g) {
      if (at.k === 'lobby') { const [a] = await redis(['HGETALL', 'n:' + g.id]); o.people = []; for (let i = 0; i < a.length; i += 2) o.people.push([a[i], a[i + 1]]); o.count = o.people.length; }
      else { const [c] = await redis(['HLEN', 'n:' + g.id]); o.count = c; }
      if (at.k === 'r' || at.k === 'end') o.top = await top(g);
    }
    return out(o);
  } catch (e) { console.error(e); return out({ error: 'server' }, 500); }
};
