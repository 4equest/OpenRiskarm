import pytest
from app.models.user import User
from app.models.finding import Finding

def test_user_list_success(client, normal_auth_headers):
    """
    認証済みユーザーがユーザーリストを取得できることを確認します。
    """
    response = client.get('/api/users/', headers=normal_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) > 0 # 少なくとも1ユーザーはいるはず

def test_user_detail_success(client, admin_auth_headers, normal_user):
    """
    認証済みユーザーが特定のユーザーの詳細を取得できることを確認します。
    """
    response = client.get(f'/api/users/{normal_user.id}', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['username'] == normal_user.username

def test_user_detail_not_found(client, admin_auth_headers):
    """
    存在しないユーザーの詳細取得が失敗することを確認します。
    """
    response = client.get('/api/users/9999', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'User not found'

def test_user_findings_success(client, admin_auth_headers, normal_user, _db):
    """
    認証済みユーザーが特定のユーザーに割り当てられたFindingリストを取得できることを確認します。
    """
    # 新しいFindingを作成し、normal_userに割り当てる
    with client.application.app_context():
        new_finding = Finding(
            title="User Assigned Finding",
            domain_id=1, # 既存のドメインIDを使用
            assigned_user_id=normal_user.id,
            status="NOT_STARTED",
            severity="その他",
            feasibility="不可",
            severity_reason="",
            feasibility_reason="",
            description="",
            locations=[],
            reproduction_steps=[""],
            solutions="",
            other_remarks="",
            references=[],
            not_found=False,
            reviewer_user_id=None
        )
        _db.session.add(new_finding)
        _db.session.commit()

    response = client.get(f'/api/users/{normal_user.id}/findings', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 1 # 新しく追加されたFindingが含まれていることを確認
    assert any(f['title'] == 'User Assigned Finding' for f in data)
    assert all(f['assigned_user_id'] == normal_user.id for f in data)

def test_user_findings_not_found(client, admin_auth_headers):
    """
    存在しないユーザーのFindingリスト取得が失敗することを確認します。
    """
    response = client.get('/api/users/9999/findings', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'User not found'

def test_user_reviews_success(client, admin_auth_headers, admin_user, _db):
    """
    認証済みユーザーが特定のユーザーがレビュアーとして割り当てられたFindingリストを取得できることを確認します。
    """
    # 新しいFindingを作成し、admin_userをレビュアーに割り当てる
    with client.application.app_context():
        new_finding = Finding(
            title="User Reviewed Finding",
            domain_id=1, # 既存のドメインIDを使用
            assigned_user_id=1, # 任意のユーザーID
            reviewer_user_id=admin_user.id,
            status="REVIEWED",
            severity="その他",
            feasibility="不可",
            severity_reason="",
            feasibility_reason="",
            description="",
            locations=[],
            reproduction_steps=[""],
            solutions="",
            other_remarks="",
            references=[],
            not_found=False
        )
        _db.session.add(new_finding)
        _db.session.commit()

    response = client.get(f'/api/users/{admin_user.id}/reviews', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 1 # 新しく追加されたFindingが含まれていることを確認
    assert any(f['title'] == 'User Reviewed Finding' for f in data)
    assert all(f['reviewer_user_id'] == admin_user.id for f in data)

def test_user_reviews_not_found(client, admin_auth_headers):
    """
    存在しないユーザーのレビューFindingリスト取得が失敗することを確認します。
    """
    response = client.get('/api/users/9999/reviews', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'User not found'
