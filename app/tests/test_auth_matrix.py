import pytest

# (method, endpoint, user_type, expected_status)
# user_type: 'admin', 'normal', 'another', 'unauthenticated'
AUTH_MATRIX = [
    # Admin endpoints
    ('GET', '/api/admin/users', 'admin', 200),
    ('GET', '/api/admin/users', 'normal', 403),
    ('GET', '/api/admin/users', 'unauthenticated', 401),
    ('POST', '/api/admin/users/create', 'admin', 400), # 400 because of missing data
    ('POST', '/api/admin/users/create', 'normal', 403),
    ('POST', '/api/admin/users/create', 'unauthenticated', 401),

    # Domain endpoints
    ('GET', '/api/domains', 'admin', 200),
    ('GET', '/api/domains', 'normal', 200),
    ('GET', '/api/domains', 'unauthenticated', 401),
    ('POST', '/api/domains/add', 'admin', 400), # 400 because of missing data
    ('POST', '/api/domains/add', 'normal', 400), # normal user can add domain
    ('POST', '/api/domains/add', 'unauthenticated', 401),

    # Finding endpoints
    ('GET', '/api/findings', 'admin', 200),
    ('GET', '/api/findings', 'normal', 200),
    ('GET', '/api/findings', 'unauthenticated', 401),
]

@pytest.mark.parametrize("method, endpoint, user_type, expected_status", AUTH_MATRIX)
def test_auth_matrix(client, admin_user, normal_user, admin_auth_headers, normal_auth_headers, method, endpoint, user_type, expected_status):
    """
    認可マトリクスに基づいてAPIエンドポイントのアクセス制御をテストする。
    """
    headers = None
    if user_type == 'admin':
        headers = admin_auth_headers
    elif user_type == 'normal':
        headers = normal_auth_headers

    # For endpoints that require an ID, we use a placeholder.
    # This test primarily checks for auth status, not resource retrieval.
    endpoint = endpoint.replace('<int:domain_id>', '1').replace('<int:user_id>', '1').replace('<int:finding_id>', '1')

    if method == 'POST':
        response = client.open(endpoint, method=method, headers=headers, json={})
    else:
        response = client.open(endpoint, method=method, headers=headers)
    assert response.status_code == expected_status
