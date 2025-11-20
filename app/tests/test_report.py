import pytest
from unittest.mock import patch, MagicMock
from app.models.domain import Domain
from app.models.finding import Finding
from app.models.setting import Setting

def test_domain_report_data_success(client, admin_auth_headers, test_domain, _db):
    """
    認証済みユーザーがドメインのレポートデータを取得できることを確認します。
    """
    # テスト用のFindingをいくつか追加
    with client.application.app_context():
        finding1 = Finding(
            title="Report Finding 1",
            domain_id=test_domain.id,
            assigned_user_id=1,
            status="COMPLETED",
            severity="高",
            feasibility="中",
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
        finding2 = Finding(
            title="Report Finding 2",
            domain_id=test_domain.id,
            assigned_user_id=1,
            status="WIP",
            severity="低",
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
        _db.session.add_all([finding1, finding2])
        _db.session.commit()

    response = client.get(f'/api/reports/domain/{test_domain.id}/', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert 'domain' in data
    assert data['domain']['name'] == test_domain.name
    assert 'findings' in data
    assert len(data['findings']) >= 2 # init_databaseと追加分
    assert 'settings' in data
    assert data['settings']['report_title'] == 'テストレポート'

def test_domain_report_data_not_found(client, admin_auth_headers):
    """
    存在しないドメインのレポートデータ取得が失敗することを確認します。
    """
    response = client.get('/api/reports/domain/9999/', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Domain not found'

def test_finding_report_data_success(client, admin_auth_headers, test_finding, _db):
    """
    認証済みユーザーがFindingのレポートデータを取得できることを確認します。
    """
    response = client.get(f'/api/reports/finding/{test_finding.id}/', headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert 'finding' in data
    assert data['finding']['title'] == test_finding.title
    assert 'settings' in data
    assert data['settings']['report_title'] == 'テストレポート'

def test_finding_report_data_not_found(client, admin_auth_headers):
    """
    存在しないFindingのレポートデータ取得が失敗することを確認します。
    """
    response = client.get('/api/reports/finding/9999/', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Finding not found'


@patch('app.controllers.report_controller.sync_playwright')
def test_generate_domain_report_pdf_success(mock_sync_playwright, client, admin_auth_headers, test_domain, admin_user):
    """
    ドメインのPDFレポートが正常に生成されることを確認します。
    """
    # Mock Playwright
    mock_page = MagicMock()
    mock_page.pdf.return_value = b'test_pdf_content'
    mock_browser = MagicMock()
    mock_browser.new_page.return_value = mock_page
    mock_playwright_context = MagicMock()
    mock_playwright_context.chromium.launch.return_value = mock_browser
    mock_sync_playwright.return_value.__enter__.return_value = mock_playwright_context

    response = client.get(f'/api/reports/domain/{test_domain.id}/pdf', headers=admin_auth_headers)

    assert response.status_code == 200
    assert response.mimetype == 'application/pdf'
    assert response.data == b'test_pdf_content'
    assert response.headers['Content-Disposition'] == 'attachment; filename=report.pdf'

    # Check that playwright was called correctly
    mock_playwright_context.chromium.launch.assert_called_once_with(headless=True)
    mock_browser.new_page.assert_called_once()

    # Check that localStorage is set correctly
    init_script = mock_page.add_init_script.call_args[0][0]
    assert f"localStorage.setItem('token'" in init_script
    assert f"localStorage.setItem('currentUserId', '{admin_user.id}')" in init_script

    mock_page.goto.assert_called_once_with(f'http://localhost:5173/reports/domain/{test_domain.id}', wait_until='networkidle')
    mock_page.pdf.assert_called_once()


def test_generate_domain_report_pdf_not_found(client, admin_auth_headers):
    """
    存在しないドメインのPDFレポート生成が失敗することを確認します。
    """
    response = client.get('/api/reports/domain/9999/pdf', headers=admin_auth_headers)
    assert response.status_code == 404
    data = response.get_json()
    assert data['msg'] == 'Domain not found'


def test_generate_domain_report_pdf_unauthorized(client, test_domain):
    """
    未認証ユーザーでPDFレポート生成が失敗することを確認します。
    """
    response = client.get(f'/api/reports/domain/{test_domain.id}/pdf')
    assert response.status_code == 401
