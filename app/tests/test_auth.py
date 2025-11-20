def test_login_success(client, init_database):
    """
    有効な認証情報でログインが成功することを確認します。
    """
    response = client.post('/api/login', json={
        'username': 'admin',
        'password': 'adminpass'
    })
    assert response.status_code == 200
    data = response.get_json()
    assert 'access_token' in data
    assert data['user_id'] is not None
    assert data['is_admin'] is True

def test_login_invalid_username(client, init_database):
    """
    無効なユーザー名でログインが失敗することを確認します。
    """
    response = client.post('/api/login', json={
        'username': 'nonexistent',
        'password': 'adminpass'
    })
    assert response.status_code == 401
    data = response.get_json()
    assert data['msg'] == 'ユーザー名が間違っています'

def test_login_invalid_password(client, init_database):
    """
    無効なパスワードでログインが失敗することを確認します。
    """
    response = client.post('/api/login', json={
        'username': 'admin',
        'password': 'wrongpass'
    })
    assert response.status_code == 401
    data = response.get_json()
    assert data['msg'] == 'パスワードが間違っています'

def test_login_missing_json(client):
    """
    JSONデータがない場合にログインが失敗することを確認します。
    """
    response = client.post('/api/login', json={}) # 空のJSONを送信
    assert response.status_code == 400
    data = response.get_json()
    assert data['msg'] == 'Missing JSON in request' # APIの実際の挙動に合わせてメッセージを修正

def test_login_missing_fields(client):
    """
    必要なフィールドが欠けている場合にログインが失敗することを確認します。
    """
    response = client.post('/api/login', json={'username': 'admin'})
    assert response.status_code == 400
    data = response.get_json()
    assert data['msg'] == 'Missing username or password'

def test_logout_success(client, admin_auth_headers):
    """
    ログアウトが成功することを確認します。
    """
    response = client.post('/api/logout', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Successfully logged out'

def test_logout_unauthorized(client):
    """
    認証なしでログアウトが失敗することを確認します。
    """
    response = client.post('/api/logout')
    assert response.status_code == 401

def test_check_auth_valid_token(client, admin_auth_headers):
    """
    有効なトークンで認証チェックが成功することを確認します。
    """
    response = client.get('/api/check_auth', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Token is valid'

def test_check_auth_invalid_token(client):
    """
    無効なトークンで認証チェックが失敗することを確認します。
    """
    headers = {'Authorization': 'Bearer invalid_token'}
    response = client.get('/api/check_auth', headers=headers)
    assert response.status_code == 422 # Flask-JWT-Extendedの挙動に合わせてステータスコードを422に変更

def test_check_auth_no_token(client):
    """
    トークンなしで認証チェックが失敗することを確認します。
    """
    response = client.get('/api/check_auth')
    assert response.status_code == 401
