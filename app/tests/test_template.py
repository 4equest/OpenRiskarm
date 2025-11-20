import pytest
from app.models.finding_template import FindingTemplate

def test_template_list(client, admin_auth_headers, init_database):
    """
    認証済みユーザーがテンプレートリストを取得できることを確認します。
    """
    response = client.get('/api/templates', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 2 # init_databaseで2つ作成されていることを確認
    assert data[0]['title'] == 'Template 1'

def test_template_list_unauthorized(client):
    """
    未認証ユーザーがテンプレートリストを取得できないことを確認します。
    """
    response = client.get('/api/templates')
    assert response.status_code == 401

def test_template_detail_success(client, admin_auth_headers, test_template):
    """
    認証済みユーザーが特定のテンプレートの詳細を取得できることを確認します。
    """
    response = client.get(f'/api/templates/{test_template.id}', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == test_template.title

def test_template_detail_not_found(client, admin_auth_headers):
    """
    存在しないテンプレートの詳細取得が失敗することを確認します。
    """
    response = client.get('/api/templates/9999', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Template not found'

def test_template_json_success(client, admin_auth_headers, test_template):
    """
    認証済みユーザーが特定のテンプレートのJSONデータを取得できることを確認します。
    """
    response = client.get(f'/api/templates/{test_template.id}/json', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == test_template.title
    assert 'severity' in data
    assert 'feasibility' in data

def test_template_json_not_found(client, admin_auth_headers):
    """
    存在しないテンプレートのJSONデータ取得が失敗することを確認します。
    """
    response = client.get('/api/templates/9999/json', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Template not found'

def test_template_add_success(client, admin_auth_headers, _db):
    """
    認証済みユーザーが新しいテンプレートを追加できることを確認します。
    """
    new_template_data = {
        "title": "New Test Template",
        "severity": "低",
        "feasibility": "不可",
        "severity_reason": "New Reason 1",
        "feasibility_reason": "New Reason 2",
        "description": "New Description",
        "locations": ["/new/path"],
        "reproduction_steps": ["New Step 1"],
        "solutions": "New Solution",
        "other_remarks": "New Remarks",
        "references": ["New Ref"],
        "not_found": False
    }
    response = client.post('/api/templates/add', json=new_template_data, headers=admin_auth_headers)
    assert response.status_code == 201
    data = response.get_json()
    assert data['title'] == 'New Test Template'
    assert data['severity'] == '低'
    assert data['feasibility'] == '不可'

    # データベースに保存されたことを確認
    with client.application.app_context():
        template = _db.session.get(FindingTemplate, data['id'])
        assert template is not None
        assert template.title == 'New Test Template'

def test_template_add_unauthorized(client):
    """
    未認証ユーザーがテンプレートを追加できないことを確認します。
    """
    new_template_data = {"title": "Unauthorized Template"}
    response = client.post('/api/templates/add', json=new_template_data)
    assert response.status_code == 401

def test_template_edit_success(client, admin_auth_headers, test_template, _db):
    """
    認証済みユーザーがテンプレートを編集できることを確認します。
    """
    updated_data = {
        "title": "Updated Template Title",
        "severity": "重大",
        "feasibility": "高",
        "description": "Updated Description",
        "locations": ["/updated/path"],
        "reproduction_steps": ["Updated Step 1"],
        "solutions": "Updated Solution",
        "other_remarks": "Updated Remarks",
        "references": ["Updated Ref"],
        "not_found": True
    }
    response = client.put(f'/api/templates/{test_template.id}/edit', json=updated_data, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == 'Updated Template Title'
    assert data['severity'] == '重大'
    assert data['feasibility'] == '高'
    assert data['not_found'] is True

    # DBの更新を確認
    with client.application.app_context():
        template = _db.session.get(FindingTemplate, test_template.id)
        assert template.title == 'Updated Template Title'

def test_template_edit_not_found(client, admin_auth_headers):
    """
    存在しないテンプレートの編集が失敗することを確認します。
    """
    updated_data = {"title": "Non Existent"}
    response = client.put('/api/templates/9999/edit', json=updated_data, headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Template not found'

def test_delete_template_success(client, admin_auth_headers, test_template, _db):
    """
    管理者ユーザーがテンプレートを削除できることを確認します。
    """
    template_id_to_delete = test_template.id
    response = client.delete(f'/api/templates/{template_id_to_delete}/delete', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Template deleted successfully'

    # DBから削除されたことを確認
    with client.application.app_context():
        template = _db.session.get(FindingTemplate, template_id_to_delete)
        assert template is None

def test_delete_template_permission_denied(client, normal_auth_headers, test_template):
    """
    管理者以外のユーザーがテンプレートを削除できないことを確認します。
    """
    response = client.delete(f'/api/templates/{test_template.id}/delete', headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_template_report_data_success(client, admin_auth_headers, test_template):
    """
    テンプレートのレポートデータを取得できることを確認します。
    """
    response = client.get(f'/api/templates/{test_template.id}/report-data', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == test_template.title
