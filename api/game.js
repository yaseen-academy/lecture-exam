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
  'W1siV2h5IGNhbiBBSSBzb3VuZCBjb21wbGV0ZWx5IHN1cmUgYW5kIHN0aWxsIGJlIHdyb25nPyIsWyJCZWNhdXNlIHlvdXIgaW50ZXJuZXQgaX',
  'Mgc2xvdyIsIkl0IGd1ZXNzZXMgd29yZHMgdGhhdCBmaXQsIHdpdGhvdXQga25vd2luZyB3aGF04oCZcyB0cnVlIiwiQmVjYXVzZSB5b3UgZGlk',
  'buKAmXQgYXNrIGluIEVuZ2xpc2giLCJJdCBoaWRlcyB0aGUgcmlnaHQgYW5zd2VyIGZyb20geW91Il0sMSwiSXQgZ3Vlc3NlcyBvbmUgd29yZC',
  'BhZnRlciBhbm90aGVyLCBzbyByaWdodCBhbmQgd3JvbmcgYW5zd2VycyBzb3VuZCB0aGUgc2FtZS4gKFNsaWRlIDMpIl0sWyJZb3UgaGF2ZSBv',
  'bmUgY2xlYXIgcXVlc3Rpb246IOKAnERvZXMgY29mZmVlIGFmZmVjdCBzbGVlcD/igJ0gWW91IHdhbnQgdG8ga25vdyB3aGF0IHB1Ymxpc2hlZC',
  'BzdHVkaWVzIHNheS4gV2hpY2ggdG9vbCBkbyB5b3Ugb3Blbj8iLFsiWm90ZXJvIiwiUmVzZWFyY2hSYWJiaXQiLCJDb25zZW5zdXMiLCJHZW1p',
  'bmkgTm90ZWJvb2siXSwyLCJDb25zZW5zdXMgc2VhcmNoZXMgcHVibGlzaGVkIHBhcGVycyBhbmQgdGVsbHMgeW91IHdoYXQgdGhleSBzYXkgYW',
  'JvdXQgb25lIHF1ZXN0aW9uLiAoU2xpZGUgOSkiXSxbIkFJIHN1Z2dlc3RlZCAxMCBpZGVhcyBmb3IgeW91ciBncmFkdWF0aW9uIHByb2plY3Qg',
  'YW5kIHlvdSBsb3ZlIG9uZSBvZiB0aGVtLiBXaGF04oCZcyBuZXh0PyIsWyJDaGVjayB0aGF0IG5vYm9keSBoYXMgZG9uZSBpdCBiZWZvcmUiLC',
  'JTdGFydCB3cml0aW5nIHRoZSBpbnRyb2R1Y3Rpb24iLCJBc2sgdGhlIEFJIGlmIGl04oCZcyBhIGdvb2QgaWRlYSIsIkxldCB0aGUgQUkgd3Jp',
  'dGUgdGhlIHdob2xlIHBsYW4iXSwwLCJJdCBzdWdnZXN0cy4gWW91IGNob29zZSwgYW5kIHlvdSBjaGVjayB0aGUgaWRlYSBpcyBuZXcuIChTbG',
  'lkZSA0KSJdLFsiQSByZXNlYXJjaGVyIHdyb3RlIGhlciBvd24gcGFwZXIgYW5kIG9ubHkgdXNlZCBDaGF0R1BUIHRvIGZpeCB0aGUgbGFuZ3Vh',
  'Z2UuIFdoYXQgc2hvdWxkIHNoZSBkbyBiZWZvcmUgcHVibGlzaGluZz8iLFsiTGlzdCBDaGF0R1BUIGFzIGEgY28tYXV0aG9yIiwiU2F5IG5vdG',
  'hpbmcsIHRoZSBpZGVhcyBhcmUgaGVycyIsIlJld3JpdGUgdGhlIHBhcGVyIHdpdGhvdXQgaXQiLCJOYW1lIHRoZSB0b29sIGFuZCBzYXkgd2hh',
  'dCBzaGUgdXNlZCBpdCBmb3IiXSwzLCJBSSBjYW7igJl0IGJlIGFuIGF1dGhvciBiZWNhdXNlIGl0IGNhbuKAmXQgdGFrZSByZXNwb25zaWJpbG',
  'l0eSwgYnV0IHlvdSBzdGlsbCBoYXZlIHRvIHNheSB5b3UgdXNlZCBpdC4gKFNsaWRlIDE3KSJdLFsiWW91IHR5cGVkIOKAnFdyaXRlIGFib3V0',
  'IHBvbGx1dGlvbuKAnSBhbmQgZ290IGEgYm9yaW5nLCBnZW5lcmFsIGFuc3dlci4gV2hhdOKAmXMgdGhlIGJlc3QgZml4PyIsWyJBc2sgdGhlIH',
  'NhbWUgdGhpbmcgaW4gYW5vdGhlciBsYW5ndWFnZSIsIlR5cGUg4oCcd3JpdGUgaXQgYmV0dGVy4oCdIiwiU2F5IHdobyB5b3UgYXJlLCB3aGF0',
  'IHlvdSB3YW50IGFuZCBpbiB3aGF0IGZvcm1hdCIsIkFzayBmb3IgYSBsb25nZXIgYW5zd2VyIl0sMiwiR2l2ZSBpdCB0aGUgcm9sZSwgY29udG',
  'V4dCwgdGFzaywgZm9ybWF0IGFuZCBzb3VyY2VzLCBhbmQgdGhlIGFuc3dlciBnZXRzIGNsb3NlciB0byB3aGF0IHlvdSBuZWVkLiAoU2xpZGVz',
  'IDE0IGFuZCAxNSkiXSxbIllvdXIgcHJvZmVzc29yIHNlbnQgeW91IDggUERGcy4gWW91IHdhbnQgYW5zd2VycyB0aGF0IGNvbWUgb25seSBmcm',
  '9tIHRob3NlIGZpbGVzLiBXaGF0IGRvIHlvdSB1c2U/IixbIkdlbWluaSBOb3RlYm9vayIsIlBlcnBsZXhpdHkiLCJDb25zZW5zdXMiLCJSZXNl',
  'YXJjaFJhYmJpdCJdLDAsIllvdSB1cGxvYWQgeW91ciBmaWxlcyB0byBHZW1pbmkgTm90ZWJvb2sgYW5kIGFzayBhYm91dCB0aGVtLiBJdCB1c2',
  'VkIHRvIGJlIGNhbGxlZCBOb3RlYm9va0xNLiAoU2xpZGUgMTApIl0sWyJDaGF0R1BUIGdhdmUgeW91IGEgc3R1ZHkgd2l0aCBhIHRpdGxlLCBq',
  'b3VybmFsLCB5ZWFyIGFuZCBET0kuIFRoZSBET0kgd29u4oCZdCBvcGVuIGFuZCBHb29nbGUgU2Nob2xhciBjYW7igJl0IGZpbmQgdGhlIHRpdG',
  'xlLiBXaGF0IHByb2JhYmx5IGhhcHBlbmVkPyIsWyJZb3UgbmVlZCB0byBwYXkgdG8gc2VlIHRoZSBzdHVkeSIsIkl0IG1hZGUgdXAgYSByZWZl',
  'cmVuY2UgdGhhdCBsb29rcyByZWFsIiwiVGhlIGpvdXJuYWwgY2hhbmdlZCBpdHMgbmFtZSIsIkRPSXMgb25seSBvcGVuIG9uIGNhbXB1cyJdLD',
  'EsIlRoYXTigJlzIGNhbGxlZCBoYWxsdWNpbmF0aW9uOiBpdCBtYWtlcyB0aGluZ3MgdXAgYW5kIHNvdW5kcyBzdXJlLiAoU2xpZGUgNikiXSxb',
  'IllvdSBoYXZlIDQwIHJlZmVyZW5jZXMuIFlvdSB3YW50IHRvIG9yZ2FuaXNlIHRoZW0gYW5kIGdldCB0aGUgbGlzdCBmb3IgdGhlIGVuZCBvZi',
  'B5b3VyIHBhcGVyLiBXaGljaCB0b29sIGZpdHMgYmVzdD8iLFsiUGVycGxleGl0eSIsIlpvdGVybyIsIkNvbnNlbnN1cyIsIkVsaWNpdCJdLDEs',
  'IlpvdGVybyBrZWVwcyB5b3VyIHJlZmVyZW5jZXMgYW5kIHdyaXRlcyB0aGUgbGlzdCBmb3IgeW91LiAoU2xpZGUgMTApIl0sWyJXaGljaCBvZi',
  'B0aGVzZSBqb2JzIHNob3VsZCB5b3UgbmV2ZXIgbGVhdmUgdG8gQUk/IixbIlRyYW5zbGF0aW5nIGFuIGFic3RyYWN0IiwiU3VnZ2VzdGluZyB0',
  'aXRsZXMiLCJGaXhpbmcgdGhlIHdvcmRpbmcgb2YgYSBwYXJhZ3JhcGgiLCJEZWNpZGluZyBpZiB0aGUgZXhwZXJpbWVudCBpcyBldGhpY2FsIl',
  '0sMywiRXRoaWNzIGFuZCByZXNwb25zaWJpbGl0eSBhcmUgdGhlIHJlc2VhcmNoZXLigJlzIGpvYi4gQUkgaXMgZmFzdCBhdCB0aGUgb3RoZXIg',
  'dGhyZWUuIChTbGlkZSA1KSJdLFsiWW91IG9wZW5lZCB0aGUgRE9JLiBUaGUgcGFwZXIgZXhpc3RzLCBhbmQgdGhlIGF1dGhvciwgam91cm5hbC',
  'BhbmQgeWVhciBhcmUgYWxsIGNvcnJlY3QuIFdoYXTigJlzIGxlZnQgYmVmb3JlIHlvdSB1c2UgaXQ/IixbIkNoZWNrIHRoYXQgdGhlIGpvdXJu',
  'YWwgaXMgZmFtb3VzIiwiQXNrIHRoZSBBSSBpZiB0aGUgcmVmZXJlbmNlIGlzIHN1aXRhYmxlIiwiUmVhZCB0aGUgcGFydCB5b3UgYXJlIGdvaW',
  '5nIHRvIGNpdGUiLCJOb3RoaW5nLCBpdOKAmXMgcmVhZHkiXSwyLCJTdGVwIDM6IGRvZXMgaXQgcmVhbGx5IHNheSB0aGF0PyBZb3UgaGF2ZSB0',
  'byByZWFkIGl0IHRvIGtub3cuIChTbGlkZSA4KSJdLFsiWW91IGhhdmUgMTUgc3R1ZGllcyBhbmQgd2FudCBvbmUgdGFibGUgd2l0aCB0aGUgbn',
  'VtYmVyIG9mIHBlb3BsZSBhbmQgdGhlIHJlc3VsdCBvZiBlYWNoLiBXaGljaCB0b29sIGZpdHMgYmVzdD8iLFsiRWxpY2l0IiwiWm90ZXJvIiwi',
  'UGVycGxleGl0eSIsIlJlc2VhcmNoUmFiYml0Il0sMCwiRWxpY2l0IHB1dHMgbWFueSBzdHVkaWVzIGluIG9uZSB0YWJsZS4gVGhlbiBjaGVjay',
  'B0aGUgbnVtYmVycyBpbiB0aGUgcGFwZXJzIHRoZW1zZWx2ZXMuIChTbGlkZSA5KSJdLFsiWW91ciBzdXJ2ZXkgZmlsZSBoYXMgcGVvcGxl4oCZ',
  'cyBuYW1lcyBhbmQgcGhvbmUgbnVtYmVycywgYW5kIHlvdSB3YW50IEFJIHRvIHN1bW1hcmlzZSBpdC4gV2hhdCBjb21lcyBmaXJzdD8iLFsiR2',
  'V0IHRoZWlyIHBlcm1pc3Npb24gYW5kIHJlbW92ZSB0aGUgbmFtZXMgYW5kIG51bWJlcnMiLCJVcGxvYWQgaXQsIHRoZW4gZGVsZXRlIHRoZSBj',
  'aGF0IiwiVGVsbCB0aGUgQUkgdGhlIGZpbGUgaXMgcHJpdmF0ZSIsIlVwbG9hZCBpdCBmcm9tIGEgbmV3IGFjY291bnQiXSwwLCJEb27igJl0IH',
  'VwbG9hZCBwZW9wbGXigJlzIGRhdGEgd2l0aG91dCBwZXJtaXNzaW9uLCBhbmQgdGFrZSBvdXQgYW55dGhpbmcgdGhhdCBpZGVudGlmaWVzIHRo',
  'ZW0uIChTbGlkZSAxNykiXSxbIllvdXIgZnJpZW5kIHR5cGVkOiDigJxZb3UgYXJlIGEgcmVzZWFyY2ggYXNzaXN0YW50LiBJ4oCZbSBhIHBoYX',
  'JtYWN5IHN0dWRlbnQuIENvbXBhcmUgMyBzdHVkaWVzIG9uIGRpYWJldGVzLCBpbiBhIHRhYmxlLuKAnSBXaGljaCBvZiB0aGUgNSBwYXJ0cyBp',
  'cyBtaXNzaW5nPyIsWyJSb2xlIiwiQ29udGV4dCIsIkZvcm1hdCIsIlNvdXJjZXMiXSwzLCJIZSBkaWRu4oCZdCBzYXkgd2hhdCB0byBiYXNlIG',
  'l0IG9uLCBvciB3aGF0IHRvIGRvIHdoZW4gaXQgaXNu4oCZdCBzdXJlLiBIZSBzaG91bGQgYXNrIGZvciBhIERPSSBmb3IgZWFjaCBzdHVkeS4g',
  'KFNsaWRlIDE0KSJdLFsiQWxsIHlvdXIgd29yayBpcyBpbiBHb29nbGUgYXBwcywgYW5kIHlvdSB3YW50IG9uZSBvZiB0aGUgYmlnIHRocmVlIH',
  'RoYXQgd29ya3Mgd2l0aCB0aGVtLiBXaGljaCBvbmU/IixbIkNoYXRHUFQiLCJDbGF1ZGUiLCJHZW1pbmkiLCJUaGV54oCZcmUgYWxsIHRoZSBz',
  'YW1lIl0sMiwiR2VtaW5pIGlzIG1hZGUgYnkgR29vZ2xlIGFuZCBpcyBrbm93biBmb3Igd29ya2luZyB3aXRoIGl0cyBhcHBzLiAoU2xpZGUgMT',
  'gpIl0sWyJJbiBhIHJlY2VudCB0ZXN0LCBuZXcgbW9kZWxzIG1hZGUgdXAgYmV0d2VlbiAwJSBhbmQgNCUgb2YgdGhlaXIgcmVmZXJlbmNlcy4g',
  'V2hhdCBkbyB5b3UgZG8gd2l0aCB0aGF0PyIsWyJTdG9wIGNoZWNraW5nIHJlZmVyZW5jZXMiLCJLZWVwIGNoZWNraW5nLCB0aGUgdGVzdCBkaW',
  'Ru4oCZdCBsb29rIGF0IHdoYXQgdGhlIHBhcGVycyBzYXkiLCJDaGVjayBvbmx5IGZvciBiaWcgcHJvamVjdHMiLCJHbyBiYWNrIHRvIG9sZGVy',
  'IG1vZGVscyJdLDEsIkl0IHdhcyBhIHNtYWxsIHRlc3QsIGFuZCBpdCBvbmx5IGNoZWNrZWQgdGhhdCB0aGUgcGFwZXIgZXhpc3RzLiBBIHJlYW',
  'wgcGFwZXIgY2FuIHN0aWxsIHNheSBzb21ldGhpbmcgZWxzZS4gKFNsaWRlIDcpIl0sWyJZb3XigJl2ZSBuZXZlciBoZWFyZCBvZiB0aGlzIHRv',
  'cGljLCBhbmQgeW91IHdhbnQgYSBxdWljayBsb29rIGF0IGl0IHdpdGggc291cmNlcyBmcm9tIHRoZSB3ZWIuIFdoZXJlIGRvIHlvdSBzdGFydD',
  '8iLFsiUGVycGxleGl0eSIsIlpvdGVybyIsIlJlc2VhcmNoUmFiYml0IiwiR2VtaW5pIE5vdGVib29rIl0sMCwiUGVycGxleGl0eSBnaXZlcyB5',
  'b3UgYSBxdWljayBhbnN3ZXIgd2l0aCB3ZWIgc291cmNlcy4gQWZ0ZXIgdGhhdCwgZ28gdG8gdGhlIHN0dWRpZXMgdGhlbXNlbHZlcy4gKFNsaW',
  'RlIDkpIl0sWyJZb3UgbmVlZCAxMDAgc3VydmV5IGFuc3dlcnMgYW5kIHlvdSBoYXZlIDYwLiBBIGZyaWVuZCBzYXlzOiDigJxMZXQgQUkgd3Jp',
  'dGUgdGhlIHJlc3Qu4oCdIFdoYXQgZG8geW91IHNheT8iLFsiT0ssIGlmIHRoZXkgbG9vayBsaWtlIHRoZSByZWFsIG9uZXMiLCJPSywgaWYgSS',
  'B3cml0ZSB0aGF0IEkgdXNlZCBBSSIsIk9LLCBpZiBpdOKAmXMgbGVzcyB0aGFuIGhhbGYiLCJObywgdGhhdOKAmXMgZnJhdWQiXSwzLCJJbnZl',
  'bnRlZCBhbnN3ZXJzIGluIHBsYWNlIG9mIHJlYWwgcGVvcGxlIGFyZSBmcmF1ZCwgZXZlbiBpZiBpdOKAmXMganVzdCBvbmUuIFdyaXRlIHRoYX',
  'QgeW91IGhhdmUgNjAuIChTbGlkZSAxNykiXSxbIllvdSBmb3VuZCBhIGdyZWF0IHBhcGVyIG9uIHlvdXIgdG9waWMgYW5kIHdhbnQgb3RoZXIg',
  'cGFwZXJzIGNvbm5lY3RlZCB0byBpdC4gV2hlcmUgZG8geW91IHN0YXJ0PyIsWyJab3Rlcm8iLCJSZXNlYXJjaFJhYmJpdCIsIkdlbWluaSBOb3',
  'RlYm9vayIsIkdyYW1tYXJseSJdLDEsIllvdSBnaXZlIFJlc2VhcmNoUmFiYml0IG9uZSBwYXBlciBhbmQgaXQgc2hvd3MgeW91IHRoZSBvbmVz',
  'IGNvbm5lY3RlZCB0byBpdC4gKFNsaWRlIDEwKSJdLFsiQUkgd3JvdGUgY29kZSB0byBhbmFseXNlIHlvdXIgZGF0YSwgYW5kIHRoZSByZXN1bH',
  'QgaXMgZXhhY3RseSB3aGF0IHlvdSBob3BlZCBmb3IuIFdoYXTigJlzIG5leHQ/IixbIlB1dCB0aGUgcmVzdWx0IGluIHRoZSBwYXBlciByaWdo',
  'dCBhd2F5IiwiQXNrIHRoZSBBSSBpZiBpdOKAmXMgc3VyZSIsIlRlc3QgdGhlIGNvZGUgYW5kIGV4cGxhaW4gdGhlIHJlc3VsdCBteXNlbGYiLC',
  'JMZXQgYW5vdGhlciBBSSB3cml0ZSB0aGUgY29uY2x1c2lvbiJdLDIsIkl0IHdyaXRlcyB0aGUgY29kZS4gWW91IHRlc3QgaXQgYW5kIGV4cGxh',
  'aW4gdGhlIHJlc3VsdC4gTGlraW5nIGEgcmVzdWx0IGRvZXNu4oCZdCBtYWtlIGl0IHJpZ2h0LiAoU2xpZGUgNCkiXSxbIllvdSBhc2tlZCAzIH',
  'Rvb2xzIHRoZSBzYW1lIHJlc2VhcmNoIHF1ZXN0aW9uLiBXaGljaCBhbnN3ZXIgZG8geW91IHRydXN0IG1vc3Q/IixbIkl0cyByZWZlcmVuY2Vz',
  'IG9wZW4sIGFuZCBpdCBzYXlzIHdoYXQgaXQgaXNu4oCZdCBzdXJlIG9mIiwiTG9uZyBhbmQgdGlkeSwgd2l0aCBubyByZWZlcmVuY2VzIiwiVm',
  'VyeSBjb25maWRlbnQ6IOKAnFN0dWRpZXMgaGF2ZSBwcm92ZWQgaXTigJ0iLCJJdCBoYXMgMTAgcmVmZXJlbmNlcywgYW5kIG5vbmUgb2YgdGhl',
  'bSBvcGVuIl0sMCwiSnVkZ2UgdGhlIHJlZmVyZW5jZXMgYW5kIHRoZSBob25lc3R5LiBMZW5ndGggYW5kIGNvbmZpZGVuY2UgdGVsbCB5b3Ugbm',
  '90aGluZy4gKFNsaWRlIDE5KSJdXQ=='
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
