// _loopback.cjs — يُحمَّل بـ `node --require _loopback.cjs <remotion-cli> …`
// محرّك الرسم يفتح خادم داخلي على كل الشبكات ('::')، فيطلع جدار الحماية بويندوز، ولو انسمح ينفتح المشروع للشبكة.
// هنا: أي listen بلا عنوان أو بعنوان عام يتحوّل لـ 127.0.0.1 (الجهاز نفسه بس). العناوين الثانية والأنابيب ما تنلمس.
'use strict';
const net = require('net');
const orig = net.Server.prototype.listen;
const wild = (h) => h == null || h === '' || h === '::' || h === '0.0.0.0';
net.Server.prototype.listen = function (...a) {
  const o = a[0];
  if (o && typeof o === 'object' && o.path == null && o.handle == null && o.fd == null) {
    if (wild(o.host)) a[0] = {...o, host: '127.0.0.1'};
  } else if (typeof o === 'number' || (typeof o === 'string' && /^\d+$/.test(o))) {
    if (typeof a[1] === 'string') { if (wild(a[1])) a[1] = '127.0.0.1'; }
    else a.splice(1, 0, '127.0.0.1');
  }
  return orig.apply(this, a);
};
