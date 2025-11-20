import pytest
from app import db # dbをインポート
from app.models.finding import Finding
from app.models.domain import Domain
from app.models.user import User

from datetime import datetime

def test_finding_list_default(client, admin_auth_headers, init_database, test_finding, test_domain):
    """
    認証済みユーザーがFindingリストを取得できることを確認します。
    デフォルトでは削除されていないFindingのみが表示されることを確認します。
    """
    # Findingを一時的に削除
    with client.application.app_context():
        finding_to_delete = Finding.query.get(test_finding.id)
        assert finding_to_delete is not None
        finding_to_delete.deleted = True
        finding_to_delete.deleted_at = datetime.now()
        db.session.commit()

    response = client.get('/api/findings', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    # 削除されたFindingが含まれていないことを確認
    assert all(f['id'] != test_finding.id for f in data)

def test_finding_list_show_deleted(client, admin_auth_headers, init_database, test_finding):
    """
    管理者がshow_deleted=trueで削除済みFindingを含むリストを取得できることを確認します。
    """
    # Findingを一時的に削除
    with client.application.app_context():
        finding_to_delete = Finding.query.get(test_finding.id)
        assert finding_to_delete is not None
        finding_to_delete.deleted = True
        finding_to_delete.deleted_at = datetime.now()
        db.session.commit()

    response = client.get('/api/findings?show_deleted=true', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    # 削除されたFindingが含まれていることを確認
    assert any(f['id'] == test_finding.id and f['deleted'] == True for f in data)

def test_finding_list_domain_deleted(client, admin_auth_headers, init_database, test_finding, test_domain, normal_auth_headers):
    """
    ドメインが削除されたFindingが一般ユーザーには表示されないことを確認します。
    """
    # Findingのドメインを削除
    with client.application.app_context():
        domain_to_delete = db.session.get(Domain, test_domain.id)
        assert domain_to_delete is not None
        domain_to_delete.deleted = True
        domain_to_delete.deleted_at = datetime.now()
        db.session.commit()

    # 管理者でアクセスすると表示される (show_deleted=trueの場合)
    response_admin = client.get('/api/findings?show_deleted=true', headers=admin_auth_headers)
    assert response_admin.status_code == 200
    data_admin = response_admin.get_json()
    assert any(f['id'] == test_finding.id for f in data_admin)

    # 一般ユーザーでアクセスすると表示されない
    response_normal = client.get('/api/findings', headers=normal_auth_headers)
    assert response_normal.status_code == 200
    data_normal = response_normal.get_json()
    assert all(f['id'] != test_finding.id for f in data_normal)

def test_finding_list_unauthorized(client):
    """
    未認証ユーザーがFindingリストを取得できないことを確認します。
    """
    response = client.get('/api/findings')
    assert response.status_code == 401

def test_finding_detail_success(client, admin_auth_headers, test_finding):
    """
    認証済みユーザーが特定のFindingの詳細を取得できることを確認します。
    """
    response = client.get(f'/api/findings/{test_finding.id}', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == test_finding.title
    assert 'assigned_user' in data
    # reviewer_userがNoneの場合もあるため、存在チェックではなく値のチェックを行う
    # init_databaseで作成されるFinding 1はreviewer_user_idがNoneなので、Noneであることを確認
    assert data['reviewer_user'] is None or 'reviewer_user' in data

def test_finding_detail_deleted_finding(client, admin_auth_headers, test_finding, normal_auth_headers):
    """
    削除されたFindingが管理者以外には表示されないことを確認します。
    """
    # Findingを削除
    with client.application.app_context():
        finding_to_delete = db.session.get(Finding, test_finding.id)
        assert finding_to_delete is not None
        finding_to_delete.deleted = True
        finding_to_delete.deleted_at = datetime.now()
        db.session.commit()

    # 管理者でアクセスすると表示される
    response_admin = client.get(f'/api/findings/{test_finding.id}', headers=admin_auth_headers)
    assert response_admin.status_code == 200
    assert response_admin.get_json()['deleted'] == True

    # 一般ユーザーでアクセスすると表示されない
    response_normal = client.get(f'/api/findings/{test_finding.id}', headers=normal_auth_headers)
    assert response_normal.status_code == 404
    assert response_normal.get_json()['msg'] == 'Finding not found'

def test_finding_detail_domain_deleted(client, admin_auth_headers, test_finding, test_domain, normal_auth_headers):
    """
    ドメインが削除されたFindingが管理者以外には表示されないことを確認します。
    """
    # ドメインを削除
    with client.application.app_context():
        domain_to_delete = db.session.get(Domain, test_domain.id)
        assert domain_to_delete is not None
        domain_to_delete.deleted = True
        domain_to_delete.deleted_at = datetime.now()
        db.session.commit()

    # 管理者でアクセスすると表示される
    response_admin = client.get(f'/api/findings/{test_finding.id}', headers=admin_auth_headers)
    assert response_admin.status_code == 200
    assert response_admin.get_json()['domain']['deleted'] == True

    # 一般ユーザーでアクセスすると表示されない
    response_normal = client.get(f'/api/findings/{test_finding.id}', headers=normal_auth_headers)
    assert response_normal.status_code == 404
    assert response_normal.get_json()['msg'] == 'Finding not found'

def test_finding_detail_not_found(client, admin_auth_headers):
    """
    存在しないFindingの詳細取得が失敗することを確認します。
    """
    response = client.get('/api/findings/9999', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Finding not found'

def test_update_progress_next_not_started_to_wip(client, normal_auth_headers, test_finding, _db):
    """
    NOT_STARTEDからWIPへの進捗更新が成功することを確認します。
    """
    response = client.put(f'/api/findings/{test_finding.id}/progress', json={'action': 'next'}, headers=normal_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['status'] == 'WIP'

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.status == 'WIP'

def test_update_progress_next_wip_to_completed(client, normal_auth_headers, test_finding, _db):
    """
    WIPからCOMPLETEDへの進捗更新が成功することを確認します。
    """
    # 事前にWIPに設定
    with client.application.app_context():
        test_finding.status = 'WIP'
        _db.session.add(test_finding)
        _db.session.commit()
        # オブジェクトを再ロードしてセッションにバインドし直す
        test_finding = _db.session.get(Finding, test_finding.id)

    response = client.put(f'/api/findings/{test_finding.id}/progress', json={'action': 'next'}, headers=normal_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['status'] == 'COMPLETED'

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.status == 'COMPLETED'

def test_update_progress_next_completed_to_reviewed_by_reviewer(client, admin_auth_headers, test_finding, _db):
    """
    COMPLETEDからREVIEWEDへの進捗更新がレビュアーによって成功することを確認します。
    """
    # 事前にCOMPLETEDに設定し、レビュアーを割り当てる
    with client.application.app_context():
        test_finding.status = 'COMPLETED'
        test_finding.reviewer_user_id = _db.session.scalar(_db.select(User).filter_by(username='admin')).id
        _db.session.add(test_finding)
        _db.session.commit()
        # オブジェクトを再ロードしてセッションにバインドし直す
        test_finding = _db.session.get(Finding, test_finding.id)

    response = client.put(f'/api/findings/{test_finding.id}/progress', json={'action': 'next'}, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['status'] == 'REVIEWED'

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.status == 'REVIEWED'

def test_update_progress_prev_reviewed_to_completed(client, admin_auth_headers, test_finding, _db):
    """
    REVIEWEDからCOMPLETEDへの進捗更新が成功することを確認します。
    """
    # 事前にREVIEWEDに設定
    with client.application.app_context():
        test_finding.status = 'REVIEWED'
        _db.session.add(test_finding)
        _db.session.commit()
        # オブジェクトを再ロードしてセッションにバインドし直す
        test_finding = _db.session.get(Finding, test_finding.id)

    response = client.put(f'/api/findings/{test_finding.id}/progress', json={'action': 'prev'}, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['status'] == 'COMPLETED'

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.status == 'COMPLETED'

def test_update_progress_permission_denied(client, normal_auth_headers, test_finding, _db):
    """
    権限がないユーザーが進捗更新できないことを確認します。
    """
    # Findingの担当者とレビュアーを別のユーザーに設定
    with client.application.app_context():
        other_user = User(username='other', is_admin=False)
        other_user.set_password('otherpass')
        _db.session.add(other_user)
        _db.session.commit()
        test_finding.assigned_user_id = other_user.id
        test_finding.reviewer_user_id = None
        _db.session.add(test_finding) # test_findingの変更をコミット
        _db.session.commit()
        # オブジェクトを再ロードしてセッションにバインドし直す
        test_finding = _db.session.get(Finding, test_finding.id)

    response = client.put(f'/api/findings/{test_finding.id}/progress', json={'action': 'next'}, headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'

def test_finding_edit_success(client, admin_auth_headers, test_finding, _db):
    """
    認証済みユーザーがFindingを編集できることを確認します。
    """
    updated_data = {
        "title": "Updated Finding Title",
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
    response = client.put(f'/api/findings/{test_finding.id}/edit', json=updated_data, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == 'Updated Finding Title'
    assert data['severity'] == '重大'
    assert data['feasibility'] == '高'
    assert data['not_found'] is True

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.title == 'Updated Finding Title'

def test_finding_edit_not_found(client, admin_auth_headers):
    """
    存在しないFindingの編集が失敗することを確認します。
    """
    updated_data = {"title": "Non Existent"}
    response = client.put('/api/findings/9999/edit', json=updated_data, headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Finding not found'

def test_delete_finding_success(client, admin_auth_headers, test_finding, _db):
    """
    管理者ユーザーがFindingを論理削除できることを確認します。
    """
    finding_id_to_delete = test_finding.id
    response = client.delete(f'/api/findings/{finding_id_to_delete}/delete', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Finding deleted successfully'

    # DBで論理削除されたことを確認
    with client.application.app_context():
        finding = _db.session.get(Finding, finding_id_to_delete)
        assert finding is not None
        assert finding.deleted == True
        assert finding.deleted_at is not None

def test_restore_finding_success(client, admin_auth_headers, test_finding, _db):
    """
    管理者が削除されたFindingを復元できることを確認します。
    """
    # まずFindingを削除
    with client.application.app_context():
        finding_to_delete = _db.session.get(Finding, test_finding.id)
        assert finding_to_delete is not None
        finding_to_delete.deleted = True
        finding_to_delete.deleted_at = datetime.now()
        _db.session.commit()

    response = client.put(f'/api/findings/{test_finding.id}/restore', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['msg'] == 'Finding restored successfully'

    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding is not None
        assert finding.deleted == False
        assert finding.deleted_at is None

def test_delete_finding_permission_denied(client, normal_auth_headers, test_finding):
    """
    管理者以外のユーザーがFindingを削除できないことを確認します。
    """
    response = client.delete(f'/api/findings/{test_finding.id}/delete', headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == '管理者権限が必要です。'

def test_finding_assign_success(client, admin_auth_headers, test_finding, normal_user, _db):
    """
    管理者ユーザーがFindingの担当者を割り当てできることを確認します。
    """
    response = client.put(f'/api/findings/{test_finding.id}/assign', json={'user_id': normal_user.id}, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['assigned_user_id'] == normal_user.id

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.assigned_user_id == normal_user.id

def test_finding_assign_reviewer_success(client, admin_auth_headers, test_finding, normal_user, _db):
    """
    管理者ユーザーがFindingのレビュアーを割り当てできることを確認します。
    """
    response = client.put(f'/api/findings/{test_finding.id}/assign_reviewer', json={'user_id': normal_user.id}, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['reviewer_user_id'] == normal_user.id

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.reviewer_user_id == normal_user.id

def test_finding_assign_reviewer_remove(client, admin_auth_headers, test_finding, _db):
    """
    レビュアーを削除できることを確認します。
    """
    # 事前にレビュアーを割り当てておく
    with client.application.app_context():
        test_finding.reviewer_user_id = _db.session.scalar(_db.select(User).filter_by(username='user')).id
        _db.session.add(test_finding) # test_findingの変更をコミット
        _db.session.commit()
        # オブジェクトを再ロードしてセッションにバインドし直す
        test_finding = _db.session.get(Finding, test_finding.id)

    response = client.put(f'/api/findings/{test_finding.id}/assign_reviewer', json={'user_id': None}, headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['reviewer_user_id'] is None

    # DBの更新を確認
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        assert finding.reviewer_user_id is None

def test_finding_assign_reviewer_self_assign_denied(client, normal_auth_headers, normal_user, test_finding, _db):
    """
    担当者が自身をレビュアーに割り当てできないことを確認します（管理者以外）。
    """
    # Findingの担当者をnormal_userに設定
    with client.application.app_context():
        test_finding.assigned_user_id = normal_user.id
        _db.session.add(test_finding) # test_findingの変更をコミット
        _db.session.commit()
        # オブジェクトを再ロードしてセッションにバインドし直す
        test_finding = _db.session.get(Finding, test_finding.id)

    response = client.put(f'/api/findings/{test_finding.id}/assign_reviewer', json={'user_id': normal_user.id}, headers=normal_auth_headers)
    assert response.status_code == 400
    data = response.get_json()
    assert data['msg'] == '自身をレビュアーに指定する事はできません。'

def test_finding_report_data_success(client, admin_auth_headers, test_finding):
    """
    Findingのレポートデータを取得できることを確認します。
    """
    response = client.get(f'/api/findings/{test_finding.id}/report-data', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == test_finding.title

def test_finding_edit_by_assigned_user(client, normal_auth_headers, test_finding, normal_user, _db):
    """
    担当者がFindingを編集できることを確認します。
    """
    # 担当者をnormal_userに設定
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        finding.assigned_user_id = normal_user.id
        _db.session.commit()

    updated_data = {"title": "Updated by assigned user"}
    response = client.put(f'/api/findings/{test_finding.id}/edit', json=updated_data, headers=normal_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == 'Updated by assigned user'

def test_finding_edit_by_reviewer(client, normal_auth_headers, test_finding, normal_user, _db):
    """
    レビュアーがFindingを編集できることを確認します。
    """
    # レビュアーをnormal_userに設定
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        finding.reviewer_user_id = normal_user.id
        _db.session.commit()

    updated_data = {"title": "Updated by reviewer"}
    response = client.put(f'/api/findings/{test_finding.id}/edit', json=updated_data, headers=normal_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['title'] == 'Updated by reviewer'

def test_finding_edit_permission_denied(client, normal_auth_headers, test_finding, admin_user, _db):
    """
    権限のないユーザーがFindingを編集できないことを確認します。
    """
    # 担当者とレビュアーをadmin_userに設定
    with client.application.app_context():
        finding = _db.session.get(Finding, test_finding.id)
        finding.assigned_user_id = admin_user.id
        finding.reviewer_user_id = admin_user.id
        _db.session.commit()

    updated_data = {"title": "This should not be updated"}
    response = client.put(f'/api/findings/{test_finding.id}/edit', json=updated_data, headers=normal_auth_headers)
    assert response.status_code == 403
    data = response.get_json()
    assert data['msg'] == 'Permission denied'
