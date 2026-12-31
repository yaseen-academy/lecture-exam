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
  '2KfZitivIDE3KSJdLFsi2YPYqtio2Kog2YTZhNmAIEFJOiDCq9in2YPYqtio2YTZiiDYudmGINin2YTYqtmE2YjYq8K72Iwg2YjYsdis2LnZhN',
  'mDINmD2YTYp9mFINi52KfZhSDZhdin2YTZiNi0INmE2KfYstmF2KkuINij2K3Ys9mGINiq2LnYr9mK2YTYnyIsWyLYo9mD2KrYqCDZhtmB2LMg',
  '2KfZhNiz2KTYp9mEINio2KfZhNil2YbYrNmE2YrYstmKIiwi2KPZgtmI2YTZhyDCq9in2YPYqtioINij2K3Ys9mGINmF2YYg2YPYr9mHwrsiLC',
  'LYo9mC2YjZhNmHINij2YbYpyDZhdmK2YYg2YjYudin2YrYsiDYpdmK2Ycg2YjYqNij2Yog2LTZg9mEIiwi2KPYt9mE2Kgg2KXYrNin2KjYqSDY',
  'o9i32YjZhCJdLDIsItmD2YQg2YXYpyDYqtit2K/YryDYp9mE2K/ZiNixINmI2KfZhNiz2YrYp9mCINmI2KfZhNmF2YfZhdipINmI2KfZhNi02Y',
  'PZhCDZiNin2YTZhdi12KfYr9ix2Iwg2KfZhNil2KzYp9io2Kkg2KrZgtix2Kgg2YXZhiDYp9mE2YTZiiDZgdmKINiv2YXYp9i62YMuICjYs9mE',
  '2KfZitivIDE0INmIMTUpIl0sWyLYp9mE2K/Zg9iq2YjYsSDYqNi52KrZhNmDIDgg2YXZhNmB2KfYqiBQREbYjCDZiNi52KfZitiyINiq2LPYo9',
  'mE2YfYpyDZiNiq2KfYrtivINil2KzYp9io2KfYqiDZhdmG2YfYpyDZh9mKINio2LMuINiq2LPYqtiu2K/ZhSDYpdmK2YfYnyIsWyJHZW1pbmkg',
  'Tm90ZWJvb2siLCJQZXJwbGV4aXR5IiwiQ29uc2Vuc3VzIiwiUmVzZWFyY2hSYWJiaXQiXSwwLCLYqNiq2LHZgdi5INmF2YTZgdin2KrZgyDYud',
  'mE2YkgR2VtaW5pIE5vdGVib29rINmI2KrYs9ij2YTZh9inLiDYr9mHINin2YTZhNmKINmD2KfZhiDYp9iz2YXZhyBOb3RlYm9va0xNLiAo2LPZ',
  'hNin2YrYryAxMCkiXSxbIti32YTYqNiqINmF2YYgQ2hhdEdQVCDYr9ix2KfYs9ip2Iwg2YHZg9iq2Kgg2LnZhtmI2KfZhiDZiNmF2KzZhNipIN',
  'mI2LPZhtipINmIIERPSS4g2KfZhNmAIERPSSDZhdinINmB2KrYrdi02Iwg2YjYp9mE2LnZhtmI2KfZhiDZhdin2YTZiNi0INij2KvYsSDZgdmK',
  'IEdvb2dsZSBTY2hvbGFyLiDYpdmK2Ycg2KfZhNmE2Yog2K3YtdmEINi62KfZhNio2YvYp9ifIixbItin2YTYr9ix2KfYs9ipINmF2K3Yqtin2K',
  'zYqSDYp9i02KrYsdin2YMg2YXYr9mB2YjYuSIsItij2YTZkdmBINmF2LHYrNi5INi02YPZhNmHINmF2YLZhti5Iiwi2KfZhNmF2KzZhNipINi6',
  '2YrYsdiqINin2LPZhdmH2KciLCLYp9mE2YAgRE9JINio2YrZgdiq2K0g2YXZhiDYrNmI2Ycg2KfZhNis2KfZhdi52Kkg2KjYsyJdLDEsItiv2Y',
  'cg2KfYs9mF2YcgSGFsbHVjaW5hdGlvbjog2YXYudmE2YjZhdipINi02YPZhNmH2Kcg2YXZgtmG2Lkg2YjZhdi0INit2YLZitmC2YrYqS4gKNiz',
  '2YTYp9mK2K8gNikiXSxbItis2YXYudiqIDQwINmF2LHYrNi52Iwg2YjYudin2YrYsiDYqtmG2LjZhdmH2YUg2YjYqti32YTYuSDZgtin2YrZhd',
  'ipINin2YTZhdix2KfYrNi5INmB2Yog2KLYrtixINin2YTYqNit2KsuINij2YbYs9ioINij2K/Yp9ip2J8iLFsiUGVycGxleGl0eSIsIlpvdGVy',
  'byIsIkNvbnNlbnN1cyIsIkVsaWNpdCJdLDEsIlpvdGVybyDYtNi62YTYp9mG2KrZhyDYqtmG2LjZitmFINin2YTZhdix2KfYrNi5INmI2YPYqt',
  'in2KjYqtmH2KcuICjYs9mE2KfZitivIDEwKSJdLFsi2KPZhtmH2Yog2LTYutmE2KfZhtipINmF2YYg2K/ZiNmEINmF2Kcg2YrZhtmB2LnYtCDY',
  'qtiz2YrYqNmH2Kcg2YTZhNmAIEFJ2J8iLFsi2KrYsdis2YXYqSDZhdmE2K7YtSDYqNit2KsiLCLYp9mC2KrYsdin2K0g2LnZhtin2YjZitmGIi',
  'wi2LjYqNi3INi12YrYp9i62Kkg2YHZgtix2KkiLCLYp9mE2K3Zg9mFINil2YYg2KfZhNiq2KzYsdio2Kkg2KPYrtmE2KfZgtmK2KkiXSwzLCLY',
  'p9mE2K3Zg9mFINin2YTYo9iu2YTYp9mC2Yog2YjYqtit2YXZhCDYp9mE2YXYs9ik2YjZhNmK2Kkg2LTYutmEINin2YTYqNin2K3Yqy4g2KfZhN',
  'iq2LHYrNmF2Kkg2YjYp9mE2LXZitin2LrYqSDZiNin2YTYp9mC2KrYsdin2K3Yp9iqINmH2Ygg2LPYsdmK2Lkg2YHZitmH2KcuICjYs9mE2KfZ',
  'itivIDUpIl0sWyLZgdiq2K3YqiDYp9mE2YAgRE9JINmI2YTZgtmK2Kog2KfZhNmF2LHYrNi5INmF2YjYrNmI2K/YjCDZiNin2YTZhdik2YTZgS',
  'DZiNin2YTZhdis2YTYqSDZiNin2YTYs9mG2Kkg2YXYuNio2YjYt9mK2YYuINmB2KfYttmEINil2YrZhyDZgtio2YQg2YXYpyDYqtit2LfZhyDZ',
  'gdmKINio2K3Yq9mD2J8iLFsi2KPYqtij2YPYryDYpdmGINin2YTZhdis2YTYqSDZhdi02YfZiNix2KkiLCLYo9iz2KPZhCDYp9mE2YAgQUkg2Y',
  'TZiCDYp9mE2YXYsdis2Lkg2YXZhtin2LPYqCIsItij2YLYsdinINin2YTYrNiy2KEg2KfZhNmE2Yog2YfYs9iq2LTZh9ivINio2YrZhyIsItmI',
  '2YTYpyDYrdin2KzYqdiMINmD2K/ZhyDYqtmF2KfZhSJdLDIsItin2YTYrti32YjYqSDYp9mE2KrYp9mE2KrYqTog2YfZiCDZgdi52YTZi9inIN',
  'io2YrZgtmI2YQg2KfZhNmD2YTYp9mFINiv2YfYnyDZiNiv2Yog2YXYrdiv2LQg2YfZiti52YXZhNmH2Kcg2LrZitix2YMuICjYs9mE2KfZitiv',
  'IDgpIl0sWyLZhdi52KfZgyAxNSDYr9ix2KfYs9ip2Iwg2YjYudin2YrYsiDYrNiv2YjZhCDZiNin2K3YryDZitmC2KfYsdmGINi52K/YryDYp9',
  'mE2YXYtNin2LHZg9mK2YYg2YjYp9mE2YbYqtmK2KzYqSDZgdmKINmD2YQg2K/Ysdin2LPYqS4g2KPZhtiz2Kgg2KPYr9in2KnYnyIsWyJFbGlj',
  'aXQiLCJab3Rlcm8iLCJQZXJwbGV4aXR5IiwiUmVzZWFyY2hSYWJiaXQiXSwwLCJFbGljaXQg2YXYudmF2YjZhCDZhNmF2YLYp9ix2YbYqSDYr9',
  'ix2KfYs9in2Kog2YPYqtmK2LEg2YHZiiDYrNiv2YjZhC4g2YjYqNi52K/Zh9inINix2KfYrNi5INin2YTYo9ix2YLYp9mFINmF2YYg2KfZhNiv',
  '2LHYp9iz2KfYqiDZhtmB2LPZh9inLiAo2LPZhNin2YrYryA5KSJdLFsi2YXYudin2YMg2KfYs9iq2KjZitin2YYg2YHZitmHINij2LPYp9mF2Y',
  'og2YjYo9ix2YLYp9mFINiq2YTZitmB2YjZhtin2Kog2KfZhNmF2LTYp9ix2YPZitmG2Iwg2YjYudin2YrYsiDYp9mE2YAgQUkg2YrZhNiu2LXZ',
  'hy4g2KrYudmF2YQg2KXZitmHINin2YTYo9mI2YTYnyIsWyLYotiu2K8g2KXYsNmG2YfZhSDZiNij2K7ZgdmKINmH2YjZitiq2YfZhSIsItij2L',
  'HZgdi52Ycg2YjYo9mF2LPYrSDYp9mE2YXYrdin2K/Yq9ipINio2LnYr9mH2KciLCLYo9mC2YjZhCDZhNmE2YAgQUkg2KXZhiDYp9mE2YXZhNmB',
  'INiz2LHZiiIsItij2LHZgdi52Ycg2YXZhiDYrdiz2KfYqCDYrNiv2YrYryJdLDAsItio2YrYp9mG2KfYqiDYp9mE2YbYp9izINmF2Kcg2KrYqt',
  'ix2YHYudi0INmF2YYg2LrZitixINil2LDZhiDZiNmF2YYg2LrZitixINil2K7Zgdin2KEg2KfZhNmH2YjZitipLiAo2LPZhNin2YrYryAxNyki',
  'XSxbItiy2YXZitmE2YMg2YPYqtioINmE2YTZgCBBSTogwqvYpdmG2Kog2YXYs9in2LnYryDYqNin2K3Yqy4g2KPZhtinINi32KfZhNioINi12Y',
  'rYr9mE2KkuINmC2KfYsdmGIDMg2K/Ysdin2LPYp9iqINi52YYg2KfZhNiz2YPYsdiMINmB2Yog2KzYr9mI2YTCuy4g2KPZhtmH2Yog2KzYstih',
  'INmG2KfZgti1INmF2YYg2KfZhNiu2YXYs9ip2J8iLFsi2KfZhNiv2YjYsSIsItin2YTYs9mK2KfZgiIsItin2YTYtNmD2YQiLCLYp9mE2YXYtd',
  'in2K/YsSJdLDMsItmF2Kcg2YLYp9mE2YjYtCDZiti52KrZhdivINi52YTZiSDYpdmK2YfYjCDZiNmE2Kcg2YrYudmF2YQg2KXZitmHINmE2Ygg',
  '2YXYtCDZhdiq2KPZg9ivLiDZg9in2YYg2YTYp9iy2YUg2YrYt9mE2KggRE9JINmE2YPZhCDYr9ix2KfYs9ipLiAo2LPZhNin2YrYryAxNCkiXS',
  'xbIti02LrZhNmDINmD2YTZhyDYudmE2Ykg2K7Yr9mF2KfYqiBHb29nbGXYjCDZiNi52KfZitiyINmF2LPYp9i52K8g2YXZhiDYp9mE2KrZhNin',
  '2KrYqSDYp9mE2YPYqNin2LEg2YrZg9mI2YYg2YXYsdio2YjYtyDYqNmK2YfYpy4g2KrYrtiq2KfYsSDZhdmK2YbYnyIsWyJDaGF0R1BUIiwiQ2',
  'xhdWRlIiwiR2VtaW5pIiwi2KfZhNiq2YTYp9iq2Kkg2LLZiiDYqNi52LYiXSwyLCJHZW1pbmkg2YXZhiBHb29nbGXYjCDZiNmF2LnYsdmI2YEg',
  '2KjYp9mE2LHYqNi3INio2K7Yr9mF2KfYqtmH2KcuICjYs9mE2KfZitivIDE4KSJdLFsi2YHZiiDYp9iu2KrYqNin2LEg2K3Yr9mK2KvYjCDZhd',
  'mI2K/ZitmE2KfYqiDYrNiv2YrYr9ipINmG2LPYqNipINin2YTZhdix2KfYrNi5INin2YTZhdmB2KjYsdmD2Kkg2LnZhtiv2YfYpyDZg9in2YbY',
  'qiDZhdmGIDAlINmE2YAgNCUuINiq2LnZhdmEINil2YrZhyDYqNin2YTZhdi52YTZiNmF2Kkg2K/ZitifIixbItij2KjYt9mEINij2LHYp9is2L',
  'kg2KfZhNmF2LHYp9is2LkiLCLYo9ix2KfYrNi5INio2LHYttmH2Iwg2YTYo9mGINin2YTYp9iu2KrYqNin2LEg2YXYpyDZgtin2LPYtCDYp9mE',
  '2YXYsdis2Lkg2KjZitmC2YjZhCDYpdmK2YciLCLYo9ix2KfYrNi5INmE2Ygg2KfZhNio2K3YqyDZg9io2YrYsSDYqNizIiwi2KPYs9iq2K7Yr9',
  'mFINin2YTZhdmI2K/ZitmE2KfYqiDYp9mE2YLYr9mK2YXYqSJdLDEsItin2YTYp9iu2KrYqNin2LEg2YPYp9mGINi12LrZitix2Iwg2YjYtNin',
  '2YEg2KfZhNmF2LHYrNi5INmF2YjYrNmI2K8g2YjZhNinINmE2KMg2KjYsy4g2YXZhdmD2YYg2YrZg9mI2YYg2YXZiNis2YjYryDZiNio2YrZgt',
  'mI2YQg2YPZhNin2YUg2KrYp9mG2YouICjYs9mE2KfZitivIDcpIl0sWyLZhdmI2LbZiNi5INij2YjZhCDZhdix2Kkg2KrYs9mF2Lkg2LnZhtmH',
  '2Iwg2YjYudin2YrYsiDZhti42LHYqSDYs9ix2YrYudipINi52YTZitmHINmI2YXYudin2YfYpyDZhdi12KfYr9ixINmF2YYg2KfZhNmI2YrYqC',
  '4g2KrYqNiv2KMg2KjYpdmK2YfYnyIsWyJQZXJwbGV4aXR5IiwiWm90ZXJvIiwiUmVzZWFyY2hSYWJiaXQiLCJHZW1pbmkgTm90ZWJvb2siXSww',
  'LCJQZXJwbGV4aXR5INio2YrYr9mK2YMg2KXYrNin2KjYqSDYs9ix2YrYudipINmI2YXYudin2YfYpyDZhdi12KfYr9ixINmF2YYg2KfZhNmI2Y',
  'rYqC4g2YjYqNi52K/Zh9inINin2K/YrtmEINi52YTZiSDYp9mE2K/Ysdin2LPYp9iqINmG2YHYs9mH2KcuICjYs9mE2KfZitivIDkpIl0sWyLZ',
  'hdit2KrYp9isIDEwMCDYsdivINi52YTZiSDYp9mE2KfYs9iq2KjZitin2YYg2YjZhdi52KfZgyA2MCDYqNizLiDYtdin2K3YqNmDINmC2KfZhN',
  'mDOiDCq9iu2YTZiiDYp9mE2YAgQUkg2YrZg9iq2Kgg2KfZhNio2KfZgtmKwrsuINiq2LHYryDYqNil2YrZh9ifIixbItmF2KfYtNmK2Iwg2YTZ',
  'iCDYtNio2Ycg2KfZhNix2K/ZiNivINin2YTYrdmC2YrZgtmK2KkiLCLZhdin2LTZitiMINmE2Ygg2YfZg9iq2Kgg2KXZhtmKINin2LPYqtiu2K',
  '/ZhdiqIEFJIiwi2YXYp9i02YrYjCDZhNmIINij2YLZhCDZhdmGINmG2LUg2KfZhNix2K/ZiNivIiwi2YTYo9iMINiv2Ycg2KrYstmI2YrYsSDY',
  'qNmK2KfZhtin2KoiXSwzLCLYsdiv2YjYryDZhdij2YTZgdipINmF2YPYp9mGINmG2KfYsyDYrdmC2YrZgtmK2Kkg2KrYqNmC2Ykg2KrYstmI2Y',
  'rYsdiMINit2KrZiSDZhNmIINmI2KfYrdivINio2LMuINin2YPYqtioINil2YYg2YXYudin2YMgNjAuICjYs9mE2KfZitivIDE3KSJdLFsi2YTZ',
  'gtmK2Kog2KjYrdirINmF2YXYqtin2LIg2YHZiiDZhdmI2LbZiNi52YPYjCDZiNi52KfZitiyINiq2YjYtdmEINmE2KPYqNit2KfYqyDYqtin2Y',
  'bZitipINmF2LHYqtio2LfYqSDYqNmK2YcuINiq2KjYr9ijINio2KXZitmH2J8iLFsiWm90ZXJvIiwiUmVzZWFyY2hSYWJiaXQiLCJHZW1pbmkg',
  'Tm90ZWJvb2siLCJHcmFtbWFybHkiXSwxLCLYqtiv2YogUmVzZWFyY2hSYWJiaXQg2KfZhNio2K3YqyDYp9mE2YTZiiDYudmG2K/Zg9iMINmI2Y',
  'fZiCDZitmI2LHZitmDINin2YTYo9io2K3Yp9irINin2YTZhdix2KrYqNi32Kkg2KjZitmHLiAo2LPZhNin2YrYryAxMCkiXSxbItin2YTZgCBB',
  'SSDZg9iq2KjZhNmDINmD2YjYryDZitit2YTZhCDYqNmK2KfZhtin2Kog2KjYrdir2YPYjCDZiNin2YTZhtiq2YrYrNipINi32YTYudiqINiy2Y',
  'og2YXYpyDZg9mG2Kog2LnYp9mK2LIuINin2YTYrti32YjYqSDYp9mE2KzYp9mK2KnYnyIsWyLYo9mD2KrYqCDYp9mE2YbYqtmK2KzYqSDZgdmK',
  'INin2YTYqNit2Ksg2LnZhNmJINi32YjZhCIsItij2LPYo9mE2Ycg2YfZiCDZhdiq2KPZg9ivINmI2YTYpyDZhNijIiwi2KPYrtiq2KjYsSDYp9',
  'mE2YPZiNivINmI2KPZgdiz2LEg2KfZhNmG2KrZitis2Kkg2KjZhtmB2LPZiiIsItij2K7ZhNmKIEFJINiq2KfZhtmKINmK2YPYqtioINin2YTY',
  'rtmE2KfYtdipIl0sMiwi2YfZiCDZitmD2KrYqCDYp9mE2YPZiNiv2Iwg2YjYpdmG2Kog2KrYrtiq2KjYsdmHINmI2KrZgdiz2LEg2KfZhNmG2K',
  'rZitis2KkuINil2YbZh9inINi52KzYqNiq2YMg2YXYtCDZhdi52YbYp9mHINil2YbZh9inINi12K0uICjYs9mE2KfZitivIDQpIl0sWyLYs9ij',
  '2YTYqiAzINij2K/ZiNin2Kog2YbZgdizINin2YTYs9ik2KfZhCDYp9mE2KjYrdir2YouINij2YbZh9mKINil2KzYp9io2Kkg2KrYq9mCINmB2Y',
  'rZh9inINij2YPYqtix2J8iLFsi2YXYsdin2KzYudmH2Kcg2KjYqtmB2KrYrdiMINmI2YLYp9mE2Kog2KXZitmHINin2YTZhNmKINmF2LQg2YXY',
  'qtij2YPYr9ipINmF2YbZhyIsIti32YjZitmE2Kkg2YjZhdmG2LjZhdip2Iwg2YjZhdmB2YrZh9in2LQg2YXYsdin2KzYuSIsItmI2KfYq9mC2K',
  'kg2KzYr9mL2KfYjCDZiNmC2KfZhNiqIMKr2KfZhNiv2LHYp9iz2KfYqiDYo9ir2KjYqtiqwrsiLCLZgdmK2YfYpyAxMCDZhdix2KfYrNi52Iwg',
  '2YjZhdmB2YrYtCDZiNin2K3YryDYqNmK2YHYqtitIl0sMCwi2KjZhtit2YPZhSDYqNin2YTZhdix2KfYrNi5INmI2KfZhNij2YXYp9mG2KnYjC',
  'DZhdi0INio2KfZhNi32YjZhCDZiNmE2Kcg2KjYp9mE2KvZgtipLiDZiNiv2Yog2YbZgdizINi32LHZitmC2Kkg2KrYrdmD2YrZhSDYp9mE2YXZ',
  'iNin2KzZh9ipLiAo2LPZhNin2YrYryAxOSkiXV0='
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
// لو مفيش امتحان مفتوح بيفتح واحد جديد فاضي، والبداية من لوحة ياسين بس
const state = async () => {
  const [, s] = await redis(['SET', 'exam', JSON.stringify({ id: rid(), start: 0 }), 'EX', TTL * 3, 'NX'], ['GET', 'exam']);
  return s ? JSON.parse(s) : null;
};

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
      if (!await state()) await redis(['SET', 'exam', JSON.stringify({ id: rid(), start: 0 }), 'EX', TTL * 3]);
      return out({ key });
    }
    const key = String(b.key || '');
    if (!/^[0-9a-f]{48}$/.test(key) || !(await redis(['GET', 'key:' + key]))[0]) return out({ error: 'login' }, 401);
    let g = await state();
    if (b.do === 'new') g = { id: rid(), start: 0 };
    if (b.do === 'start' && g && !g.start) g.start = Date.now() + 5000;
    if (b.do === 'new' || b.do === 'start') { if (g) await redis(['SET', 'exam', JSON.stringify(g), 'EX', TTL * 3]); }
    if (b.do === 'kick' && g) { const p = String(b.pid || ''); await redis(['HDEL', 'n:' + g.id, p], ['ZREM', 's:' + g.id, p]); }
    if (b.do === 'stop' && g && g.start) { g.start = Date.now() - END - 1; await redis(['SET', 'exam', JSON.stringify(g), 'EX', TTL * 3]); }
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
