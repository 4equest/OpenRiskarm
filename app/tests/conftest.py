import pytest
from app import create_app, db
from app.models.user import User
from app.models.domain import Domain
from app.models.finding import Finding
from app.models.finding_template import FindingTemplate
from app.models.setting import Setting
from flask_jwt_extended import create_access_token

@pytest.fixture(scope='session')
def app_context():
    """
    テスト用のFlaskアプリケーションコンテキストを作成します。
    """
    app = create_app(config_name='testing')
    with app.app_context():
        yield app

@pytest.fixture(scope='function')
def _db(app_context):
    """
    テスト用のデータベースをセットアップします。
    各テスト関数ごとに新しいデータベースを作成し、初期化します。
    """
    with app_context.app_context():
        db.create_all()
        yield db
        db.session.remove()
        db.drop_all()

@pytest.fixture(scope='function')
def client(app_context, _db):
    """
    テスト用のFlaskクライアントを返します。
    """
    return app_context.test_client()

@pytest.fixture(scope='function')
def init_database(app_context, _db):
    """
    テストデータベースに初期データを投入します。
    """
    with app_context.app_context():
        # 管理者ユーザーを作成
        admin_user = User(username='admin', is_admin=True)
        admin_user.set_password('adminpass')
        _db.session.add(admin_user)
        _db.session.commit()

        # 通常ユーザーを作成
        normal_user = User(username='user', is_admin=False)
        normal_user.set_password('userpass')
        _db.session.add(normal_user)
        _db.session.commit()

        # 設定を作成
        setting = Setting(report_title="テストレポート", not_found_prefix="[N/A]", discord_webhook_url="http://example.com/webhook")
        _db.session.add(setting)
        _db.session.commit()

        # ドメインを作成
        from datetime import datetime
        domain1 = Domain(name="Test Domain 1", description="Description 1", url="http://test1.com", start_date=datetime.now(), end_date=datetime.now(), survey_items=[])
        domain2 = Domain(name="Test Domain 2", description="Description 2", url="http://test2.com", start_date=datetime.now(), end_date=datetime.now(), survey_items=[])
        _db.session.add_all([domain1, domain2])
        _db.session.commit()

        # Findingテンプレートを作成
        template1 = FindingTemplate(
            title="Template 1",
            severity="高",
            feasibility="中",
            severity_reason="理由1",
            feasibility_reason="理由2",
            description="説明1",
            locations=[],
            reproduction_steps=["手順1"],
            solutions="解決策1",
            other_remarks="その他1",
            references=[],
            not_found=False
        )
        template2 = FindingTemplate(
            title="Template 2",
            severity="中",
            feasibility="低",
            severity_reason="理由3",
            feasibility_reason="理由4",
            description="説明2",
            locations=[],
            reproduction_steps=["手順2"],
            solutions="解決策2",
            other_remarks="その他2",
            references=[],
            not_found=False
        )
        _db.session.add_all([template1, template2])
        _db.session.commit()

        # Findingを作成
        finding1 = Finding(
            title="Finding 1",
            domain_id=domain1.id,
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
        finding2 = Finding(
            title="Finding 2",
            domain_id=domain1.id,
            assigned_user_id=normal_user.id,
            reviewer_user_id=admin_user.id,
            status="WIP",
            severity="高",
            feasibility="中",
            severity_reason="理由A",
            feasibility_reason="理由B",
            description="説明A",
            locations=[],
            reproduction_steps=["手順A"],
            solutions="解決策A",
            other_remarks="その他A",
            references=[],
            not_found=False
        )
        _db.session.add_all([finding1, finding2])
        _db.session.commit()

        yield

@pytest.fixture(scope='function')
def admin_auth_headers(client, init_database, _db):
    """
    管理者ユーザーの認証ヘッダーを返します。
    """
    with client.application.app_context():
        admin_user = _db.session.scalar(_db.select(User).filter_by(username='admin'))
        access_token = create_access_token(identity=str(admin_user.id))
        return {'Authorization': f'Bearer {access_token}'}

@pytest.fixture(scope='function')
def normal_auth_headers(client, init_database, _db):
    """
    通常ユーザーの認証ヘッダーを返します。
    """
    with client.application.app_context():
        normal_user = _db.session.scalar(_db.select(User).filter_by(username='user'))
        access_token = create_access_token(identity=str(normal_user.id))
        return {'Authorization': f'Bearer {access_token}'}

@pytest.fixture(scope='function')
def admin_user(client, init_database, _db):
    """
    管理者ユーザーオブジェクトを返します。
    """
    with client.application.app_context():
        return _db.session.scalar(_db.select(User).filter_by(username='admin'))

@pytest.fixture(scope='function')
def normal_user(client, init_database, _db):
    """
    通常ユーザーオブジェクトを返します。
    """
    with client.application.app_context():
        return _db.session.scalar(_db.select(User).filter_by(username='user'))

@pytest.fixture(scope='function')
def test_domain(client, init_database, _db):
    """
    テストドメインオブジェクトを返します。
    """
    with client.application.app_context():
        return _db.session.scalar(_db.select(Domain).filter_by(name="Test Domain 1"))

@pytest.fixture(scope='function')
def test_finding(client, init_database, _db):
    """
    テストFindingオブジェクトを返します。
    """
    with client.application.app_context():
        return _db.session.scalar(_db.select(Finding).filter_by(title="Finding 1"))

@pytest.fixture(scope='function')
def test_template(client, init_database, _db):
    """
    テストテンプレートオブジェクトを返します。
    """
    with client.application.app_context():
        return _db.session.scalar(_db.select(FindingTemplate).filter_by(title="Template 1"))
