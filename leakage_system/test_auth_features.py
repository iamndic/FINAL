import urllib.request
import urllib.parse
import json

BASE_URL = "http://127.0.0.1:8000"

def post_json(url, data, token=None):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers={
            "Content-Type": "application/json",
            **({"Authorization": f"Bearer {token}"} if token else {})
        },
        method="POST"
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

def patch_json(url, data, token=None):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers={
            "Content-Type": "application/json",
            **({"Authorization": f"Bearer {token}"} if token else {})
        },
        method="PATCH"
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

def get_json(url, token=None):
    req = urllib.request.Request(
        url,
        headers={
            "Content-Type": "application/json",
            **({"Authorization": f"Bearer {token}"} if token else {})
        },
        method="GET"
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

def run_tests():
    print("==================================================")
    print("RUNNING AUTH & PROFILE AUTOMATION TESTS")
    print("==================================================")

    # 1. Admin login
    print("\n1. Testing Admin Login...")
    admin_auth = post_json(f"{BASE_URL}/api/token/", {"username": "Selemeni", "password": "Admin006"})
    admin_token = admin_auth["access"]
    assert admin_token, "Admin login failed"
    print("   [OK] Admin logged in successfully.")

    # 2. Citizen profile self-update
    print("\n2. Testing Citizen Login & Self Profile Update...")
    citizen_auth = post_json(f"{BASE_URL}/api/token/", {"username": "citizen1", "password": "Citizen1234"})
    citizen_token = citizen_auth["access"]
    
    # Update citizen phone & email
    updated_citizen = patch_json(
        f"{BASE_URL}/api/users/me/",
        {"phone": "+255779998888", "email": "citizen1_updated@example.com"},
        citizen_token
    )
    assert updated_citizen["phone"] == "+255779998888", "Phone update failed"
    print(f"   [OK] Citizen profile updated: phone={updated_citizen['phone']}, email={updated_citizen['email']}")

    # 3. Forgot Password Request via Email
    print("\n3. Testing Forgot Password Request via Email...")
    forgot_res = post_json(
        f"{BASE_URL}/api/auth/forgot-password/",
        {"identifier": "citizen1_updated@example.com", "delivery_method": "email"}
    )
    assert forgot_res.get("uid") and forgot_res.get("token"), "Forgot password failed to return reset credentials"
    uid = forgot_res["uid"]
    token = forgot_res["token"]
    print(f"   [OK] Forgot Password token generated: uid={uid}, token={token[:8]}...")

    # 4. Forgot Password Request via Phone
    print("\n4. Testing Forgot Password Request via Phone...")
    forgot_phone_res = post_json(
        f"{BASE_URL}/api/auth/forgot-password/",
        {"identifier": "+255779998888", "delivery_method": "phone"}
    )
    assert forgot_phone_res.get("uid") and forgot_phone_res.get("token"), "Forgot password via phone failed"
    print("   [OK] Forgot Password via phone lookup succeeded.")

    # 5. Reset Password using token
    print("\n5. Testing Reset Password execution...")
    reset_res = post_json(
        f"{BASE_URL}/api/auth/reset-password/",
        {"uid": uid, "token": token, "new_password": "NewCitizenPassword123"}
    )
    print(f"   [OK] {reset_res.get('detail')}")

    # 6. Login with new password
    print("\n6. Verifying login with new password...")
    new_auth = post_json(f"{BASE_URL}/api/token/", {"username": "citizen1", "password": "NewCitizenPassword123"})
    assert new_auth.get("access"), "Login with new password failed"
    print("   [OK] Citizen successfully authenticated with new password!")

    # 7. Admin Recover/Reset User Password
    print("\n7. Testing Admin User Password Recovery for citizen1...")
    users = get_json(f"{BASE_URL}/api/users/?role=Citizen", admin_token)
    citizen_user = next(u for u in users if u["username"] == "citizen1")
    
    admin_reset_res = patch_json(
        f"{BASE_URL}/api/users/{citizen_user['id']}/",
        {"password": "Citizen1234"},
        admin_token
    )
    print(f"   [OK] Admin reset password for user {citizen_user['username']} back to initial state.")

    # Verify citizen can log in with restored password
    restored_auth = post_json(f"{BASE_URL}/api/token/", {"username": "citizen1", "password": "Citizen1234"})
    assert restored_auth.get("access"), "Login with restored password failed"
    print("   [OK] Citizen logged in with admin-assigned password successfully!")

    print("\n==================================================")
    print("ALL AUTH, PROFILE & RECOVERY TESTS PASSED 100%!")
    print("==================================================")

if __name__ == "__main__":
    run_tests()
