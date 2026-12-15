function handler(event) {
  var r = event.request;
  if (r.method !== 'POST' || r.uri !== '/oauth2/token' ||
      !r.headers.origin || r.headers.origin.value !== 'https://' + r.headers.host.value ||
      !r.headers['content-type'] || r.headers['content-type'].value.split(';')[0] !== 'application/x-www-form-urlencoded' ||
      Object.keys(r.querystring).length || r.headers.authorization || r.headers.cookie ||
      Object.keys(r.cookies).length) {
    return {statusCode: 403, headers: {'cache-control': {value: 'no-store'}}};
  }
  return r;
}
