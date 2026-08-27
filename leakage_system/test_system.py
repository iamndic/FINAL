import json
import urllib.request
import urllib.error

BASE = 'http://127.0.0.1:8000'

def req(path, method='GET', data=None, token=None):
    url = f"{BASE}{path}"
    body = json.dumps(data).encode('utf-8') if data is not None else None
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    
    req_obj = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req_obj) as resp:
            status = resp.status
            res_body = resp.read().decode('utf-8')
            return status, json.loads(res_body) if res_body else {}
    except urllib.error.HTTPError as e:
        res_body = e.read().decode('utf-8')
        try:
            parsed = json.loads(res_body)
        except Exception:
            parsed = res_body
        return e.code, parsed

def test_system():
    print('=== 1. Testing Citizen Authentication & Request Creation ===')
    # Citizen Login
    status, data = req('/api/token/', method='POST', data={'username': 'citizen1', 'password': 'Citizen1234'})
    assert status == 200, f'Citizen login failed: {data}'
    citizen_token = data['access']

    # Citizen Me
    status, profile = req('/api/users/me/', token=citizen_token)
    assert status == 200, f'Citizen /users/me/ failed: {profile}'
    print(f'  [PASS] Citizen profile: username={profile.get("username")}, role={profile.get("role")}')

    # Citizen Create Request
    req_payload = {'description': 'Burst pipe overflowing into street', 'location': 'Forodhani Waterfront, Zanzibar'}
    status, created_request = req('/api/requests/create/', method='POST', data=req_payload, token=citizen_token)
    assert status == 201, f'Request creation failed: {created_request}'
    req_id = created_request['id']
    print(f'  [PASS] Request created: ID #{req_id}, Status={created_request.get("status")}')

    # Citizen List Requests
    status, my_requests = req('/api/requests/', token=citizen_token)
    assert status == 200
    assert any(x['id'] == req_id for x in my_requests)
    print(f'  [PASS] Citizen has {len(my_requests)} requests listed.')

    print('\n=== 2. Testing Technician Authentication, Work Orders & Reports ===')
    # Technician Login
    status, data = req('/api/token/', method='POST', data={'username': 'technician', 'password': 'Tech1234'})
    assert status == 200, f'Technician login failed: {data}'
    tech_token = data['access']

    # Technician List Jobs
    status, jobs = req('/api/requests/', token=tech_token)
    assert status == 200
    print(f'  [PASS] Technician sees {len(jobs)} work orders.')

    # Technician Claim Job (Update status to In Progress)
    status, updated = req(f'/api/requests/{req_id}/update/', method='PATCH', data={'status': 'In Progress'}, token=tech_token)
    assert status == 200, f'Update failed: {updated}'
    print(f'  [PASS] Work order #{req_id} updated to In Progress.')

    # Technician List Sensors
    status, sensors = req('/api/sensors/', token=tech_token)
    assert status == 200
    print(f'  [PASS] Technician fetched {len(sensors)} sensors.')
    sensor_id = sensors[0]['id'] if sensors else 1

    # Technician Submit Leak Report
    rep_payload = {'sensor_id': sensor_id, 'status': 'Verified'}
    status, created_report = req('/api/reports/create/', method='POST', data=rep_payload, token=tech_token)
    assert status == 201, f'Report creation failed: {created_report}'
    report_id = created_report['id']
    print(f'  [PASS] Leak report #{report_id} created successfully.')

    # Technician Link Report to Citizen Request
    link_payload = {'report': report_id, 'request': req_id}
    status, created_link = req('/api/links/create/', method='POST', data=link_payload, token=tech_token)
    assert status == 201, f'Link creation failed: {created_link}'
    print(f'  [PASS] Linked Report #{report_id} to Request #{req_id}.')

    # Technician List Links (verifying nested serializer)
    status, links = req('/api/links/', token=tech_token)
    assert status == 200
    latest_link = [x for x in links if x['id'] == links[-1]['id']][0]
    assert 'report_details' in latest_link and 'request_details' in latest_link
    print('  [PASS] Links API returns nested report_details and request_details.')

    # Technician Resolve Request
    status, resolved = req(f'/api/requests/{req_id}/update/', method='PATCH', data={'status': 'Resolved'}, token=tech_token)
    assert status == 200
    print(f'  [PASS] Work order #{req_id} marked Resolved.')

    print('\n=== 3. Testing Admin Controls & User Management with Phone ===')
    # Admin Login
    status, data = req('/api/token/', method='POST', data={'username': 'Selemeni', 'password': 'Admin006'})
    assert status == 200, f'Admin login failed: {data}'
    admin_token = data['access']

    # Admin Create User with Phone
    new_user_payload = {
        'username': 'citizen_test_phone_003',
        'email': 'citizen_phone3@example.com',
        'phone': '+255773446814',
        'password': 'Password123!',
        'role': 'Citizen'
    }
    status, created_user = req('/api/users/', method='POST', data=new_user_payload, token=admin_token)
    if status == 400 and 'username' in str(created_user):
        print('  [INFO] User exists.')
    else:
        assert status == 201, f'User creation failed: {created_user}'
        print('  [PASS] Created new citizen with phone:', created_user.get('phone'))

    # Admin Toggle Sensor Status
    status, s_inactive = req(f'/api/sensors/{sensor_id}/', method='PATCH', data={'is_active': False}, token=admin_token)
    assert status == 200
    assert s_inactive['is_active'] == False
    print(f'  [PASS] Sensor #{sensor_id} toggled to Inactive.')

    status, s_active = req(f'/api/sensors/{sensor_id}/', method='PATCH', data={'is_active': True}, token=admin_token)
    assert status == 200
    assert s_active['is_active'] == True
    print(f'  [PASS] Sensor #{sensor_id} toggled back to Active.')

    print('\n=== ALL END-TO-END TESTS PASSED (100% SUCCESSFUL) ===\n')

if __name__ == '__main__':
    test_system()
