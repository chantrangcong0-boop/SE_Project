"""T6 repeatable HTTP evidence. Python standard library; never persist credentials/tokens."""
import argparse
import getpass
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', default='http://localhost:8080')
    parser.add_argument('--read-path', default='/api/test/apartments')
    parser.add_argument('--expected-ttl', type=int, default=1800)
    parser.add_argument('--expiry-wait-seconds', type=float, default=0)
    parser.add_argument('--credentials-stdin', action='store_true', help='Read two demo passwords as JSON from stdin')
    parser.add_argument('--report', type=Path, help='Create a NEW JSON evidence file; existing files are refused')
    args = parser.parse_args()
    base = urllib.parse.urlparse(args.base_url)
    if base.hostname not in ('localhost', '127.0.0.1') or base.scheme not in ('http', 'https'):
        parser.error('This demo checker only sends credentials to localhost/127.0.0.1.')
    if not args.read_path.startswith('/api/'):
        parser.error('--read-path must start with /api/')
    if args.report and args.report.exists():
        parser.error('Evidence output already exists; choose a new filename.')

    if args.credentials_stdin:
        credentials = json.load(sys.stdin)
    else:
        credentials = {name: getpass.getpass(f'{name} demo password: ')
                       for name in ('demo_bql', 'demo_ketoan')}
    secrets = list(credentials.values())
    results = []

    def redact(value):
        if isinstance(value, dict):
            return {k: '[REDACTED]' if k.lower() in ('accesstoken', 'password', 'password_hash')
                    else redact(v) for k, v in value.items()}
        if isinstance(value, list):
            return [redact(v) for v in value]
        if isinstance(value, str):
            for secret in secrets:
                if secret:
                    value = value.replace(secret, '[REDACTED]')
        return value

    def call(method, path, body=None, token=None, raw=None, extra_headers=None):
        headers = {'Accept': 'application/json'}
        if body is not None or raw is not None:
            headers['Content-Type'] = 'application/json'
        if token:
            headers['Authorization'] = 'Bearer ' + token
        headers.update(extra_headers or {})
        data = raw.encode('utf-8') if raw is not None else (
            json.dumps(body).encode('utf-8') if body is not None else None)
        request = urllib.request.Request(args.base_url.rstrip('/') + path, data=data, headers=headers, method=method)
        try:
            response = urllib.request.urlopen(request, timeout=15)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            text = response.read().decode('utf-8')
            try:
                result = json.loads(text)
            except json.JSONDecodeError:
                result = {'nonJsonResponse': text}
            return response.status, dict(response.headers.items()), result

    def record(name, result, status, code=None, field=None, predicate=None):
        actual, headers, body = result
        allowed = status if isinstance(status, tuple) else (status,)
        headers_lower = {k.lower(): v for k, v in headers.items()}
        passed = actual in allowed and headers_lower.get('cache-control') == 'no-store'
        if code:
            passed = passed and isinstance(body, dict) and body.get('code') == code
        if field:
            passed = passed and isinstance(body, dict) and body.get('field') == field
        if code == 'UNAUTHENTICATED':
            passed = passed and headers_lower.get('www-authenticate') == 'Bearer'
        if predicate:
            passed = passed and predicate(body)
        results.append({'test': name, 'expectedStatus': list(allowed), 'actualStatus': actual,
                        'passed': bool(passed), 'headers': {k: v for k, v in headers_lower.items()
                          if k in ('cache-control', 'www-authenticate', 'content-type', 'access-control-allow-origin')},
                        'body': redact(body)})
        return body

    tokens = {}
    for username, role in [('demo_bql', 'BQL'), ('demo_ketoan', 'ACCOUNTANT')]:
        result = call('POST', '/api/v1/auth/login', {'username': username, 'password': credentials[username]})
        if result[0] == 200 and isinstance(result[2], dict) and result[2].get('accessToken'):
            tokens[username] = result[2]['accessToken']
            secrets.append(tokens[username])
        record('AC-01.' + ('1' if role == 'BQL' else '2') + ' seed login ' + role, result, 200,
               predicate=lambda b, r=role, u=username: set(b) == {'accessToken', 'tokenType', 'expiresIn', 'user'}
                 and b.get('tokenType') == 'Bearer' and b.get('expiresIn') == args.expected_ttl
                 and b.get('user', {}).get('role') == r and b.get('user', {}).get('username') == u)

    wrong = record('AC-01.3 wrong password', call('POST', '/api/v1/auth/login',
                   {'username': 'demo_bql', 'password': 'Intentionally-wrong-test-password'}), 401, 'INVALID_CREDENTIALS')
    record('AC-01.3 unknown account has identical error', call('POST', '/api/v1/auth/login',
           {'username': 'no_such_t6_user', 'password': 'Intentionally-wrong-test-password'}), 401,
           'INVALID_CREDENTIALS', predicate=lambda b: b == wrong)
    for name, body, field in [
        ('missing username', {'password': 'test'}, 'username'),
        ('missing password', {'username': 'demo_bql'}, 'password'),
        ('blank username', {'username': '   ', 'password': 'test'}, 'username'),
        ('blank password', {'username': 'demo_bql', 'password': '   '}, 'password'),
        ('username too long', {'username': 'a' * 65, 'password': 'test'}, 'username')]:
        record('AC-01.4 / schema ' + name, call('POST', '/api/v1/auth/login', body), 400, 'VALIDATION_ERROR', field)
    for name, raw in [('malformed JSON', '{'), ('null body', 'null'),
                      ('number password', '{"username":"demo_bql","password":123}'),
                      ('unknown property', '{"username":"demo_bql","password":"x","role":"BQL"}'),
                      ('duplicate property', '{"username":"demo_bql","username":"demo_ketoan","password":"x"}')]:
        record('contract ' + name, call('POST', '/api/v1/auth/login', raw=raw), 400, 'VALIDATION_ERROR')

    for path in [args.read_path, '/api/v1/apartments', '/api/v1/apartments/101', '/api/v1/apartments/101/residents']:
        record('AC-02.1 unauthenticated ' + path, call('GET', path), 401, 'UNAUTHENTICATED')
    record('invalid token', call('GET', args.read_path, token='invented-token'), 401, 'UNAUTHENTICATED')
    record('AC-02.2 unauthenticated write', call('PATCH', '/api/v1/apartments/101', {'areaM2': 71.5}),
           401, 'UNAUTHENTICATED')

    if len(tokens) == 2:
        for username in tokens:
            record('AC-02.3 real database read ' + username, call('GET', args.read_path, token=tokens[username]),
                   200, predicate=lambda b: isinstance(b, list) and any(a.get('code') == 'A101' for a in b))
        before = call('GET', args.read_path + '/101', token=tokens['demo_bql'])
        record('T6.2 accountant PATCH is rejected before T7 controller',
               call('PATCH', '/api/v1/apartments/101', {'areaM2': 71.5}, tokens['demo_ketoan']), 403, 'FORBIDDEN')
        after = call('GET', args.read_path + '/101', token=tokens['demo_bql'])
        record('T6.2 A101 unchanged after rejected write', after, 200, predicate=lambda b: b == before[2])
        record('T6.2 wrong role checked before missing ID',
               call('PATCH', '/api/v1/apartments/999', {'areaM2': 71.5}, tokens['demo_ketoan']), 403, 'FORBIDDEN')
        record('T6.2 BQL passes security; T7 controller status',
               call('GET', '/api/v1/apartments', token=tokens['demo_bql']), (200, 404))
        if args.expiry_wait_seconds:
            fresh = call('POST', '/api/v1/auth/login', {'username': 'demo_bql', 'password': credentials['demo_bql']})
            token = fresh[2]['accessToken']
            secrets.append(token)
            time.sleep(args.expiry_wait_seconds)
            record('D05 expired token over real HTTP', call('GET', args.read_path, token=token), 401, 'UNAUTHENTICATED')

    report = {'checkedAtUtc': datetime.now(timezone.utc).isoformat(),
              'baseUrl': args.base_url, 'database': 'real database used by the running backend',
              'scope': 'T6 Auth; 404 for permitted /api/v1 data routes means T7 is not installed. No T8 UI claim.',
              'passed': sum(r['passed'] for r in results), 'total': len(results), 'results': results}
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        with args.report.open('x', encoding='utf-8') as out:
            json.dump(report, out, ensure_ascii=False, indent=2)
    print(json.dumps({'passed': report['passed'], 'total': report['total'],
                      'failedTests': [r['test'] for r in results if not r['passed']]}, ensure_ascii=False))
    return 0 if report['passed'] == report['total'] and len(tokens) == 2 else 1


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
