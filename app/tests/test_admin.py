import pytest
from app.models.user import User
from app.models.setting import Setting

def test_admin_user_list_success(client, admin_auth_headers, init_database):
    """
    管理者ユーザーがユーザーリストを取得できることを確認します。
    """
    response = client.get('/api/admin/users', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 2 # adminとnormal userがinit_databaseで作成されていることを確認
    assert any(user['username'] == 'admin' for user in data)
    assert any(user['username'] == 'user' for user in data)

def test_admin_user_list_permission_denied(client, normal_auth_headers):
    """
    管理者以外のユーザーがユーザーリストを取得できないことを確認します。
    """
    response = client.get('/api/admin/users', headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_admin_user_create_success(client, admin_auth_headers, _db):
    """
    管理者ユーザーが新しいユーザーを作成できることを確認します。
    """
    new_user_data = {
        "username": "newuser",
        "password": "newpass",
        "is_admin": False
    }
    response = client.post('/api/admin/users/create', json=new_user_data, headers=admin_auth_headers)
    assert response.status_code == 201
    data = response.get_json()
    assert data['username'] == 'newuser'
    assert data['is_admin'] is False

    # DBに保存されたことを確認
    with client.application.app_context():
        user = _db.session.scalar(_db.select(User).filter_by(username='newuser'))
        assert user is not None
        assert user.username == 'newuser'

def test_admin_user_create_permission_denied(client, normal_auth_headers):
    """
    管理者以外のユーザーがユーザーを作成できないことを確認します。
    """
    new_user_data = {
        "username": "unauthuser",
        "password": "unauthpass",
        "is_admin": False
    }
    response = client.post('/api/admin/users/create', json=new_user_data, headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_admin_user_delete_success(client, admin_auth_headers, normal_user, _db):
    """
    管理者ユーザーがユーザーを削除できることを確認します。
    """
    user_id_to_delete = normal_user.id
    response = client.delete(f'/api/admin/users/{user_id_to_delete}/delete', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'User deleted successfully'

    # DBから削除されたことを確認
    with client.application.app_context():
        user = _db.session.get(User, user_id_to_delete)
        assert user is None

def test_admin_user_delete_permission_denied(client, normal_auth_headers, normal_user):
    """
    管理者以外のユーザーがユーザーを削除できないことを確認します。
    """
    response = client.delete(f'/api/admin/users/{normal_user.id}/delete', headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_admin_user_delete_not_found(client, admin_auth_headers):
    """
    存在しないユーザーの削除が失敗することを確認します。
    """
    response = client.delete('/api/admin/users/9999/delete', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'User not found'

def test_admin_settings_get_success(client, admin_auth_headers, init_database):
    """
    管理者ユーザーが設定を取得できることを確認します。
    """
    response = client.get('/api/admin/settings', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert 'report_title' in data
    assert data['report_title'] == 'テストレポート'

def test_admin_settings_get_permission_denied(client, normal_auth_headers):
    """
    管理者以外のユーザーが設定を取得できないことを確認します。
    """
    response = client.get('/api/admin/settings', headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_admin_settings_put_success(client, admin_auth_headers, _db):
    """
    管理者ユーザーが設定を更新できることを確認します。
    """
    updated_settings = {
        "report_title": "Updated Report Title",
        "not_found_prefix": "[Updated Prefix]",
        "discord_webhook_url": "http://updated.webhook.com"
    }
    response = client.put('/api/admin/settings', json=updated_settings, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['report_title'] == 'Updated Report Title'
    assert data['not_found_prefix'] == '[Updated Prefix]'
    assert data['discord_webhook_url'] == 'http://updated.webhook.com'

    # DBの更新を確認
    with client.application.app_context():
        setting = _db.session.scalar(_db.select(Setting).limit(1))
        assert setting.report_title == 'Updated Report Title'

def test_admin_settings_put_permission_denied(client, normal_auth_headers):
    """
    管理者以外のユーザーが設定を更新できないことを確認します。
    """
    updated_settings = {"report_title": "Denied Update"}
    response = client.put('/api/admin/settings', json=updated_settings, headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_admin_settings_put_invalid_template_string(client, admin_auth_headers):
    """
    無効なテンプレート文字列で設定更新が失敗することを確認します。
    """
    invalid_settings = {"report_title": "{% for %}"} # Jinja2の無効な構文
    response = client.put('/api/admin/settings', json=invalid_settings, headers=admin_auth_headers)
    assert response.status_code == 400
    data = response.get_json()
    assert data['msg'] == 'レポートタイトルの文字列が正しくありません。'

