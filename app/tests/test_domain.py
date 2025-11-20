import pytest
from app import db # dbをインポート
from app.models.domain import Domain
from app.models.finding import Finding
from datetime import datetime

def test_domain_list_default(client, admin_auth_headers, init_database):
    """
    認証済みユーザーがドメインリストを取得できることを確認します。
    デフォルトでは削除されていないドメインのみが表示されることを確認します。
    """
    response = client.get('/api/domains', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 2 # init_databaseで2つ作成されていることを確認
    assert all(not d['deleted'] for d in data) # 削除されていないドメインのみが含まれていることを確認

def test_domain_list_show_deleted(client, admin_auth_headers, init_database, test_domain):
    """
    管理者がshow_deleted=trueで削除済みドメインを含むリストを取得できることを確認します。
    """
    # ドメインを一時的に削除
    with client.application.app_context():
        domain_to_delete = db.session.get(Domain, test_domain.id)
        assert domain_to_delete is not None
        domain_to_delete.deleted = True
        domain_to_delete.deleted_at = datetime.now()
        db.session.commit()

    response = client.get('/api/domains?show_deleted=true', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    # 削除されたドメインが含まれていることを確認
    assert any(d['id'] == test_domain.id and d['deleted'] == True for d in data)

def test_domain_list_unauthorized(client):
    """
    未認証ユーザーがドメインリストを取得できないことを確認します。
    """
    response = client.get('/api/domains')
    assert response.status_code == 401

def test_domain_add_success(client, admin_auth_headers, admin_user):
    """
    認証済みユーザーが新しいドメインを追加できることを確認します。
    """
    new_domain_data = {
        "name": "New Test Domain",
        "description": "New Description",
        "url": "http://newtest.com",
        "start_date": "2023-01-01",
        "end_date": "2023-12-31",
        "survey_items": ["item1", "item2"]
    }
    response = client.post('/api/domains/add', json=new_domain_data, headers=admin_auth_headers)
    assert response.status_code == 201
    data = response.get_json()
    assert data['name'] == 'New Test Domain'
    assert data['description'] == 'New Description'
    assert data['url'] == 'http://newtest.com'
    assert data['start_date'].startswith('2023-01-01')
    assert data['end_date'].startswith('2023-12-31')
    assert data['survey_items'] == ["item1", "item2"]

    # データベースに保存されたことを確認
    with client.application.app_context():
        domain = db.session.get(Domain, data['id'])
        assert domain is not None
        assert domain.name == 'New Test Domain'

def test_domain_add_unauthorized(client):
    """
    未認証ユーザーがドメインを追加できないことを確認します。
    """
    new_domain_data = {
        "name": "Unauthorized Domain",
        "description": "Desc",
        "url": "http://unauth.com",
        "start_date": "2023-01-01",
        "end_date": "2023-12-31",
        "survey_items": []
    }
    response = client.post('/api/domains/add', json=new_domain_data)
    assert response.status_code == 401

def test_domain_add_missing_data(client, admin_auth_headers):
    """
    必須データが欠けている場合にドメイン追加が失敗することを確認します。
    """
    new_domain_data = {
        "description": "New Description",
        "url": "http://newtest.com",
        "start_date": "2023-01-01",
        "end_date": "2023-12-31",
        "survey_items": []
    }
    response = client.post('/api/domains/add', json=new_domain_data, headers=admin_auth_headers)
    assert response.status_code == 400
    data = response.get_json()
    assert data['msg'] == "Missing 'name' in request"

def test_domain_detail_success(client, admin_auth_headers, test_domain):
    """
    認証済みユーザーが特定のドメインの詳細を取得できることを確認します。
    """
    response = client.get(f'/api/domains/{test_domain.id}', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['name'] == test_domain.name
    assert 'findings' in data # findingsが含まれていることを確認

def test_domain_detail_not_found(client, admin_auth_headers):
    """
    存在しないドメインの詳細取得が失敗することを確認します。
    """
    response = client.get('/api/domains/9999', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Domain not found'

def test_domain_edit_success(client, admin_auth_headers, test_domain):
    """
    認証済みユーザーがドメインを編集できることを確認します。
    """
    updated_data = {
        "name": "Updated Domain Name",
        "description": "Updated Description",
        "url": "http://updated.com",
        "start_date": "2023-02-01",
        "end_date": "2023-11-30",
        "survey_items": ["updated_item"]
    }
    response = client.put(f'/api/domains/{test_domain.id}/edit', json=updated_data, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['name'] == 'Updated Domain Name'
    assert data['description'] == 'Updated Description'
    assert data['url'] == 'http://updated.com'
    assert data['start_date'].startswith('2023-02-01')
    assert data['end_date'].startswith('2023-11-30')
    assert data['survey_items'] == ["updated_item"]

    # データベースの変更を確認
    with client.application.app_context():
        domain = db.session.get(Domain, test_domain.id)
        assert domain is not None
        assert domain.name == 'Updated Domain Name'

def test_domain_edit_not_found(client, admin_auth_headers):
    """
    存在しないドメインの編集が失敗することを確認します。
    """
    updated_data = {"name": "Non Existent"}
    response = client.put('/api/domains/9999/edit', json=updated_data, headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Domain not found'

def test_add_finding_to_domain_success(client, admin_auth_headers, test_domain, admin_user): # admin_userを追加
    """
    ドメインにFindingを追加できることを確認します。
    """
    new_finding_data = {
        "title": "New Finding for Domain",
        "status": "NOT_STARTED",
        "severity": "中",
        "feasibility": "低",
        "description": "テスト用のFindingです。",
        "locations": ["/test/path"],
        "reproduction_steps": ["Step 1", "Step 2"],
        "solutions": "解決策",
        "other_remarks": "その他",
        "references": ["Ref 1"],
        "not_found": False
    }
    response = client.post(f'/api/domains/{test_domain.id}/findings/', json=new_finding_data, headers=admin_auth_headers)
    assert response.status_code == 201
    data = response.get_json()
    assert data['title'] == 'New Finding for Domain'
    assert data['domain_id'] == test_domain.id
    assert data['assigned_user_id'] == admin_user.id # ログインユーザーが担当者になる

    # データベースに保存されたことを確認
    with client.application.app_context():
        finding = db.session.get(Finding, data['id'])
        assert finding is not None
        assert finding.title == 'New Finding for Domain'

def test_add_finding_to_domain_unauthorized(client, test_domain):
    """
    未認証ユーザーがドメインにFindingを追加できないことを確認します。
    """
    new_finding_data = {"title": "Unauthorized Finding"}
    response = client.post(f'/api/domains/{test_domain.id}/findings/', json=new_finding_data)
    assert response.status_code == 401

def test_domain_delete_success(client, admin_auth_headers, test_domain):
    """
    管理者がドメインを論理削除できることを確認します。
    """
    response = client.delete(f'/api/domains/{test_domain.id}/delete', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Domain deleted successfully'

    with client.application.app_context():
        domain = db.session.get(Domain, test_domain.id)
        assert domain is not None
        assert domain.deleted == True
        assert domain.deleted_at is not None

def test_domain_delete_unauthorized(client, test_domain):
    """
    管理者以外のユーザーがドメインを削除できないことを確認します。
    """
    response = client.delete(f'/api/domains/{test_domain.id}/delete')
    assert response.status_code == 401

def test_domain_delete_not_found(client, admin_auth_headers):
    """
    存在しないドメインの削除が失敗することを確認します。
    """
    response = client.delete('/api/domains/9999/delete', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Domain not found'

def test_domain_restore_success(client, admin_auth_headers, test_domain):
    """
    管理者が削除されたドメインを復元できることを確認します。
    """
    # まずドメインを削除
    with client.application.app_context():
        domain_to_delete = db.session.get(Domain, test_domain.id)
        assert domain_to_delete is not None
        domain_to_delete.deleted = True
        domain_to_delete.deleted_at = datetime.now()
        db.session.commit()

    response = client.put(f'/api/domains/{test_domain.id}/restore', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Domain restored successfully'

    with client.application.app_context():
        domain = db.session.get(Domain, test_domain.id)
        assert domain is not None
        assert domain.deleted == False
        assert domain.deleted_at is None

def test_domain_restore_unauthorized(client, test_domain):
    """
    管理者以外のユーザーがドメインを復元できないことを確認します。
    """
    response = client.put(f'/api/domains/{test_domain.id}/restore')
    assert response.status_code == 401

def test_domain_restore_not_found(client, admin_auth_headers):
    """
    存在しないドメインの復元が失敗することを確認します。
    """
    response = client.put('/api/domains/9999/restore', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Domain not found'

def test_domain_detail_deleted_domain(client, admin_auth_headers, test_domain, normal_auth_headers):
    """
    削除されたドメインが管理者以外には表示されないことを確認します。
    """
    # ドメインを削除
    with client.application.app_context():
        domain_to_delete = db.session.get(Domain, test_domain.id)
        assert domain_to_delete is not None
        domain_to_delete.deleted = True
        domain_to_delete.deleted_at = datetime.now()
        db.session.commit()

    # 管理者でアクセスすると表示される
    response_admin = client.get(f'/api/domains/{test_domain.id}', headers=admin_auth_headers)
    assert response_admin.status_code == 200
    assert response_admin.get_json()['deleted'] == True

    # 一般ユーザーでアクセスすると表示されない
    response_normal = client.get(f'/api/domains/{test_domain.id}', headers=normal_auth_headers)
    assert response_normal.status_code == 404
    assert response_normal.get_json()['msg'] == 'Domain not found'

def test_domain_findings_list_deleted_domain(client, admin_auth_headers, test_domain, test_finding, normal_auth_headers):
    """
    削除されたドメインに属するFindingが管理者以外には表示されないことを確認します。
    """
    # ドメインを削除
    with client.application.app_context():
        domain_to_delete = db.session.get(Domain, test_domain.id)
        assert domain_to_delete is not None
        domain_to_delete.deleted = True
        domain_to_delete.deleted_at = datetime.now()
        db.session.commit()

    # 管理者でアクセスすると表示される
    response_admin = client.get(f'/api/domains/{test_domain.id}/findings', headers=admin_auth_headers)
    assert response_admin.status_code == 200
    data_admin = response_admin.get_json()
    # 削除されたドメインに属するFindingも表示されることを確認 (API側でフィルタリングしないため)
    assert any(f['id'] == test_finding.id for f in data_admin)

    # 一般ユーザーでアクセスすると表示されない
    response_normal = client.get(f'/api/domains/{test_domain.id}/findings', headers=normal_auth_headers)
    assert response_normal.status_code == 404
    assert response_normal.get_json()['msg'] == 'Domain not found'

def test_bulk_domain_add_success(client, admin_auth_headers):
    """
    CSVデータを使用して複数のドメインを一括で追加できることを確認します。
    """
    csv_data = (
        'name,description,url,start_date,end_date,survey_items\n'
        'Bulk Domain 1,Desc 1,http://bulk1.com,2024-01-01,2024-01-31,"[""itemA"", ""itemB""]"\n'
        'Bulk Domain 2,Desc 2,http://bulk2.com,2024-02-01,2024-02-28,"[""itemC""]"'
    )
    request_data = {"csv_data": csv_data}
    response = client.post('/api/domains/bulk-add', json=request_data, headers=admin_auth_headers)
    assert response.status_code == 201
    data = response.get_json()
    assert len(data) == 2
    assert data[0]['name'] == 'Bulk Domain 1'
    assert data[1]['name'] == 'Bulk Domain 2'
    assert data[0]['survey_items'] == ['itemA', 'itemB']

    with client.application.app_context():
        domain1 = db.session.scalar(db.select(Domain).filter_by(name='Bulk Domain 1'))
        assert domain1 is not None
        domain2 = db.session.scalar(db.select(Domain).filter_by(name='Bulk Domain 2'))
        assert domain2 is not None

def test_bulk_domain_add_invalid_csv(client, admin_auth_headers):
    """
    無効なCSVデータで一括追加が失敗することを確認します。
    """
    csv_data = "name,description\nBulk Domain 1" # 不足したカラム
    request_data = {"csv_data": csv_data}
    response = client.post('/api/domains/bulk-add', json=request_data, headers=admin_auth_headers)
    assert response.status_code == 400
    assert "Invalid CSV format or data" in response.get_json()['msg']

def test_bulk_domain_add_no_csv_data(client, admin_auth_headers):
    """
    CSVデータなしで一括追加が失敗することを確認します。
    """
    request_data = {"csv_data": ""}
    response = client.post('/api/domains/bulk-add', json=request_data, headers=admin_auth_headers)
    assert response.status_code == 400
    assert response.get_json()['msg'] == 'No CSV data provided'

def test_bulk_domain_add_permission_denied(client, normal_auth_headers):
    """
    管理者以外のユーザーがドメインを一括追加できないことを確認します。
    """
    csv_data = "name,description\nBulk Domain 1,Desc 1"
    request_data = {"csv_data": csv_data}
    response = client.post('/api/domains/bulk-add', json=request_data, headers=normal_auth_headers)
    assert response.status_code == 403
    assert response.get_json()['msg'] == '管理者権限が必要です。'

def test_domain_add_no_json(client, admin_auth_headers):
    """
    リクエストボディが空の場合にドメイン追加が失敗することを確認します。
    """
    response = client.post('/api/domains/add', data=None, headers=admin_auth_headers, content_type='application/json')
    assert response.status_code == 400
    assert response.get_json()['msg'] == 'Missing JSON in request'

def test_domain_edit_no_json(client, admin_auth_headers, test_domain):
    """
    リクエストボディが空の場合にドメイン編集が失敗することを確認します。
    """
    response = client.put(f'/api/domains/{test_domain.id}/edit', data=None, headers=admin_auth_headers, content_type='application/json')
    assert response.status_code == 400
    assert response.get_json()['msg'] == 'Missing JSON in request'

def test_domain_findings_list(client, admin_auth_headers, test_domain):
    """
    特定のドメインのFindingリストを取得できることを確認します。
    """
    response = client.get(f'/api/domains/{test_domain.id}/findings', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 2 # init_databaseで追加されたFindingと、test_add_finding_to_domainで追加されたFinding
    assert data[0]['domain_id'] == test_domain.id
